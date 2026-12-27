# Security Specification — Bebeğimin İhtiyaç Listesi

## 1. Data Invariants & Relationship Mapping
- **Master Source of Truth**: Every document lives under `/users/{userId}` where `userId == request.auth.uid` and `request.auth.token.email_verified == true`.
- **Profile Isolation**: `/users/{userId}` can only be read or written by the authenticated, email-verified user whose UID matches `{userId}` and whose `ownerId == userId`.
- **Relational Integrity (Lists)**: `/users/{userId}/lists/{listId}` requires the parent `/users/{userId}` document to exist (or be created atomically in the same batch via `existsAfter`).
- **Relational Integrity (Items)**: `/users/{userId}/items/{itemId}` cannot exist without a valid parent checklist section `/users/{userId}/lists/{listId}` (verified via `existsAfter` so atomic batch seeding and single-item creation both enforce referential integrity).
- **Relational Integrity (Notes)**: `/users/{userId}/notes/{noteId}` belongs strictly to `{userId}` and requires parent `/users/{userId}` via `existsAfter`.
- **Temporal & Field Immutability**: `ownerId` and `createdAt` are immutable after creation; `createdAt == request.time` on create, `updatedAt == request.time` on both create and update.
- **Strict Payload Bounds**: All strings have explicit `.size()` bounds matching `firebase-blueprint.json`; all document IDs match `^[a-zA-Z0-9_\-]+$` with `<= 128` chars; no shadow/ghost fields permitted.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Profile Create**: User A writes `/users/userB` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
2. **Owner Field Mismatch**: User A writes `/users/userA/notes/note1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` creates `/users/userA` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: User A creates `/users/userA` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Orphaned Item Creation**: User A creates `/users/userA/items/item1` with non-existent `listId: "missing-list"` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: User A creates `/users/userA/lists/invalid$id!@#` or 200-char ID -> `PERMISSION_DENIED`.
7. **Timestamp Forgery on Create**: User A creates a note with client-forged `createdAt` != `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Field Mutation**: User A updates `/users/userA/items/item1` changing `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
9. **Value Poisoning on Allowed Key**: User A updates `/users/userA/items/item1` setting `price: -50` or `price: "free"` or `qty: 5000` -> `PERMISSION_DENIED`.
10. **String Oversize DoW Attack**: User A updates `/users/userA/notes/note1` with a 10,000-character `content` string -> `PERMISSION_DENIED`.
11. **Invalid Enum / Date Format**: User A updates `/users/userA` with `gender: "alien"` or `lmpDate: "not-a-date"` -> `PERMISSION_DENIED`.
12. **Cross-User Query Scraping**: User B attempts `list` on `/users/userA/items` or `get` on `/users/userA/notes/note1` -> `PERMISSION_DENIED`.
