# SURA Security Specification (Phase 0)

## Data Invariants
1. Every `/cases/{caseId}` document must have `reporterUid == request.auth.uid` on create and remain immutable thereafter.
2. Personal contact details (`contactName`, `contactPhone`, `contactEmail`) are isolated in `/cases/{caseId}/private/contact` and `/users/{uid}/private/info` — strictly readable only by the record owner or a verified admin.
3. No user may self-assign admin privileges; `/admins/{uid}` is read-only from clients, and `UserProfile` contains no `isAdmin` or privileged flag.
4. Resolved cases (`status == 'resolved'`) are locked against client updates except by verified admins.
5. Evidence metadata records never store raw base64 blobs; files are represented by size-bounded metadata and SHA-256 digests.
6. Every document ID path variable is guarded by `isValidId()` on single-document operations.
7. Every `allow list` query enforces explicit `resource.data` ownership/role constraints.

## Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Case Create**: `reporterUid: "other-user-uid"` (mismatch with `request.auth.uid`).
2. **Shadow Field Injection on Case Create**: valid case plus `isApprovedByMinistry: true`.
3. **Invalid Case Reference Format**: `caseRef: "FAKE-123"`.
4. **Oversized Description Attack**: `description` with 5,000 characters (`> 4000`).
5. **ID Poisoning on Case Create**: document ID length 200 or containing `$` / spaces.
6. **Privilege Escalation on User Profile**: updating `/users/{uid}` with `isAdmin: true`.
7. **Unverified Email Admin Spoof**: `email == "researchernohaali7@gmail.com"` with `email_verified: false`.
8. **Cross-User PII Read**: authenticated user B attempting `get` on `/cases/{userACase}/private/contact`.
9. **Terminal State Tampering**: non-admin attempting to reopen a case where `existing().status == "resolved"`.
10. **Value Poisoning on Update**: provider setting `providerResponseText` to a boolean or 10KB string.
11. **Unscoped List Query**: non-admin querying `/cases` without `where('reporterUid', '==', auth.uid)`.
12. **Audit Event Spoofing / Mutation**: attempting to `update` or `delete` an immutable `/cases/{caseId}/events/{eventId}` entry.
