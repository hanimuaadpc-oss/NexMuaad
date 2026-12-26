# NEXMUAAD Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Inquiry Isolation & Intake**: Any visitor may create an `/inquiries/{inquiryId}` document ONLY if `status == "NEW"`, `archived == false`, `createdAt == request.time`, `updatedAt == request.time`, and all fields match strict key, type, regex, and length limits. No public visitor or non-admin authenticated user may read, list, update, or delete any inquiry.
2. **Verified Admin Only**: Administrative access strictly requires `request.auth != null && request.auth.token.email_verified == true && (request.auth.token.email == 'highgearcomputers@gmail.com' || exists(/databases/$(database)/documents/admins/$(request.auth.uid)))`.
3. **Public Catalog Visibility**: `/services` and `/projects` documents are readable by public visitors ONLY when `resource.data.published == true`. Unpublished drafts are strictly admin-only.
4. **Master Gate on Subcollections**: `/inquiries/{inquiryId}/notes/{noteId}` validates parent inquiry existence via `exists(/databases/$(database)/documents/inquiries/$(inquiryId))` and strictly requires `isAdmin()` and `authorUid == request.auth.uid`.
5. **Immutable Audit Trail**: `/auditLogs/{logId}` is append-only; `update` and `delete` are unconditionally denied.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time` on write, and `createdAt` is immutable on update.
7. **PII Isolation**: `/inquiries`, `/clients`, `/notifications`, and `/auditLogs` contain private business/PII records and never allow public or blanket `isSignedIn()` reads.
8. **ID Poisoning Prevention**: All single-document operations enforce `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `size <= 128`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field on Inquiry Create**: `{ ...validInquiry, isAdmin: true }` — blocked by `keys().hasOnly(...)`.
2. **Pre-Accepted Inquiry Status**: `{ ...validInquiry, status: "ACCEPTED" }` — blocked by `incoming().status == "NEW"`.
3. **Forged Inquiry Timestamp**: `{ ...validInquiry, createdAt: "2020-01-01T00:00:00Z" }` — blocked by `incoming().createdAt == request.time`.
4. **Oversized Inquiry Description**: `{ ...validInquiry, projectDescription: "x".repeat(5000) }` — blocked by `size() <= 3000`.
5. **Public Inquiry Read/List**: Unauthenticated or non-admin `getDocs(collection(db, "inquiries"))` — blocked by `isAdmin()`.
6. **Email Spoof (Unverified Admin Email)**: Token `{ email: "highgearcomputers@gmail.com", email_verified: false }` reading `/clients` — blocked by `email_verified == true`.
7. **Unpublished Project Read**: Public `getDoc(doc(db, "projects", "draft-1"))` where `published: false` — blocked by `resource.data.published == true`.
8. **Self-Assigned Admin Record**: Authenticated user writing `/admins/{uid}` — blocked by `allow write: if false;`.
9. **Audit Log Tampering**: Admin calling `updateDoc` or `deleteDoc` on `/auditLogs/{logId}` — blocked by `allow update, delete: if false;`.
10. **Orphaned Inquiry Note**: Writing `/inquiries/nonexistent/notes/n1` — blocked by parent `exists(...)`.
11. **Malformed Document ID**: Creating `/inquiries/bad$id;drop` — blocked by `isValidId(inquiryId)`.
12. **Client-Side Role/Author Spoof on Note**: Writing note with `authorUid: "someone-else"` — blocked by `incoming().authorUid == request.auth.uid`.
