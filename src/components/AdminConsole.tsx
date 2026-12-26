import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Archive,
  Bell,
  Briefcase,
  CheckCheck,
  ExternalLink,
  FileText,
  FolderKanban,
  Inbox,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { DEFAULT_SITE_CONTENT, INITIAL_PROJECTS, INITIAL_SERVICES } from '../lib/seedData';
import { NexLogo } from './NexLogo';
import { LayerSvgStudio } from './LayerSvgStudio';
import {
  FIELD_LIMITS,
  INQUIRY_STATUS_OPTIONS,
  InquiryStatus,
  PROJECT_STATUS_OPTIONS,
  SERVICE_CATEGORIES,
  sanitizeHref,
  type AuditLogRecord,
  type ClientRecord,
  type InquiryNoteRecord,
  type InquiryRecord,
  type NotificationRecord,
  type ProjectRecord,
  type ProjectStatus,
  type ProjectVisualType,
  type ServiceRecord,
  type ServiceVisualType,
  type SiteContentRecord,
  type ThemeMode,
} from '../types/models';

type AdminTab =
  | 'dashboard'
  | 'inquiries'
  | 'clients'
  | 'projects'
  | 'services'
  | 'notifications'
  | 'content'
  | 'studio'
  | 'settings';

interface AdminConsoleProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onExitToSite: () => void;
}

const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;

