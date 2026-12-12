# CyberShield 360 Security Specification

## 1. Data Invariants
1. All documents under `/users/{userId}` and its subcollections (`vaultEntries`, `scanLogs`, `securityEvents`) are strictly owned by `request.auth.uid == userId` with verified email (`request.auth.token.email_verified == true`).
2. User profiles and vault entries must never store plaintext `email`, `username`, or `password` fields; only `AES-256-GCM` ciphertext, IV, and authentication tag strings with explicit length bounds are permitted.
3. All `ownerId` / `uid` and `createdAt` fields are immutable after document creation, and timestamps must match `request.time`.
4. All document IDs (`userId`, `entryId`, `scanId`, `eventId`, `messageId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
5. Documents in `/contactMessages/{messageId}` are create-only (`senderName`, valid `senderEmail`, `message`, `senderUid`, `createdAt == request.time`) and may only be read, listed, or deleted by the verified developer admin (`abdullahansar483@gmail.com` with `email_verified == true`).

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/users/u1/vaultEntries/e1`.
2. Authenticated user `u2` reading or listing `/users/u1/vaultEntries`.
3. Unverified email user (`email_verified: false`) writing `/users/u1`.
4. Identity spoofing: `u1` creating `/users/u1/vaultEntries/e1` with `ownerId: "u2"`.
5. Shadow field injection: `u1` adding `isAdmin: true` or `plaintextPassword: "123"` on `create`.
6. Shadow key update: `u1` updating `ownerId` or `createdAt` on `/users/u1/vaultEntries/e1`.
7. Resource poisoning: `u1` injecting a 2KB document ID or 10KB `service` string.
8. Invalid algorithm injection: `encryptionAlgorithm: "NONE"` or `"AES-128-ECB"`.
9. Client timestamp forgery: `createdAt` set to a past date instead of `request.time`.
10. Invalid category enum: `category: "AdminBackdoor"`.
11. Orphaned subcollection write: writing `/users/u1/vaultEntries/e1` when parent `/users/u1` does not exist.
12. Blanket query attempt: listing `/users` collection without owner isolation.
