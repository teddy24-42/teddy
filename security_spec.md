# Security Specification & Hardening Audit

## 1. Data Invariants
1. Every workspace document (`UserProfile`, `PlannerTask`, `Habit`, `CustomDatabase`, `DatabaseRow`, `WorkspacePage`) is strictly owned by a single verified Firebase Auth user (`ownerId == request.auth.uid && request.auth.token.email_verified == true`).
2. Every path under `/users/{userId}/...` enforces `userId == request.auth.uid` AND `resource.data.ownerId == request.auth.uid` on `list` queries so no cross-user data scraping is possible.
3. A `DatabaseRow` under `/users/{userId}/databases/{databaseId}/rows/{rowId}` cannot exist as an orphan: creation verifies `exists(/databases/$(database)/documents/users/$(userId)/databases/$(databaseId))` and `incoming().databaseId == databaseId`.
4. All document IDs (`userId`, `taskId`, `habitId`, `databaseId`, `rowId`, `pageId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
5. `ownerId`, `createdAt`, and `databaseId` are immutable after document creation.
6. `createdAt` and `updatedAt` are strictly validated against `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads (All Rejected with PERMISSION_DENIED)
1. **Unauthenticated read/write**: `auth = null` reading `/users/u1/tasks/t1` -> Denied.
2. **Unverified email write**: `auth = { uid: 'u1', token: { email_verified: false } }` creating task -> Denied.
3. **Cross-user path traversal**: `u2` writing `/users/u1/tasks/t1` with `ownerId: 'u2'` -> Denied.
4. **Identity spoofing**: `u1` creating `/users/u1/tasks/t1` with `ownerId: 'u2'` -> Denied.
5. **Shadow field injection**: `u1` creating a task with extra `{ isAdmin: true }` -> Denied by `keys().hasOnly(...)`.
6. **Update-gap ghost key**: `u1` updating a task with `{ title: 'Valid', role: 'superadmin' }` -> Denied by `affectedKeys().hasOnly(...)`.
7. **Owner mutation**: `u1` updating `ownerId` to `'u2'` -> Denied by immutable `ownerId` check.
8. **Timestamp forgery**: `u1` creating a task with client-forged `createdAt: Timestamp(2020-01-01)` -> Denied by `createdAt == request.time`.
9. **Oversized ID poisoning**: `u1` creating `/users/u1/tasks/${'a'.repeat(300)}` -> Denied by `isValidId()`.
10. **Unbounded array / string exhaustion**: `u1` creating a habit with 500 `completedDates` or a 10KB title -> Denied by `.size()` checks.
11. **Orphaned database row**: `u1` creating a row in `/users/u1/databases/nonexistent/rows/r1` -> Denied by `exists(...)` parent check.
12. **Cross-user list query**: `u2` listing `/users/u1/tasks` -> Denied by `isOwner(userId) && resource.data.ownerId == request.auth.uid`.
