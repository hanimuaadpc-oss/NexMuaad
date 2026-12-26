import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import QRCode from 'qrcode';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
  projectId: string;
};

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const AUTHORIZED_ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL?.trim().toLowerCase() || 'highgearcomputers@gmail.com'
);
const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const ENV_TOTP_SECRET = process.env.ADMIN_TOTP_SECRET?.trim().toUpperCase().replace(/\s+/g, '') || '';

// Runtime TOTP state (only used when ADMIN_TOTP_SECRET env var is not pre-configured)
let enrolledTotpSecret: string | null = ENV_TOTP_SECRET || null;
const pendingEnrollments = new Map<string, string>();
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

const MFA_TOKEN_TTL_MS = 30 * 60 * 1000; // 30-minute AAL2 assurance window
const RATE_LIMIT_MAX_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;

// ---------- RFC 4648 Base32 + RFC 6238 TOTP ----------
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function encodeBase32(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < buffer.length; i += 1) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(input: string): Buffer {
  const cleaned = input.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
  let bits = 0;
  let value = 0;
  const output: number[] = [];
  for (let i = 0; i < cleaned.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(output);
}

function generateTotpCode(secretBase32: string, counter: number): string {
  const key = decodeBase32(secretBase32);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

function verifyTotpCode(secretBase32: string, code: string): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  const currentCounter = Math.floor(Date.now() / 1000 / 30);
  for (let delta = -1; delta <= 1; delta += 1) {
    const expected = generateTotpCode(secretBase32, currentCounter + delta);
    const a = Buffer.from(expected, 'utf-8');
    const b = Buffer.from(code, 'utf-8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }
  return false;
}

// ---------- Signed AAL2 Session Token ----------
function signMfaToken(uid: string): string {
  const exp = Date.now() + MFA_TOKEN_TTL_MS;
  const payload = `${uid}.${exp}`;
  const sig = crypto.createHmac('sha256', SESSION_SIGNING_KEY).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyMfaToken(token: string, expectedUid: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [uid, expStr, sig] = parts;
  if (uid !== expectedUid) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const payload = `${uid}.${expStr}`;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------- Rate Limiter ----------
function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    return true;
  }
  return entry.count < RATE_LIMIT_MAX_ATTEMPTS;
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    failedAttempts.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearFailedAttempts(key: string): void {
  failedAttempts.delete(key);
}

// ---------- Auth Middleware ----------
interface AuthedRequest extends Request {
  adminUser?: {
    uid: string;
    email: string;
  };
}

async function requireAuthorizedAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const idToken = authHeader.slice(7).trim();
    if (!idToken) {
      res.status(401).json({ error: 'Missing authentication token.' });
      return;
    }

    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = (decoded.email || '').trim().toLowerCase();
    if (!decoded.email_verified || !email || email !== AUTHORIZED_ADMIN_EMAIL) {
      res.status(403).json({ error: 'Access denied. Unauthorized Google account.' });
      return;
    }

    req.adminUser = { uid: decoded.uid, email };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

// ---------- Express Server ----------
async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Admin MFA status check
  app.get('/api/admin/mfa/status', requireAuthorizedAdmin, (req: AuthedRequest, res) => {
    const uid = req.adminUser!.uid;
    const mfaHeader = typeof req.headers['x-mfa-token'] === 'string' ? req.headers['x-mfa-token'] : '';
    const sessionValid = Boolean(mfaHeader && verifyMfaToken(mfaHeader, uid));

    res.json({
      authorized: true,
      enrolled: Boolean(enrolledTotpSecret),
      envManaged: Boolean(ENV_TOTP_SECRET),
      sessionValid,
    });
  });

  // Enroll TOTP authenticator (only when no secret is currently enrolled)
  app.post('/api/admin/mfa/enroll', requireAuthorizedAdmin, async (req: AuthedRequest, res) => {
    const { uid, email } = req.adminUser!;
    if (enrolledTotpSecret) {
      res.status(409).json({ error: 'Two-step verification is already enrolled.' });
      return;
    }

    let secret = pendingEnrollments.get(uid);
    if (!secret) {
      secret = encodeBase32(crypto.randomBytes(20));
      pendingEnrollments.set(uid, secret);
    }

    const issuer = 'NEXMUAAD';
    const label = encodeURIComponent(`${issuer}:${email}`);
    const otpauthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;

    try {
      const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {
        width: 220,
        margin: 1,
        color: { dark: '#0E0F10', light: '#FFFFFF' },
      });
      res.json({ qrDataUrl, manualKey: secret });
    } catch {
      res.status(500).json({ error: 'Could not generate authenticator QR code.' });
    }
  });

  // Verify TOTP code and issue AAL2 session token
  app.post('/api/admin/mfa/verify', requireAuthorizedAdmin, (req: AuthedRequest, res) => {
    const { uid } = req.adminUser!;
    const ip = req.ip || 'unknown';
    const limitKey = `${uid}:${ip}`;

    if (!checkRateLimit(limitKey)) {
      res.status(429).json({
        error: 'Too many failed verification attempts. Please wait 5 minutes and try again.',
      });
      return;
    }

    const rawCode = typeof req.body?.code === 'string' ? req.body.code.replace(/\s+/g, '') : '';
    if (!/^\d{6}$/.test(rawCode)) {
      res.status(400).json({ error: 'Enter a valid 6-digit authenticator code.' });
      return;
    }

    const secretToVerify = enrolledTotpSecret || pendingEnrollments.get(uid);
    if (!secretToVerify) {
      res.status(400).json({ error: 'Authenticator is not enrolled yet.' });
      return;
    }

    if (!verifyTotpCode(secretToVerify, rawCode)) {
      recordFailedAttempt(limitKey);
      res.status(401).json({ error: 'Invalid verification code. Please check your authenticator app.' });
      return;
    }

    clearFailedAttempts(limitKey);

    if (!enrolledTotpSecret) {
      enrolledTotpSecret = secretToVerify;
      pendingEnrollments.delete(uid);
    }

    const mfaToken = signMfaToken(uid);
    res.json({
      verified: true,
      mfaToken,
      expiresInSeconds: MFA_TOKEN_TTL_MS / 1000,
    });
  });

  // Re-verify AAL2 session token
  app.get('/api/admin/session/verify', requireAuthorizedAdmin, (req: AuthedRequest, res) => {
    const uid = req.adminUser!.uid;
    const mfaHeader = typeof req.headers['x-mfa-token'] === 'string' ? req.headers['x-mfa-token'] : '';
    if (!mfaHeader || !verifyMfaToken(mfaHeader, uid)) {
      res.status(403).json({ error: 'Two-step verification required.' });
      return;
    }
    res.json({ valid: true, assuranceLevel: 'AAL2' });
  });

  // Catch-all for unknown /api routes
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Mount Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`NEXMUAAD server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
