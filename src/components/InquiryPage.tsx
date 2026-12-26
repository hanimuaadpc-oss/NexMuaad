import { useState, type FormEvent } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ArrowLeft, Check, Copy, ShieldCheck } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  FIELD_LIMITS,
  InquiryStatus,
  PATTERNS,
  SERVICE_CATEGORIES,
  type ServiceCategory,
} from '../types/models';

interface InquiryPageProps {
  initialService?: ServiceCategory;
  initialProjectNote?: string;
  onBack: () => void;
}

function generateInquiryNumber(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `NEX-${year}-${suffix}`;
}

export function InquiryPage({ initialService, initialProjectNote, onBack }: InquiryPageProps) {
  const [clientName, setClientName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [serviceCategory, setServiceCategory] = useState<ServiceCategory>(
    initialService ?? SERVICE_CATEGORIES[0],
  );
  const [projectTitle, setProjectTitle] = useState(
    initialProjectNote ? `Similar to ${initialProjectNote}` : '',
  );
  const [projectDescription, setProjectDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [timeframe, setTimeframe] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState<{
    inquiryNumber: string;
    submittedAt: string;
    projectTitle: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Honeypot anti-spam trap
    if (honeypot.trim().length > 0) {
      return;
    }

    // Lightweight client cooldown (30s between submissions)
    try {
      const lastSubmit = Number(sessionStorage.getItem('nexmuaad-last-inquiry') || '0');
      if (Date.now() - lastSubmit < 30_000) {
        setErrorMsg('Please wait a moment before submitting another inquiry.');
        return;
      }
    } catch {
      // Ignore storage errors
    }

    const cleanName = clientName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanTitle = projectTitle.trim();
    const cleanDesc = projectDescription.trim();
    const cleanReq = requirements.trim();

    if (cleanName.length < 2 || cleanName.length > FIELD_LIMITS.clientNameMax) {
      setErrorMsg('Please enter your full name (2–120 characters).');
      return;
    }
    if (!PATTERNS.email.test(cleanEmail) || cleanEmail.length > FIELD_LIMITS.emailMax) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (cleanTitle.length < 3 || cleanTitle.length > FIELD_LIMITS.inquiryProjectTitleMax) {
      setErrorMsg('Please enter a project title (3–160 characters).');
      return;
    }
    if (cleanDesc.length < 15 || cleanDesc.length > FIELD_LIMITS.inquiryDescriptionMax) {
      setErrorMsg('Please provide a project description of at least 15 characters.');
      return;
    }
    if (cleanReq.length < 3 || cleanReq.length > FIELD_LIMITS.inquiryRequirementsMax) {
      setErrorMsg('Please list your required features or goals.');
      return;
    }

    setSubmitting(true);
    try {
      const inquiryNumber = generateInquiryNumber();
      const docId = `inq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

      const payload: Record<string, unknown> = {
        inquiryNumber,
        clientName: cleanName,
        email: cleanEmail,
        serviceCategory,
        projectTitle: cleanTitle,
        projectDescription: cleanDesc,
        requirements: cleanReq,
        status: InquiryStatus.NEW,
        archived: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const cleanPhone = phone.trim().slice(0, FIELD_LIMITS.phoneMax);
      const cleanBiz = businessName.trim().slice(0, FIELD_LIMITS.businessNameMax);
      const cleanBudget = estimatedBudget.trim().slice(0, FIELD_LIMITS.estimatedBudgetMax);
      const cleanTime = timeframe.trim().slice(0, FIELD_LIMITS.timeframeMax);
      const cleanExtra = additionalInfo.trim().slice(0, FIELD_LIMITS.additionalInfoMax);

      if (cleanPhone) payload.phone = cleanPhone;
      if (cleanBiz) payload.businessName = cleanBiz;
      if (cleanBudget) payload.estimatedBudget = cleanBudget;
      if (cleanTime) payload.timeframe = cleanTime;
      if (cleanExtra) payload.additionalInfo = cleanExtra;

      try {
        await setDoc(doc(db, 'inquiries', docId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `inquiries/${docId}`);
      }

      try {
        sessionStorage.setItem('nexmuaad-last-inquiry', String(Date.now()));
      } catch {
        // Ignore storage errors
      }

      setSubmittedRef({
        inquiryNumber,
        submittedAt: new Date().toLocaleString(),
        projectTitle: cleanTitle,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? 'Could not save your inquiry right now. Please verify your details and try again.'
          : 'Unexpected submission error.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyRef = async () => {
    if (!submittedRef) return;
    try {
      await navigator.clipboard.writeText(submittedRef.inquiryNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-theme-muted hover:text-[var(--text-main)] mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to home</span>
      </button>

      {submittedRef ? (
        <section className="border border-theme surface-secondary p-8 sm:p-12 space-y-6">
          <p className="font-mono-tech text-xs text-accent">INQUIRY RECEIVED</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Thank you. Your inquiry has been logged.
          </h1>
          <p className="text-base text-theme-muted max-w-xl leading-relaxed">
            Your project inquiry for <strong className="text-[var(--text-main)]">{submittedRef.projectTitle}</strong> is
            stored privately for review by Haani Muaad. No payment is required or collected through this form.
          </p>

          <div className="border border-theme surface-main p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono-tech text-xs text-theme-muted">Reference ID</p>
              <p className="font-mono-tech text-2xl font-bold tabular-nums text-accent">
                {submittedRef.inquiryNumber}
              </p>
              <p className="text-xs text-theme-muted">Submitted {submittedRef.submittedAt}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyRef}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium border border-theme hover:border-[var(--border-strong)] cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-accent" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy ID'}</span>
            </button>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="btn-primary px-6 py-3 text-sm cursor-pointer"
            >
              Return to Website
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmittedRef(null);
                setProjectTitle('');
                setProjectDescription('');
                setRequirements('');
                setAdditionalInfo('');
              }}
              className="px-6 py-3 text-sm font-medium border border-theme hover:border-[var(--border-strong)] cursor-pointer"
            >
              Submit Another Inquiry
            </button>
          </div>
        </section>
      ) : (
        <section className="space-y-10">
          <div className="space-y-4">
            <p className="font-mono-tech text-xs text-accent">Project Inquiry</p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight [text-wrap:balance]">
              Start a Project
            </h1>
            <p className="text-base text-theme-muted max-w-2xl leading-relaxed">
              Share your requirements below to initiate a technical discussion. No account is required, and no
              online payment or checkout is collected on this website.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8 border border-theme surface-secondary p-6 sm:p-10" noValidate>
            {/* Honeypot */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="clientName" className="block text-sm font-medium">
                  Full name <span className="text-accent">*</span>
                </label>
                <input
                  id="clientName"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.clientNameMax}
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-4 py-3 text-sm border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="email" className="block text-sm font-medium">
                  Email address <span className="text-accent">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  maxLength={FIELD_LIMITS.emailMax}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-4 py-3 text-sm border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="phone" className="block text-sm font-medium">
                  Phone number <span className="text-xs text-theme-muted font-normal">(optional)</span>
                </label>
                <input
                  id="phone"
                  type="tel"
                  maxLength={FIELD_LIMITS.phoneMax}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 000 0000"
                  className="w-full px-4 py-3 text-sm border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="businessName" className="block text-sm font-medium">
                  Business name <span className="text-xs text-theme-muted font-normal">(optional)</span>
                </label>
                <input
                  id="businessName"
                  type="text"
                  maxLength={FIELD_LIMITS.businessNameMax}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Organization or brand"
                  className="w-full px-4 py-3 text-sm border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="serviceCategory" className="block text-sm font-medium">
                  Service category <span className="text-accent">*</span>
                </label>
                <select
                  id="serviceCategory"
                  value={serviceCategory}
                  onChange={(e) => setServiceCategory(e.target.value as ServiceCategory)}
                  className="w-full px-4 py-3 text-sm border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
                >
                  {SERVICE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="projectTitle" className="block text-sm font-medium">
                  Project title <span className="text-accent">*</span>
                </label>
                <input
                  id="projectTitle"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.inquiryProjectTitleMax}
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="Short name for your project"
                  className="w-full px-4 py-3 text-sm border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="projectDescription" className="block text-sm font-medium">
                Project description <span className="text-accent">*</span>
              </label>
              <textarea
                id="projectDescription"
                rows={4}
                required
                maxLength={FIELD_LIMITS.inquiryDescriptionMax}
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                placeholder="Describe the problem you want to solve, the audience, and the intended outcome."
                className="w-full px-4 py-3 text-sm border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="requirements" className="block text-sm font-medium">
                Required features <span className="text-accent">*</span>
              </label>
              <textarea
                id="requirements"
                rows={3}
                required
                maxLength={FIELD_LIMITS.inquiryRequirementsMax}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="List key modules, integrations, dashboards, or workflows needed."
                className="w-full px-4 py-3 text-sm border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="estimatedBudget" className="block text-sm font-medium">
                  Estimated budget <span className="text-xs text-theme-muted font-normal">(optional)</span>
                </label>
                <input
                  id="estimatedBudget"
                  type="text"
                  maxLength={FIELD_LIMITS.estimatedBudgetMax}
                  value={estimatedBudget}
                  onChange={(e) => setEstimatedBudget(e.target.value)}
                  placeholder="e.g. $1,500 – $3,000 or To be discussed"
                  className="w-full px-4 py-3 text-sm border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="timeframe" className="block text-sm font-medium">
                  Expected completion timeframe <span className="text-xs text-theme-muted font-normal">(optional)</span>
                </label>
                <input
                  id="timeframe"
                  type="text"
                  maxLength={FIELD_LIMITS.timeframeMax}
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value)}
                  placeholder="e.g. 4–6 weeks"
                  className="w-full px-4 py-3 text-sm border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="additionalInfo" className="block text-sm font-medium">
                Additional information <span className="text-xs text-theme-muted font-normal">(optional)</span>
              </label>
              <textarea
                id="additionalInfo"
                rows={3}
                maxLength={FIELD_LIMITS.additionalInfoMax}
                value={additionalInfo}
                onChange={(e) => setAdditionalInfo(e.target.value)}
                placeholder="References, existing systems, or helpful context."
                className="w-full px-4 py-3 text-sm border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
              />
            </div>

            {errorMsg && (
              <div role="alert" className="border border-red-500/40 bg-red-500/5 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                {errorMsg}
              </div>
            )}

            <div className="border-t border-theme pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-2.5 text-xs text-theme-muted max-w-md">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-accent" />
                <p>
                  Privacy notice: Your inquiry details are stored privately and are only accessible by the
                  authorized NEXMUAAD administrator. Nothing is shared publicly.
                </p>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary px-8 py-3.5 text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Submitting Inquiry…' : 'Submit Project Inquiry'}
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
  );
}
