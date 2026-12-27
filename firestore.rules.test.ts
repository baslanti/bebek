/**
 * Dirty Dozen Security Test Specification for Firestore Rules.
 * Run against Firebase Emulator Suite when testing locally.
 */
export interface SecurityTestCase {
  id: number;
  name: string;
  actorUid: string | null;
  emailVerified: boolean;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Profile Create',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userB',
    payload: { ownerId: 'userB', babyName: 'Ela', gender: 'girl', lmpDate: '', seeded: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Owner Field Mismatch on Note Create',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/notes/note-1',
    payload: { ownerId: 'userB', title: 'Test', content: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Write Blocked',
    actorUid: 'userA',
    emailVerified: false,
    operation: 'create',
    path: '/users/userA',
    payload: { ownerId: 'userA', babyName: '', gender: 'unknown', lmpDate: '', seeded: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow / Ghost Field Injection on Profile',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA',
    payload: { ownerId: 'userA', babyName: '', gender: 'unknown', lmpDate: '', seeded: false, isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Orphaned Item Without Parent Section',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/items/item-1',
    payload: { ownerId: 'userA', listId: 'nonexistent-list', name: 'Biberon', qty: 2, bought: false, price: 0, sortOrder: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Document ID Poisoning With Special Characters',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/lists/bad$id!@#',
    payload: { ownerId: 'userA', title: 'Bad', emoji: '🍼', sortOrder: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client-Forged Timestamp Rejection',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/notes/note-2',
    payload: { ownerId: 'userA', title: 'Forged', content: 'Time', createdAt: '2020-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable Field Mutation on Item Update',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/items/item-1',
    payload: { ownerId: 'userB', listId: 'other-list' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value Poisoning on Price / Quantity',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/items/item-1',
    payload: { price: -100, qty: 99999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Oversize Content String Denial-of-Wallet',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/notes/note-1',
    payload: { title: 'Big', content: 'x'.repeat(10000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Invalid Enum and LMP Date Format',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA',
    payload: { babyName: 'Test', gender: 'invalid', lmpDate: '99/99/9999' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-User Collection List Scraping',
    actorUid: 'userB',
    emailVerified: true,
    operation: 'list',
    path: '/users/userA/items',
    expected: 'PERMISSION_DENIED',
  },
];