function formatDate(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  return ts.toDate().toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusClass(status: InquiryStatus): string {
  switch (status) {
    case InquiryStatus.NEW:
      return 'text-accent font-semibold';
    case InquiryStatus.ACCEPTED:
    case InquiryStatus.COMPLETED:
      return 'text-emerald-700 dark:text-emerald-400 font-semibold';
    case InquiryStatus.IN_PROGRESS:
      return 'text-sky-700 dark:text-sky-400 font-semibold';
    case InquiryStatus.UNDER_REVIEW:
      return 'text-amber-700 dark:text-amber-400 font-semibold';
    case InquiryStatus.REJECTED:
    case InquiryStatus.CANCELLED:
      return 'text-red-700 dark:text-red-400 font-semibold';
    default:
      return 'text-theme-muted';
  }
}

export function AdminConsole({ theme, onToggleTheme, onExitToSite }: AdminConsoleProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Server-verified AAL2 MFA state (token held strictly in React memory)
  const [mfaChecking, setMfaChecking] = useState(false);
  const [mfaEnrolled, setMfaEnrolled] = useState(false);
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [mfaError, setMfaError] = useState('');
  const [mfaSubmitting, setMfaSubmitting] = useState(false);

  // Admin navigation state
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Firestore data state
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [siteForm, setSiteForm] = useState<SiteContentRecord>(DEFAULT_SITE_CONTENT);

  // Inquiry management UI
  const [inqSearch, setInqSearch] = useState('');
  const [inqServiceFilter, setInqServiceFilter] = useState<string>('ALL');
  const [inqStatusFilter, setInqStatusFilter] = useState<string>('ALL');
  const [showArchived, setShowArchived] = useState(false);
  const [inqSortDesc, setInqSortDesc] = useState(true);
  const [selectedInquiryId, setSelectedInquiryId] = useState<string | null>(null);
  const [inquiryNotes, setInquiryNotes] = useState<InquiryNoteRecord[]>([]);
  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteType, setNewNoteType] = useState<'NOTE' | 'COMMUNICATION'>('NOTE');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Feedback & browser notification state
  const [toast, setToast] = useState<string>('');
  const [browserNotifStatus, setBrowserNotifStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  );
  const seenInquiryIdsRef = useRef<Set<string> | null>(null);

  // Project editor modal state
  const [editingProject, setEditingProject] = useState<Partial<ProjectRecord> | null>(null);
  const [projectTechInput, setProjectTechInput] = useState('');

  // Client editor modal state
  const [editingClient, setEditingClient] = useState<Partial<ClientRecord> | null>(null);

  // Service editor state
  const [editingService, setEditingService] = useState<ServiceRecord | null>(null);
  const [serviceFeaturesInput, setServiceFeaturesInput] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 3500);
  }, []);

  const logAudit = useCallback(
    async (action: string, target: string, details?: string) => {
      if (!user || !user.email) return;
      try {
        await addDoc(collection(db, 'auditLogs'), {
          action: action.slice(0, FIELD_LIMITS.auditActionMax),
          actorEmail: user.email,
          actorUid: user.uid,
          target: target.slice(0, FIELD_LIMITS.auditTargetMax),
          ...(details ? { details: details.slice(0, FIELD_LIMITS.auditDetailsMax) } : {}),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.error('Audit log error:', err);
      }
    },
    [user],
  );

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setAuthError('');
      setMfaError('');

      if (!nextUser) {
        setMfaToken(null);
        setQrDataUrl('');
        setManualKey('');
        setMfaEnrolled(false);
        return;
      }

      // Immediately verify authorization with the Express server
      setMfaChecking(true);
      try {
        const idToken = await nextUser.getIdToken();
        const res = await fetch('/api/admin/mfa/status', {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          setAuthError(data.error || 'Access denied. This Google account is not authorized.');
          await signOut(auth);
          setMfaChecking(false);
          return;
        }
        const data = (await res.json()) as { enrolled: boolean };
        setMfaEnrolled(Boolean(data.enrolled));

        if (!data.enrolled) {
          const enrollRes = await fetch('/api/admin/mfa/enroll', {
            method: 'POST',
            headers: { Authorization: `Bearer ${idToken}` },
          });
          if (enrollRes.ok) {
            const enrollData = (await enrollRes.json()) as {
              qrDataUrl: string;
              manualKey: string;
            };
            setQrDataUrl(enrollData.qrDataUrl);
            setManualKey(enrollData.manualKey);
          }
        }
      } catch {
        setAuthError('Could not reach the authentication verification service.');
      } finally {
        setMfaChecking(false);
      }
    });
    return unsub;
  }, []);

  // Inactivity timeout locking the AAL2 session after 15 minutes idle
  useEffect(() => {
    if (!mfaToken) return;
    let timer = window.setTimeout(() => {
      setMfaToken(null);
      setTotpCode('');
      setMfaError('Session locked after inactivity. Enter your authenticator code to resume.');
    }, INACTIVITY_TIMEOUT_MS);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setMfaToken(null);
        setTotpCode('');
        setMfaError('Session locked after inactivity. Enter your authenticator code to resume.');
      }, INACTIVITY_TIMEOUT_MS);
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [mfaToken]);

  const adminUnlocked = Boolean(authReady && user && mfaToken);

  // Live Firestore listeners ONLY after verified Google + TOTP AAL2 session
  useEffect(() => {
    if (!adminUnlocked || !user) return;

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(200)),
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InquiryRecord, 'id'>) }));
          setInquiries(rows);

          // Notify on genuinely new incoming inquiries after initial load
          const currentIds = new Set(rows.map((r) => r.id));
          if (seenInquiryIdsRef.current !== null) {
            const newcomers = rows.filter((r) => !seenInquiryIdsRef.current!.has(r.id));
            if (newcomers.length > 0) {
              const latest = newcomers[0];
              showToast(`New inquiry received: ${latest.inquiryNumber} — ${latest.projectTitle}`);
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                new Notification('NEXMUAAD — New Project Inquiry', {
                  body: `${latest.clientName}: ${latest.projectTitle} (${latest.inquiryNumber})`,
                });
              }
            }
          }
          seenInquiryIdsRef.current = currentIds;
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'inquiries'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'clients'), orderBy('createdAt', 'desc'), limit(200)),
        (snap) => {
          setClients(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClientRecord, 'id'>) })));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'clients'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'projects'), orderBy('createdAt', 'desc'), limit(100)),
        (snap) => {
          setProjects(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectRecord, 'id'>) })));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'projects'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'services'), orderBy('displayOrder', 'asc'), limit(50)),
        (snap) => {
          setServices(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRecord, 'id'>) })));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'services'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(100)),
        (snap) => {
          setNotifications(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationRecord, 'id'>) })),
          );
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'notifications'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(150)),
        (snap) => {
          setAuditLogs(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) })),
          );
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'auditLogs'),
      ),
    );

    // Load editable site content once
    void getDocs(query(collection(db, 'siteContent'), limit(5)))
      .then((snap) => {
        const mainDoc = snap.docs.find((d) => d.id === 'main');
        if (mainDoc) {
          setSiteForm({ id: 'main', ...(mainDoc.data() as Omit<SiteContentRecord, 'id'>) });
        }
      })
      .catch(() => {
        // Use defaults until saved
      });

    return () => unsubs.forEach((fn) => fn());
  }, [adminUnlocked, user, showToast]);

  // Listen to internal notes for the selected inquiry
  useEffect(() => {
    if (!adminUnlocked || !selectedInquiryId) {
      setInquiryNotes([]);
      return;
    }
    const notesPath = `inquiries/${selectedInquiryId}/notes`;
    const unsub = onSnapshot(
      query(collection(db, notesPath), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        setInquiryNotes(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InquiryNoteRecord, 'id'>) })),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, notesPath),
    );
    return unsub;
  }, [adminUnlocked, selectedInquiryId]);

  // Auth Actions
  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Sign-in popup was closed before completing.'
          : 'Google sign-in failed. Please try again.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyTotp = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setMfaError('');
    setMfaSubmitting(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/mfa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ code: totpCode.trim() }),
      });
      const data = (await res.json()) as { error?: string; mfaToken?: string };
      if (!res.ok || !data.mfaToken) {
        setMfaError(data.error || 'Verification failed.');
        setMfaSubmitting(false);
        return;
      }
      setMfaToken(data.mfaToken);
      setMfaEnrolled(true);
      setTotpCode('');
      setQrDataUrl('');
      setManualKey('');
      void logAudit('ADMIN_LOGIN_MFA_VERIFIED', 'admin-console', 'AAL2 TOTP verified');
    } catch {
      setMfaError('Network error while verifying code.');
    } finally {
      setMfaSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (user) {
      void logAudit('ADMIN_LOGOUT', 'admin-console');
    }
    setMfaToken(null);
    seenInquiryIdsRef.current = null;
    await signOut(auth);
  };

  // Seed initial canonical services, projects & siteContent (explicit one-click admin action)
  const handleSeedCatalog = async () => {
    try {
      const batch = writeBatch(db);
      INITIAL_SERVICES.forEach((svc) => {
        batch.set(doc(db, 'services', svc.id), {
          title: svc.title,
          slug: svc.slug,
          description: svc.description,
          features: svc.features,
          visualType: svc.visualType,
          displayOrder: svc.displayOrder,
          published: svc.published,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      INITIAL_PROJECTS.forEach((proj) => {
        batch.set(doc(db, 'projects', proj.id), {
          title: proj.title,
          description: proj.description,
          category: proj.category,
          status: proj.status,
          technologies: proj.technologies,
          visualType: proj.visualType,
          featured: proj.featured,
          published: proj.published,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      batch.set(doc(db, 'siteContent', 'main'), {
        heroHeadline: DEFAULT_SITE_CONTENT.heroHeadline,
        heroDescription: DEFAULT_SITE_CONTENT.heroDescription,
        aboutTitle: DEFAULT_SITE_CONTENT.aboutTitle,
        aboutDescription: DEFAULT_SITE_CONTENT.aboutDescription,
        contactEmail: DEFAULT_SITE_CONTENT.contactEmail,
        githubUrl: DEFAULT_SITE_CONTENT.githubUrl,
        linkedinUrl: DEFAULT_SITE_CONTENT.linkedinUrl,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      void logAudit('SEED_INITIAL_CATALOG', 'services,projects,siteContent');
      showToast('Published default services, project concepts, and site copy to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch-seed');
    }
  };

  // Inquiry Actions
  const handleUpdateInquiryStatus = async (inq: InquiryRecord, nextStatus: InquiryStatus) => {
    try {
      await updateDoc(doc(db, 'inquiries', inq.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'notifications'), {
        title: `Status Updated: ${inq.inquiryNumber}`,
        message: `${inq.projectTitle} moved from ${inq.status} to ${nextStatus}.`,
        type: 'STATUS_CHANGE',
        inquiryId: inq.id,
        isRead: false,
        createdAt: serverTimestamp(),
      });
      await logAudit('UPDATE_INQUIRY_STATUS', inq.inquiryNumber, `${inq.status} -> ${nextStatus}`);
      showToast(`Updated ${inq.inquiryNumber} to ${nextStatus}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `inquiries/${inq.id}`);
    }
  };

  const handleToggleArchiveInquiry = async (inq: InquiryRecord) => {
    try {
      await updateDoc(doc(db, 'inquiries', inq.id), {
        archived: !inq.archived,
        updatedAt: serverTimestamp(),
      });
      await logAudit(inq.archived ? 'UNARCHIVE_INQUIRY' : 'ARCHIVE_INQUIRY', inq.inquiryNumber);
      showToast(inq.archived ? 'Inquiry restored.' : 'Inquiry archived.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `inquiries/${inq.id}`);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'inquiries', id));
      if (selectedInquiryId === id) setSelectedInquiryId(null);
      setConfirmDeleteId(null);
      await logAudit('DELETE_INQUIRY', id);
      showToast('Inquiry deleted permanently.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `inquiries/${id}`);
    }
  };

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedInquiryId || !user || !newNoteText.trim()) return;
    const path = `inquiries/${selectedInquiryId}/notes`;
    try {
      await addDoc(collection(db, path), {
        inquiryId: selectedInquiryId,
        note: newNoteText.trim().slice(0, FIELD_LIMITS.noteMax),
        entryType: newNoteType,
        authorUid: user.uid,
        createdAt: serverTimestamp(),
      });
      setNewNoteText('');
      await logAudit('ADD_INQUIRY_NOTE', selectedInquiryId, newNoteType);
      showToast('Entry saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handlePromoteToClient = async (inq: InquiryRecord) => {
    const existingClient = clients.find((c) => c.email.toLowerCase() === inq.email.toLowerCase());
    if (existingClient) {
      showToast('Client already exists in your directory.');
      return;
    }
    try {
      const payload: Record<string, unknown> = {
        name: inq.clientName,
        email: inq.email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (inq.phone) payload.phone = inq.phone;
      if (inq.businessName) payload.businessName = inq.businessName;
      payload.notes = `Added from inquiry ${inq.inquiryNumber}`;
      await addDoc(collection(db, 'clients'), payload);
      await logAudit('CREATE_CLIENT_FROM_INQUIRY', inq.email);
      showToast(`Added ${inq.clientName} to Clients.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'clients');
    }
  };

  // Client CRUD
  const handleSaveClient = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingClient?.name?.trim() || !editingClient?.email?.trim()) return;
    try {
      const payload: Record<string, unknown> = {
        name: editingClient.name.trim().slice(0, FIELD_LIMITS.clientNameMax),
        email: editingClient.email.trim().toLowerCase().slice(0, FIELD_LIMITS.emailMax),
        updatedAt: serverTimestamp(),
      };
      if (editingClient.phone?.trim()) payload.phone = editingClient.phone.trim().slice(0, FIELD_LIMITS.phoneMax);
      if (editingClient.businessName?.trim()) payload.businessName = editingClient.businessName.trim().slice(0, FIELD_LIMITS.businessNameMax);
      if (editingClient.notes?.trim()) payload.notes = editingClient.notes.trim().slice(0, FIELD_LIMITS.noteMax);

      if (editingClient.id) {
        await updateDoc(doc(db, 'clients', editingClient.id), payload);
        await logAudit('UPDATE_CLIENT', String(payload.email));
      } else {
        await addDoc(collection(db, 'clients'), { ...payload, createdAt: serverTimestamp() });
        await logAudit('CREATE_CLIENT', String(payload.email));
      }
      setEditingClient(null);
      showToast('Client saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'clients');
    }
  };

  // Project CRUD
  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProject?.title?.trim() || !editingProject?.description?.trim()) return;
    const technologies = projectTechInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, FIELD_LIMITS.projectTechnologiesMax);
    const payload: Record<string, unknown> = {
      title: editingProject.title.trim().slice(0, FIELD_LIMITS.projectTitleMax),
      description: editingProject.description.trim().slice(0, FIELD_LIMITS.projectDescriptionMax),
      category: (editingProject.category || 'Custom Web Application').trim().slice(0, FIELD_LIMITS.projectCategoryMax),
      status: (editingProject.status || 'CONCEPT') as ProjectStatus,
      technologies,
      visualType: (editingProject.visualType || 'custom') as ProjectVisualType,
      featured: Boolean(editingProject.featured),
      published: Boolean(editingProject.published),
      updatedAt: serverTimestamp(),
    };
    const safeProjectUrl = sanitizeHref(editingProject.projectUrl);
    if (safeProjectUrl) payload.projectUrl = safeProjectUrl;
    const safeCoverUrl = sanitizeHref(editingProject.coverImageUrl);
    if (safeCoverUrl) payload.coverImageUrl = safeCoverUrl;

    try {
      if (editingProject.id) {
        await updateDoc(doc(db, 'projects', editingProject.id), payload);
        await logAudit('UPDATE_PROJECT', String(payload.title));
      } else {
        await addDoc(collection(db, 'projects'), { ...payload, createdAt: serverTimestamp() });
        await logAudit('CREATE_PROJECT', String(payload.title));
      }
      setEditingProject(null);
      showToast('Project saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'projects');
    }
  };

  // Service Update
  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    const features = serviceFeaturesInput
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, FIELD_LIMITS.serviceFeaturesMax);
    try {
      await updateDoc(doc(db, 'services', editingService.id), {
        title: editingService.title.trim().slice(0, FIELD_LIMITS.serviceTitleMax),
        slug: editingService.slug.trim().slice(0, FIELD_LIMITS.serviceSlugMax),
        description: editingService.description.trim().slice(0, FIELD_LIMITS.serviceDescriptionMax),
        features,
        visualType: editingService.visualType as ServiceVisualType,
        displayOrder: Number(editingService.displayOrder) || 1,
        published: Boolean(editingService.published),
        updatedAt: serverTimestamp(),
      });
      setEditingService(null);
      await logAudit('UPDATE_SERVICE', editingService.title);
      showToast('Service updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `services/${editingService.id}`);
    }
  };

  // Website Content Save
  const handleSaveSiteContent = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        heroHeadline: siteForm.heroHeadline.trim().slice(0, FIELD_LIMITS.heroHeadlineMax),
        heroDescription: siteForm.heroDescription.trim().slice(0, FIELD_LIMITS.heroDescriptionMax),
        aboutTitle: siteForm.aboutTitle.trim().slice(0, FIELD_LIMITS.aboutTitleMax),
        aboutDescription: siteForm.aboutDescription.trim().slice(0, FIELD_LIMITS.aboutDescriptionMax),
        updatedAt: serverTimestamp(),
      };
      if (siteForm.contactEmail?.trim()) payload.contactEmail = siteForm.contactEmail.trim();
      const safeGh = sanitizeHref(siteForm.githubUrl);
      if (safeGh) payload.githubUrl = safeGh;
      const safeLi = sanitizeHref(siteForm.linkedinUrl);
      if (safeLi) payload.linkedinUrl = safeLi;

      await setDoc(doc(db, 'siteContent', 'main'), payload);
      await logAudit('UPDATE_SITE_CONTENT', 'siteContent/main');
      showToast('Website content updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteContent/main');
    }
  };

  // Notifications
  const unreadNotifCount = useMemo(
    () =>
      notifications.filter((n) => !n.isRead).length +
      inquiries.filter((i) => i.status === InquiryStatus.NEW && !i.archived).length,
    [notifications, inquiries],
  );

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((n) => batch.update(doc(db, 'notifications', n.id), { isRead: true }));
      await batch.commit();
      showToast('All notifications marked read.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'notifications');
    }
  };

  const handleRequestBrowserNotif = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setBrowserNotifStatus(perm);
    showToast(perm === 'granted' ? 'Browser notifications enabled.' : 'Browser notifications not enabled.');
  };

  // Filtered Inquiries
  const filteredInquiries = useMemo(() => {
    const q = inqSearch.trim().toLowerCase();
    return inquiries
      .filter((inq) => (showArchived ? inq.archived : !inq.archived))
      .filter((inq) => (inqServiceFilter === 'ALL' ? true : inq.serviceCategory === inqServiceFilter))
      .filter((inq) => (inqStatusFilter === 'ALL' ? true : inq.status === inqStatusFilter))
      .filter((inq) => {
        if (!q) return true;
        return (
          inq.inquiryNumber.toLowerCase().includes(q) ||
          inq.clientName.toLowerCase().includes(q) ||
          inq.email.toLowerCase().includes(q) ||
          inq.projectTitle.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const at = a.createdAt?.toMillis?.() ?? 0;
        const bt = b.createdAt?.toMillis?.() ?? 0;
        return inqSortDesc ? bt - at : at - bt;
      });
  }, [inquiries, inqSearch, inqServiceFilter, inqStatusFilter, showArchived, inqSortDesc]);

  const selectedInquiry = useMemo(
    () => inquiries.find((i) => i.id === selectedInquiryId) ?? null,
    [inquiries, selectedInquiryId],
  );

  // Dashboard Metrics
  const kpis = useMemo(
    () => [
      { label: 'Total Inquiries', value: inquiries.length },
      { label: 'New Inquiries', value: inquiries.filter((i) => i.status === InquiryStatus.NEW).length },
      { label: 'Under Review', value: inquiries.filter((i) => i.status === InquiryStatus.UNDER_REVIEW).length },
      { label: 'Accepted Projects', value: inquiries.filter((i) => i.status === InquiryStatus.ACCEPTED).length },
      { label: 'Projects In Progress', value: inquiries.filter((i) => i.status === InquiryStatus.IN_PROGRESS).length },
      { label: 'Completed Projects', value: inquiries.filter((i) => i.status === InquiryStatus.COMPLETED).length },
    ],
    [inquiries],
  );

  // ---------- GATE 1: Loading / Google Sign-In ----------
  if (!authReady || mfaChecking) {
    return (
      <div className="min-h-screen surface-main flex items-center justify-center px-6">
        <div className="text-center space-y-4">
          <NexLogo lockup="stacked" theme={theme} />
          <p className="font-mono-tech text-xs text-theme-muted">Verifying administrative access…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen surface-main bg-tech-grid flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md border border-theme surface-elevated p-8 sm:p-10 space-y-7">
          <div className="space-y-4">
            <NexLogo lockup="horizontal" theme={theme} />
            <div className="space-y-1.5">
              <p className="font-mono-tech text-xs text-accent">Private Control Centre</p>
              <h1 className="text-2xl font-bold tracking-tight">Administrator Sign-In</h1>
              <p className="text-sm text-theme-muted leading-relaxed">
                Restricted to the single pre-authorized Google account. Public registration is disabled.
              </p>
            </div>
          </div>

          {authError && (
            <div role="alert" className="border border-red-500/40 bg-red-500/5 p-3.5 text-sm text-red-700 dark:text-red-300">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleLogin}
            className="btn-primary w-full py-3.5 text-sm cursor-pointer disabled:opacity-60"
          >
            {authBusy ? 'Signing in…' : 'Sign in with Google'}
          </button>

          <div className="pt-4 border-t border-theme flex items-center justify-between text-xs text-theme-muted">
            <button type="button" onClick={onExitToSite} className="hover:text-[var(--text-main)] cursor-pointer">
              ← Back to website
            </button>
            <button type="button" onClick={onToggleTheme} className="hover:text-[var(--text-main)] cursor-pointer">
              {theme === 'dark' ? 'Light theme' : 'Dark theme'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- GATE 2: Mandatory TOTP Two-Step Verification (AAL2) ----------
  if (!mfaToken) {
    return (
      <div className="min-h-screen surface-main bg-tech-grid flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md border border-theme surface-elevated p-8 sm:p-10 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <NexLogo lockup="mark" theme={theme} />
              <ShieldCheck className="w-5 h-5 text-accent" />
            </div>
            <p className="font-mono-tech text-xs text-accent">Step 2 of 2 · Authenticator Verification</p>
            <h1 className="text-2xl font-bold tracking-tight">
              {mfaEnrolled ? 'Enter verification code' : 'Enroll authenticator app'}
            </h1>
            <p className="text-sm text-theme-muted leading-relaxed">
              {mfaEnrolled
                ? 'Signed in as the authorized administrator. Enter the 6-digit code from your authenticator app to unlock the dashboard.'
                : 'Scan this QR code with Google Authenticator, Authy, or 1Password, then enter the 6-digit code to finish securing this account.'}
            </p>
          </div>

          {!mfaEnrolled && qrDataUrl && (
            <div className="border border-theme surface-secondary p-4 space-y-3 text-center">
              <img
                src={qrDataUrl}
                alt="TOTP Authenticator Enrollment QR Code"
                className="w-44 h-44 mx-auto bg-white p-2 border border-theme"
              />
              {manualKey && (
                <div className="space-y-1">
                  <p className="text-[11px] font-mono-tech text-theme-muted">Manual setup key</p>
                  <p className="text-xs font-mono-tech break-all select-all">{manualKey}</p>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleVerifyTotp} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="totpCode" className="block text-sm font-medium">
                6-digit authenticator code
              </label>
              <input
                id="totpCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full px-4 py-3 text-center text-xl font-mono-tech tracking-[0.35em] border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
              />
            </div>

            {mfaError && (
              <div role="alert" className="border border-red-500/40 bg-red-500/5 p-3 text-xs text-red-700 dark:text-red-300">
                {mfaError}
              </div>
            )}

            <button
              type="submit"
              disabled={mfaSubmitting || totpCode.length !== 6}
              className="btn-primary w-full py-3.5 text-sm cursor-pointer disabled:opacity-50"
            >
              {mfaSubmitting ? 'Verifying…' : 'Verify and Open Console'}
            </button>
          </form>

          <div className="pt-4 border-t border-theme flex items-center justify-between text-xs text-theme-muted">
            <button type="button" onClick={handleLogout} className="hover:text-[var(--text-main)] cursor-pointer">
              Sign out
            </button>
            <button type="button" onClick={onExitToSite} className="hover:text-[var(--text-main)] cursor-pointer">
              Public site
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- AUTHENTICATED ADMIN DASHBOARD ----------
  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'inquiries', label: 'Inquiries', icon: Inbox, badge: inquiries.filter((i) => i.status === InquiryStatus.NEW && !i.archived).length },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'services', label: 'Services', icon: Briefcase },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
    { id: 'content', label: 'Website Content', icon: FileText },
    { id: 'studio', label: 'SVG Studio', icon: Layers },
    { id: 'settings', label: 'Settings & Audit', icon: Settings },
  ];

  return (
    <div className="min-h-screen surface-main flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-theme surface-secondary flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-theme flex items-center justify-between">
          <button type="button" onClick={onExitToSite} className="cursor-pointer" aria-label="View public site">
            <NexLogo lockup="horizontal" theme={theme} className="scale-90 origin-left" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-fill)] text-[var(--accent-on-fill)]'
                    : 'text-theme-muted hover:text-[var(--text-main)] hover:bg-[var(--bg-main)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className={`font-mono-tech text-[11px] tabular-nums ${active ? '' : 'text-accent'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-theme space-y-1">
          <button
            type="button"
            onClick={onExitToSite}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-theme-muted hover:text-[var(--text-main)] cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Public Website</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-700 dark:text-red-400 hover:bg-[var(--bg-main)] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 border-b border-theme px-5 sm:px-8 flex items-center justify-between gap-4 surface-main sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 border border-theme cursor-pointer"
              aria-label="Open sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="truncate">
              <p className="text-sm font-bold capitalize truncate">
                {navItems.find((n) => n.id === activeTab)?.label}
              </p>
              <p className="text-[11px] font-mono-tech text-theme-muted truncate">
                {user.email} · Verified 2FA Session
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(services.length === 0 || projects.length === 0) && (
              <button
                type="button"
                onClick={handleSeedCatalog}
                className="btn-primary px-3.5 py-2 text-xs cursor-pointer whitespace-nowrap"
              >
                Publish Default Content
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="w-9 h-9 inline-flex items-center justify-center border border-theme surface-secondary cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-accent" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-8">
          {toast && (
            <div className="border border-[var(--accent-text)] surface-secondary px-4 py-3 text-xs font-mono-tech flex items-center justify-between">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast('')} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {kpis.map((kpi) => (
                  <div key={kpi.label} className="border border-theme surface-secondary p-5 space-y-2">
                    <p className="text-xs text-theme-muted">{kpi.label}</p>
                    <p className="text-3xl font-bold font-mono-tech tabular-nums">{kpi.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 border border-theme surface-main">
                  <div className="px-5 py-4 border-b border-theme flex items-center justify-between">
                    <h2 className="text-sm font-bold">Recent Inquiries</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('inquiries')}
                      className="text-xs text-accent font-medium cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  {inquiries.length === 0 ? (
                    <p className="p-6 text-sm text-theme-muted">
                      No inquiries submitted yet. New project briefs appear here in real time.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--border-subtle)]">
                      {inquiries.slice(0, 6).map((inq) => (
                        <button
                          key={inq.id}
                          type="button"
                          onClick={() => {
                            setSelectedInquiryId(inq.id);
                            setActiveTab('inquiries');
                          }}
                          className="w-full text-left px-5 py-3.5 hover:bg-[var(--bg-secondary)] transition-colors flex items-center justify-between gap-4 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{inq.projectTitle}</p>
                            <p className="text-xs text-theme-muted truncate">
                              {inq.inquiryNumber} · {inq.clientName} · {inq.serviceCategory}
                            </p>
                          </div>
                          <span className={`font-mono-tech text-[11px] shrink-0 ${statusClass(inq.status)}`}>
                            {inq.status}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 border border-theme surface-main">
                  <div className="px-5 py-4 border-b border-theme flex items-center justify-between">
                    <h2 className="text-sm font-bold">Latest Notifications</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('notifications')}
                      className="text-xs text-accent font-medium cursor-pointer"
                    >
                      Manage
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="p-6 text-sm text-theme-muted">
                      Status changes and administrative events will appear here.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--border-subtle)]">
                      {notifications.slice(0, 5).map((n) => (
                        <div key={n.id} className="px-5 py-3.5 space-y-1">
                          <p className={`text-xs font-semibold ${n.isRead ? 'text-theme-muted' : ''}`}>{n.title}</p>
                          <p className="text-xs text-theme-muted">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* INQUIRIES */}
          {activeTab === 'inquiries' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={inqSearch}
                    onChange={(e) => setInqSearch(e.target.value)}
                    placeholder="Search ID, client, email, or project…"
                    className="w-full pl-9 pr-4 py-2.5 text-sm border border-theme surface-secondary focus:outline-none focus:border-[var(--accent-text)]"
                  />
                </div>
                <select
                  value={inqServiceFilter}
                  onChange={(e) => setInqServiceFilter(e.target.value)}
                  className="px-3 py-2.5 text-xs border border-theme surface-secondary"
                >
                  <option value="ALL">All services</option>
                  {SERVICE_CATEGORIES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <select
                  value={inqStatusFilter}
                  onChange={(e) => setInqStatusFilter(e.target.value)}
                  className="px-3 py-2.5 text-xs border border-theme surface-secondary"
                >
                  <option value="ALL">All statuses</option>
                  {INQUIRY_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setInqSortDesc((p) => !p)}
                  className="px-3 py-2.5 text-xs border border-theme surface-secondary cursor-pointer"
                >
                  {inqSortDesc ? 'Newest first' : 'Oldest first'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowArchived((p) => !p)}
                  className={`px-3 py-2.5 text-xs border border-theme cursor-pointer ${
                    showArchived ? 'bg-[var(--accent-fill)] text-[var(--accent-on-fill)]' : 'surface-secondary'
                  }`}
                >
                  {showArchived ? 'Showing Archived' : 'Show Archived'}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className={`${selectedInquiry ? 'lg:col-span-6' : 'lg:col-span-12'} border border-theme overflow-x-auto`}>
                  <table className="w-full text-sm">
                    <thead className="border-b border-theme surface-secondary text-left font-mono-tech text-xs text-theme-muted">
                      <tr>
                        <th className="py-3 px-4">Reference</th>
                        <th className="py-3 px-4">Project</th>
                        <th className="py-3 px-4">Client</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {filteredInquiries.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-sm text-theme-muted">
                            No matching inquiries found.
                          </td>
                        </tr>
                      ) : (
                        filteredInquiries.map((inq) => (
                          <tr
                            key={inq.id}
                            onClick={() => setSelectedInquiryId(inq.id)}
                            className={`cursor-pointer hover:bg-[var(--bg-secondary)] transition-colors ${
                              selectedInquiryId === inq.id ? 'bg-[var(--bg-secondary)]' : ''
                            }`}
                          >
                            <td className="py-3 px-4 font-mono-tech text-xs tabular-nums whitespace-nowrap">
                              {inq.inquiryNumber}
                            </td>
                            <td className="py-3 px-4 font-medium">{inq.projectTitle}</td>
                            <td className="py-3 px-4 text-xs text-theme-muted">{inq.clientName}</td>
                            <td className={`py-3 px-4 font-mono-tech text-[11px] whitespace-nowrap ${statusClass(inq.status)}`}>
                              {inq.status}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {selectedInquiry && (
                  <div className="lg:col-span-6 border border-theme surface-secondary p-6 space-y-6">
                    <div className="flex items-start justify-between gap-4 border-b border-theme pb-4">
                      <div className="space-y-1">
                        <p className="font-mono-tech text-xs text-accent tabular-nums">
                          {selectedInquiry.inquiryNumber} · {formatDate(selectedInquiry.createdAt)}
                        </p>
                        <h3 className="text-xl font-bold">{selectedInquiry.projectTitle}</h3>
                        <p className="text-xs text-theme-muted">{selectedInquiry.serviceCategory}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedInquiryId(null)}
                        className="p-1.5 border border-theme cursor-pointer"
                        aria-label="Close detail"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-theme-muted">Client</p>
                        <p className="font-medium">{selectedInquiry.clientName}</p>
                      </div>
                      <div>
                        <p className="text-theme-muted">Email</p>
                        <p className="font-medium">{selectedInquiry.email}</p>
                      </div>
                      {selectedInquiry.phone && (
                        <div>
                          <p className="text-theme-muted">Phone</p>
                          <p className="font-medium">{selectedInquiry.phone}</p>
                        </div>
                      )}
                      {selectedInquiry.businessName && (
                        <div>
                          <p className="text-theme-muted">Business</p>
                          <p className="font-medium">{selectedInquiry.businessName}</p>
                        </div>
                      )}
                      {selectedInquiry.estimatedBudget && (
                        <div>
                          <p className="text-theme-muted">Estimated Budget</p>
                          <p className="font-medium">{selectedInquiry.estimatedBudget}</p>
                        </div>
                      )}
                      {selectedInquiry.timeframe && (
                        <div>
                          <p className="text-theme-muted">Timeframe</p>
                          <p className="font-medium">{selectedInquiry.timeframe}</p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 text-sm border-t border-theme pt-4">
                      <div>
                        <p className="font-mono-tech text-xs text-theme-muted mb-1">Description</p>
                        <p className="leading-relaxed whitespace-pre-wrap">{selectedInquiry.projectDescription}</p>
                      </div>
                      <div>
                        <p className="font-mono-tech text-xs text-theme-muted mb-1">Required Features</p>
                        <p className="leading-relaxed whitespace-pre-wrap">{selectedInquiry.requirements}</p>
                      </div>
                      {selectedInquiry.additionalInfo && (
                        <div>
                          <p className="font-mono-tech text-xs text-theme-muted mb-1">Additional Info</p>
                          <p className="leading-relaxed whitespace-pre-wrap">{selectedInquiry.additionalInfo}</p>
                        </div>
                      )}
                    </div>

                    {/* Status & Actions */}
                    <div className="border-t border-theme pt-4 space-y-3">
                      <label className="block font-mono-tech text-xs text-theme-muted">
                        Update Inquiry Status
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={selectedInquiry.status}
                          onChange={(e) =>
                            handleUpdateInquiryStatus(selectedInquiry, e.target.value as InquiryStatus)
                          }
                          className="px-3 py-2 text-xs border border-theme surface-main"
                        >
                          {INQUIRY_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handlePromoteToClient(selectedInquiry)}
                          className="px-3 py-2 text-xs border border-theme surface-main hover:border-[var(--border-strong)] cursor-pointer"
                        >
                          Save to Clients
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleArchiveInquiry(selectedInquiry)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-theme surface-main cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          <span>{selectedInquiry.archived ? 'Restore' : 'Archive'}</span>
                        </button>
                        {confirmDeleteId === selectedInquiry.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteInquiry(selectedInquiry.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs bg-red-600 text-white cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(selectedInquiry.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-red-700 dark:text-red-400 border border-theme surface-main cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Internal Notes & Communication Log */}
                    <div className="border-t border-theme pt-4 space-y-3">
                      <p className="font-mono-tech text-xs text-theme-muted">Notes & Communication History</p>
                      <form onSubmit={handleAddNote} className="space-y-2">
                        <div className="flex items-center gap-2">
                          <select
                            value={newNoteType}
                            onChange={(e) => setNewNoteType(e.target.value as 'NOTE' | 'COMMUNICATION')}
                            className="px-2.5 py-2 text-xs border border-theme surface-main"
                          >
                            <option value="NOTE">Internal Note</option>
                            <option value="COMMUNICATION">Client Communication</option>
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          value={newNoteText}
                          onChange={(e) => setNewNoteText(e.target.value)}
                          placeholder="Log an internal note or client call summary…"
                          className="w-full px-3 py-2 text-xs border border-theme surface-main focus:outline-none focus:border-[var(--accent-text)]"
                        />
                        <button type="submit" className="btn-primary px-4 py-2 text-xs cursor-pointer">
                          Add Entry
                        </button>
                      </form>
                      <div className="space-y-2 pt-2">
                        {inquiryNotes.length === 0 ? (
                          <p className="text-xs text-theme-muted">No notes logged yet.</p>
                        ) : (
                          inquiryNotes.map((entry) => (
                            <div key={entry.id} className="border border-theme surface-main p-3 text-xs space-y-1">
                              <div className="flex items-center justify-between font-mono-tech text-[11px] text-theme-muted">
                                <span className="text-accent">{entry.entryType}</span>
                                <span>{formatDate(entry.createdAt)}</span>
                              </div>
                              <p className="whitespace-pre-wrap">{entry.note}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CLIENTS */}
          {activeTab === 'clients' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-theme-muted">
                  Private client directory linked to inquiry records.
                </p>
                <button
                  type="button"
                  onClick={() => setEditingClient({ name: '', email: '', phone: '', businessName: '', notes: '' })}
                  className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Client</span>
                </button>
              </div>

              {editingClient && (
                <form onSubmit={handleSaveClient} className="border border-theme surface-secondary p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      required
                      placeholder="Full name"
                      value={editingClient.name || ''}
                      onChange={(e) => setEditingClient({ ...editingClient, name: e.target.value })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Email address"
                      value={editingClient.email || ''}
                      onChange={(e) => setEditingClient({ ...editingClient, email: e.target.value })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    />
                    <input
                      placeholder="Phone (optional)"
                      value={editingClient.phone || ''}
                      onChange={(e) => setEditingClient({ ...editingClient, phone: e.target.value })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    />
                    <input
                      placeholder="Business name (optional)"
                      value={editingClient.businessName || ''}
                      onChange={(e) => setEditingClient({ ...editingClient, businessName: e.target.value })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Internal notes"
                    value={editingClient.notes || ''}
                    onChange={(e) => setEditingClient({ ...editingClient, notes: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm border border-theme surface-main"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="btn-primary px-4 py-2 text-xs cursor-pointer">Save Client</button>
                    <button type="button" onClick={() => setEditingClient(null)} className="px-4 py-2 text-xs border border-theme cursor-pointer">Cancel</button>
                  </div>
                </form>
              )}

              <div className="border border-theme overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-theme surface-secondary text-left font-mono-tech text-xs text-theme-muted">
                    <tr>
                      <th className="py-3 px-4">Name</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Business</th>
                      <th className="py-3 px-4">Inquiries</th>
                      <th className="py-3 px-4"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {clients.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-sm text-theme-muted">No clients added yet.</td>
                      </tr>
                    ) : (
                      clients.map((c) => {
                        const count = inquiries.filter((i) => i.email.toLowerCase() === c.email.toLowerCase()).length;
                        return (
                          <tr key={c.id}>
                            <td className="py-3 px-4 font-medium">{c.name}</td>
                            <td className="py-3 px-4 text-xs text-theme-muted">{c.email}</td>
                            <td className="py-3 px-4 text-xs text-theme-muted">{c.businessName || '—'}</td>
                            <td className="py-3 px-4 font-mono-tech text-xs tabular-nums">{count}</td>
                            <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                              <button type="button" onClick={() => setEditingClient(c)} className="text-xs text-accent cursor-pointer">Edit</button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteDoc(doc(db, 'clients', c.id));
                                  await logAudit('DELETE_CLIENT', c.email);
                                  showToast('Client deleted.');
                                }}
                                className="text-xs text-red-700 dark:text-red-400 cursor-pointer"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PROJECTS */}
          {activeTab === 'projects' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-theme-muted">Manage portfolio concepts, prototypes, and published entries.</p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject({
                      title: '',
                      description: '',
                      category: 'Web Application',
                      status: 'CONCEPT',
                      visualType: 'custom',
                      featured: true,
                      published: true,
                    });
                    setProjectTechInput('TypeScript, React, Tailwind CSS');
                  }}
                  className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Project</span>
                </button>
              </div>

              {editingProject && (
                <form onSubmit={handleSaveProject} className="border border-theme surface-secondary p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      required
                      placeholder="Project title"
                      value={editingProject.title || ''}
                      onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    />
                    <input
                      required
                      placeholder="Category"
                      value={editingProject.category || ''}
                      onChange={(e) => setEditingProject({ ...editingProject, category: e.target.value })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    />
                    <select
                      value={editingProject.status || 'CONCEPT'}
                      onChange={(e) => setEditingProject({ ...editingProject, status: e.target.value as ProjectStatus })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    >
                      {PROJECT_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <select
                      value={editingProject.visualType || 'custom'}
                      onChange={(e) => setEditingProject({ ...editingProject, visualType: e.target.value as ProjectVisualType })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    >
                      <option value="ethikko">ETHIKKO Transit Schematic</option>
                      <option value="csl">Scoreboard Schematic</option>
                      <option value="emberon">Thermal Core Schematic</option>
                      <option value="custom">Isometric Concept Schematic</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={3}
                    placeholder="Description"
                    value={editingProject.description || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm border border-theme surface-main"
                  />
                  <input
                    placeholder="Technologies (comma-separated)"
                    value={projectTechInput}
                    onChange={(e) => setProjectTechInput(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-theme surface-main"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      placeholder="External project URL (optional, https://...)"
                      value={editingProject.projectUrl || ''}
                      onChange={(e) => setEditingProject({ ...editingProject, projectUrl: e.target.value })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    />
                    <input
                      placeholder="Cover image URL (optional, https://...)"
                      value={editingProject.coverImageUrl || ''}
                      onChange={(e) => setEditingProject({ ...editingProject, coverImageUrl: e.target.value })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProject.published)}
                      onChange={(e) => setEditingProject({ ...editingProject, published: e.target.checked })}
                    />
                    <span>Published on public website</span>
                  </label>
                  <div className="flex gap-2">
                    <button type="submit" className="btn-primary px-4 py-2 text-xs cursor-pointer">Save Project</button>
                    <button type="button" onClick={() => setEditingProject(null)} className="px-4 py-2 text-xs border border-theme cursor-pointer">Cancel</button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {projects.map((p) => (
                  <div key={p.id} className="border border-theme surface-main p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono-tech text-[11px] text-theme-muted">
                          {p.category} · <span className="text-accent">{p.status}</span> · {p.published ? 'Published' : 'Hidden'}
                        </p>
                        <h3 className="text-lg font-bold">{p.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await updateDoc(doc(db, 'projects', p.id), {
                            published: !p.published,
                            updatedAt: serverTimestamp(),
                          });
                          await logAudit(p.published ? 'UNPUBLISH_PROJECT' : 'PUBLISH_PROJECT', p.title);
                        }}
                        className="px-3 py-1 text-xs border border-theme cursor-pointer"
                      >
                        {p.published ? 'Unpublish' : 'Publish'}
                      </button>
                    </div>
                    <p className="text-xs text-theme-muted">{p.description}</p>
                    <div className="flex items-center gap-3 pt-2 border-t border-theme text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProject(p);
                          setProjectTechInput(p.technologies.join(', '));
                        }}
                        className="text-accent font-medium cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteDoc(doc(db, 'projects', p.id));
                          await logAudit('DELETE_PROJECT', p.title);
                          showToast('Project deleted.');
                        }}
                        className="text-red-700 dark:text-red-400 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SERVICES */}
          {activeTab === 'services' && (
            <div className="space-y-6">
              {editingService && (
                <form onSubmit={handleSaveService} className="border border-theme surface-secondary p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      required
                      value={editingService.title}
                      onChange={(e) => setEditingService({ ...editingService, title: e.target.value })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    />
                    <input
                      type="number"
                      value={editingService.displayOrder}
                      onChange={(e) => setEditingService({ ...editingService, displayOrder: Number(e.target.value) })}
                      className="px-3 py-2.5 text-sm border border-theme surface-main"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={editingService.description}
                    onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm border border-theme surface-main"
                  />
                  <textarea
                    rows={6}
                    value={serviceFeaturesInput}
                    onChange={(e) => setServiceFeaturesInput(e.target.value)}
                    placeholder="One feature per line"
                    className="w-full px-3 py-2.5 text-xs font-mono-tech border border-theme surface-main"
                  />
                  <label className="inline-flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={editingService.published}
                      onChange={(e) => setEditingService({ ...editingService, published: e.target.checked })}
                    />
                    <span>Published</span>
                  </label>
                  <div className="flex gap-2">
                    <button type="submit" className="btn-primary px-4 py-2 text-xs cursor-pointer">Save Service</button>
                    <button type="button" onClick={() => setEditingService(null)} className="px-4 py-2 text-xs border border-theme cursor-pointer">Cancel</button>
                  </div>
                </form>
              )}

              <div className="space-y-4">
                {services.map((svc) => (
                  <div key={svc.id} className="border border-theme surface-main p-5 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono-tech text-[11px] text-theme-muted">
                        Order {svc.displayOrder} · {svc.published ? 'Published' : 'Hidden'} · {svc.features.length} features
                      </p>
                      <h3 className="text-lg font-bold">{svc.title}</h3>
                      <p className="text-sm text-theme-muted">{svc.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingService(svc);
                        setServiceFeaturesInput(svc.features.join('\n'));
                      }}
                      className="px-3.5 py-2 text-xs border border-theme cursor-pointer shrink-0"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-theme-muted">
                  Real-time inquiries and administrative updates.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {browserNotifStatus !== 'granted' && browserNotifStatus !== 'unsupported' && (
                    <button
                      type="button"
                      onClick={handleRequestBrowserNotif}
                      className="px-4 py-2 text-xs border border-theme surface-secondary cursor-pointer"
                    >
                      Enable Browser Notifications
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark All Read</span>
                  </button>
                </div>
              </div>

              <div className="border border-theme divide-y divide-[var(--border-subtle)]">
                {notifications.length === 0 ? (
                  <p className="p-8 text-sm text-theme-muted text-center">No notifications logged yet.</p>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="p-4 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className={`text-sm font-semibold ${n.isRead ? 'text-theme-muted' : ''}`}>{n.title}</p>
                        <p className="text-xs text-theme-muted">{n.message}</p>
                        <p className="font-mono-tech text-[11px] text-theme-muted">{formatDate(n.createdAt)}</p>
                      </div>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => updateDoc(doc(db, 'notifications', n.id), { isRead: true })}
                          className="text-xs text-accent font-medium cursor-pointer shrink-0"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* WEBSITE CONTENT */}
          {activeTab === 'content' && (
            <form onSubmit={handleSaveSiteContent} className="border border-theme surface-secondary p-6 sm:p-8 space-y-5 max-w-3xl">
              <h2 className="text-xl font-bold">Public Website Copy</h2>
              <div className="space-y-2">
                <label className="block text-xs font-mono-tech text-theme-muted">Hero Headline</label>
                <input
                  value={siteForm.heroHeadline}
                  onChange={(e) => setSiteForm({ ...siteForm, heroHeadline: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm border border-theme surface-main"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-mono-tech text-theme-muted">Hero Description</label>
                <textarea
                  rows={3}
                  value={siteForm.heroDescription}
                  onChange={(e) => setSiteForm({ ...siteForm, heroDescription: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm border border-theme surface-main"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-mono-tech text-theme-muted">About Title</label>
                <input
                  value={siteForm.aboutTitle}
                  onChange={(e) => setSiteForm({ ...siteForm, aboutTitle: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm border border-theme surface-main"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-mono-tech text-theme-muted">About Description</label>
                <textarea
                  rows={4}
                  value={siteForm.aboutDescription}
                  onChange={(e) => setSiteForm({ ...siteForm, aboutDescription: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm border border-theme surface-main"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  placeholder="Contact Email"
                  value={siteForm.contactEmail || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, contactEmail: e.target.value })}
                  className="px-3 py-2.5 text-sm border border-theme surface-main"
                />
                <input
                  placeholder="GitHub URL"
                  value={siteForm.githubUrl || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, githubUrl: e.target.value })}
                  className="px-3 py-2.5 text-sm border border-theme surface-main"
                />
                <input
                  placeholder="LinkedIn URL"
                  value={siteForm.linkedinUrl || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, linkedinUrl: e.target.value })}
                  className="px-3 py-2.5 text-sm border border-theme surface-main"
                />
              </div>
              <button type="submit" className="btn-primary px-6 py-2.5 text-sm cursor-pointer">
                Save Website Content
              </button>
            </form>
          )}

          {/* LAYERED SVG STUDIO */}
          {activeTab === 'studio' && <LayerSvgStudio theme={theme} />}

          {/* SETTINGS & AUDIT LOGS */}
          {activeTab === 'settings' && (
            <div className="space-y-8">
              <div className="border border-theme surface-secondary p-6 space-y-4">
                <h2 className="text-lg font-bold">Security Controls</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="border border-theme surface-main p-4 space-y-1">
                    <p className="font-mono-tech text-accent">Authentication</p>
                    <p>Single verified Google email account enforced in Firestore rules and Express middleware.</p>
                  </div>
                  <div className="border border-theme surface-main p-4 space-y-1">
                    <p className="font-mono-tech text-accent">2-Step Verification</p>
                    <p>Independent RFC-6238 TOTP authenticator challenge with 30-minute signed assurance token.</p>
                  </div>
                  <div className="border border-theme surface-main p-4 space-y-1">
                    <p className="font-mono-tech text-accent">Inactivity Lock</p>
                    <p>Console locks automatically after 15 minutes idle.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMfaToken(null);
                    setTotpCode('');
                  }}
                  className="px-4 py-2 text-xs border border-theme surface-main cursor-pointer"
                >
                  Lock Session Now
                </button>
              </div>

              <div className="border border-theme">
                <div className="px-5 py-4 border-b border-theme surface-secondary">
                  <h2 className="text-sm font-bold">Append-Only Audit Logs</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="border-b border-theme text-left font-mono-tech text-theme-muted">
                      <tr>
                        <th className="py-3 px-4">Timestamp</th>
                        <th className="py-3 px-4">Action</th>
                        <th className="py-3 px-4">Target</th>
                        <th className="py-3 px-4">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {auditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-6 text-center text-theme-muted">No audit events recorded yet.</td>
                        </tr>
                      ) : (
                        auditLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="py-2.5 px-4 font-mono-tech whitespace-nowrap">{formatDate(log.createdAt)}</td>
                            <td className="py-2.5 px-4 font-mono-tech text-accent">{log.action}</td>
                            <td className="py-2.5 px-4">{log.target}</td>
                            <td className="py-2.5 px-4 text-theme-muted">{log.details || '—'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
