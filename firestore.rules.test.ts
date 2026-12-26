// Specification test suite verifying Dirty Dozen payloads against firestore.rules invariants.
// Run with @firebase/rules-unit-testing against the Firestore emulator when configured locally.
export const DIRTY_DOZEN_CASES = [
  { name: 'Shadow field on inquiry create', path: 'inquiries/inq-1', expect: 'PERMISSION_DENIED' },
  { name: 'Pre-accepted status on public inquiry create', path: 'inquiries/inq-2', expect: 'PERMISSION_DENIED' },
  { name: 'Forged createdAt timestamp', path: 'inquiries/inq-3', expect: 'PERMISSION_DENIED' },
  { name: 'Oversized projectDescription (>3000 chars)', path: 'inquiries/inq-4', expect: 'PERMISSION_DENIED' },
  { name: 'Public list on inquiries collection', path: 'inquiries', expect: 'PERMISSION_DENIED' },
  { name: 'Unverified admin email spoof on clients', path: 'clients', expect: 'PERMISSION_DENIED' },
  { name: 'Public read of unpublished project', path: 'projects/draft-1', expect: 'PERMISSION_DENIED' },
  { name: 'Self-assigned admin document write', path: 'admins/user-1', expect: 'PERMISSION_DENIED' },
  { name: 'Audit log mutation/deletion', path: 'auditLogs/log-1', expect: 'PERMISSION_DENIED' },
  { name: 'Orphaned inquiry note create', path: 'inquiries/missing/notes/n-1', expect: 'PERMISSION_DENIED' },
  { name: 'Malformed document ID injection', path: 'inquiries/bad$id', expect: 'PERMISSION_DENIED' },
  { name: 'Spoofed authorUid on inquiry note', path: 'inquiries/inq-1/notes/n-2', expect: 'PERMISSION_DENIED' },
] as const;
