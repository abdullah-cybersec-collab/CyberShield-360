// Security rule test harness specification matching security_spec.md Dirty Dozen cases.
export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated read/write to vaultEntries', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-user read/list by u2 on u1 vaultEntries', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified email user write to profile', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Identity spoofing via mismatched ownerId', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow field injection (isAdmin/plaintextPassword) on create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Immutable ownerId/createdAt modification on update', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Oversized document ID or string field (> maxLength)', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Non-AES-256-GCM encryptionAlgorithm value', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Client-forged createdAt timestamp != request.time', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Invalid category or module enum value', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Orphaned vaultEntries write without existing parent user doc', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Blanket collection list across /users', expected: 'PERMISSION_DENIED' },
];
