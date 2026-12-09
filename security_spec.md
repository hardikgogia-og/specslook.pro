# Specslook Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: Any collection not explicitly matched is denied for both reads and writes.
2. **PII Isolation**: Customer PII (`customers`, `orders`, `eye_tests`) can ONLY be read (`get` and `list`) by a verified Administrator (`request.auth != null && request.auth.token.email_verified == true` matching an authorized admin email or `/admins/{uid}`). Unauthenticated or non-admin users can NEVER list or read PII.
3. **Immutable Audit Fields**: `createdAt` and `txnid` on `orders`, and `createdAt` on `eye_tests`, are immutable after creation and must equal `request.time` at creation.
4. **Checkout & Storage Bounds**: `orders.items` is strictly bounded (`1..20`), all strings have `.size()` ceilings, document IDs match `^[a-zA-Z0-9_\-]+$` (and `^[0-9]{10,15}$` for customer phones), and `orders` must be created with `payStatus == 'pending'`, `status == 'processing'`, `courier == ''`, `tracking == ''`.
5. **Strict Action-Based Updates**: Non-admin updates on `orders` are restricted strictly to `payStatus` (`pending` -> `paid | failed`) or post-checkout `items` Rx attachment, while `total`, `txnid`, `status`, `courier`, `tracking`, and `createdAt` cannot be forged by non-admins.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `list` on `/orders` (PII scraping attempt).
2. Unauthenticated `get` on `/customers/9812345678` (PII read attempt).
3. Unauthenticated `list` on `/eye_tests` (PII scraping attempt).
4. Order creation with pre-set `payStatus: "paid"` (payment bypass).
5. Order creation with ghost field `isAdminApproved: true` (shadow field injection).
6. Order creation with `createdAt` spoofed to a past timestamp instead of `request.time`.
7. Non-admin order update attempting to change `status` to `"delivered"` or modify `total` to `1`.
8. Non-admin order update attempting to revert `payStatus` from `"paid"` back to `"pending"`.
9. Order creation with `items` array > 20 items or empty `items: []` (Denial of Wallet / empty order).
10. Customer profile creation with invalid phone document ID (`"../admin"` or 200-char string).
11. Unauthenticated admin login attempt with unverified email (`email_verified: false`).
12. Eye test creation with `status: "completed"` instead of `"scheduled"`.
