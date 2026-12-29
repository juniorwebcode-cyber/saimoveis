# Security Specification — SARMENTO IMÓVEIS CRM

## 1. Data Invariants

1. **Tenant Isolation**: Every document in `users`, `settings`, `pipeline_stages`, `leads`, `tasks`, and `lead_history` belongs strictly to one authenticated broker (`request.auth.uid`). No cross-user reads or writes are permitted.
2. **Email Verification Gate**: All standard write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: `id`, `userId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Relational Integrity**: When creating a `lead_history` entry or a `task` linked to a non-empty `leadId`, the referenced document in `/leads/{leadId}` must exist and belong to `request.auth.uid`.
5. **Strict Schema Enforcement**: Shadow fields are rejected via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update. All strings enforce `.size()` upper bounds matching `firebase-blueprint.json`.
6. **ID Poisoning Prevention**: All document IDs are validated with `^[a-zA-Z0-9_\-]+$` and max length 128 on `get`, `create`, `update`, and `delete`.
7. **PII Isolation**: User email, phone, and lead contact data are never exposed via blanket `isSignedIn()` reads. Every `get` and `list` rule evaluates ownership directly against `resource.data.userId` (or path `userId`).
8. **Query Enforcement**: `allow list` never delegates filtering to the client; it evaluates `resource.data.userId == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)

1. **Cross-Tenant Lead Read**: User B executes `get(/leads/lead_of_user_a)`.
2. **Cross-Tenant List Scraping**: User B executes `list(/leads)` without matching `where('userId', '==', uidB)`.
3. **Identity Spoofing on Create**: User A creates `/leads/x` with `userId: "user_b"`.
4. **Unverified Email Write**: User A with `email_verified: false` attempts to create a lead.
5. **Shadow Field Injection**: User A creates `/leads/x` with extra field `isAdmin: true`.
6. **ID Poisoning**: User A creates `/leads/bad$id%with spaces!`.
7. **Immortal Timestamp Tampering**: User A creates `/leads/x` with client-forged `createdAt: "2020-01-01"`.
8. **Ownership Hijack on Update**: User A updates `/leads/x` changing `userId` to `"user_b"`.
9. **Value Poisoning on Update**: User A updates `/leads/x` setting `notes` to a 5,000-character string (exceeds 3,000).
10. **Invalid Enum Injection**: User A creates `/leads/x` with `temperature: "SuperHot"`.
11. **Orphaned History Write**: User A creates `/lead_history/h1` pointing to a non-existent or User B's `leadId`.
12. **Blanket User Profile Read**: User B attempts `get(/users/user_a)` to read User A's email and phone.
