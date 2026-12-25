# IronPulse Security Specification

## 1. Data Invariants
- User profiles (`/users/{userId}`) are strictly readable and writable only by the owning authenticated user (`request.auth.uid == userId`).
- A gym document (`/gyms/{gymId}`) can only be created or modified by its authenticated `ownerId`, and `ownerId` is immutable after creation.
- Every gym subcollection record (`members`, `attendance`, `payments`, `dietPlans`, `products`, `reviews`) requires its parent gym to exist and validates ID format (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
- Members, attendance logs, and payments isolate PII and financial data strictly to the gym owner or the specific member/customer UID.
- All list queries enforce `resource.data` predicates directly in rules—no blanket `isSignedIn()` reads on private collections.
- All `create` timestamps must match `request.time`, and `update` operations must match `request.time` for `updatedAt` and use strict `affectedKeys().hasOnly(...)` action branches.

## 2. Adversarial Payloads Covered ("Dirty Dozen")
1. Self-escalate role to `admin` on `/users/{uid}` create -> DENIED (enum restricted to `['owner', 'customer']`).
2. Mutate `role` or `uid` on `/users/{uid}` update -> DENIED (`affectedKeys().hasOnly` blocks immutable fields).
3. Spoof another user's `ownerId` when creating a gym -> DENIED (`incoming().ownerId == request.auth.uid`).
4. Inject shadow field (`isVerified: true`) into `/gyms/{gymId}` -> DENIED (`hasOnly` allowlist).
5. Inject 1.5KB junk characters into document ID path variable -> DENIED (`isValidId`).
6. Read another user's private `/users/{otherId}` profile -> DENIED (`request.auth.uid == userId`).
7. Unscoped list query on `/gyms/{gymId}/payments` by unrelated customer -> DENIED (`resource.data.ownerId == uid || resource.data.userId == uid`).
8. Fake client-side `createdAt` timestamp backdating -> DENIED (`incoming().createdAt == request.time`).
9. Non-owner creates a diet plan inside someone else's gym -> DENIED (parent gym `ownerId` check).
10. Modify a refunded/completed payment amount after creation -> DENIED (payments are append-only except status transition by owner).
11. Insert oversized array (>20 amenities) or oversized description (>1500 chars) -> DENIED (`size()` bounds).
12. Unverified email account attempts write mutation -> DENIED (`request.auth.token.email_verified == true`).
