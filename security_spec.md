# Samranda Market — Security Specification (Phase 0)

## 1. Core Data Invariants
1. **Identity & Privilege Isolation**: No user can self-assign `role: 'owner'` or `status: 'suspended'` or modify their own `role`/`status`. Admin privileges require either `/admins/{uid}` existence or verified owner email (`request.auth.token.email == 'jmalwalfqy@gmail.com' && request.auth.token.email_verified == true`).
2. **PII Privacy**: `/users/{uid}` (email, phone) is readable only by its owner (`uid == request.auth.uid`) or a verified platform owner (`isAdmin()`). Public storefronts (`/stores/{storeId}`) expose only merchant-configured public contact info.
3. **Merchant Isolation**: Merchants can create/update/delete ONLY stores, products, and product images whose `ownerId == request.auth.uid`. Merchants can read/update ONLY orders where `merchantId == request.auth.uid`.
4. **Subscription Integrity**: Creating a store initializes a 2-month free trial (`trial_2m`, max 62 days from `request.time`, `monthlyPriceYer == 15000`). Merchants CANNOT update `/subscriptions/{id}` or set `subscriptionStatus` on `/stores/{id}` to extend access. Only `isAdmin()` can approve/extend subscriptions.
5. **Payment Proof Integrity**: Merchants can create `/payments/{id}` ONLY with `status == 'pending'`, `amountYer == 15000`, and `merchantId == request.auth.uid`. Merchants CANNOT approve or modify payment review fields. Only `isAdmin()` can approve/reject payments.
6. **Audit Trail Immutability**: `/auditLogs/{logId}` entries can only be created and read by `isAdmin()` and can never be updated or deleted.
7. **Server-Side Ownership Enforcement on Lists**: Every `allow list` on private collections (`/users`, `/orders`, `/subscriptions`, `/payments`, `/notifications`, `/auditLogs`) enforces `resource.data.<ownerField> == request.auth.uid || isAdmin()`.
8. **Size & Type Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars). All strings, image payloads, and arrays have strict max bounds.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Assigned Owner**: `POST /users/u1` with `{ role: "owner", status: "active" }`
2. **Role Escalation Update**: `PATCH /users/u1` changing `role` from `"buyer"` to `"owner"`
3. **Cross-User PII Read**: `GET /users/victimUid` as `attackerUid`
4. **Ghost Field Shadow Update**: `PATCH /stores/s1` adding `{ isVerified: true }`
5. **Self-Extended Subscription**: `PATCH /subscriptions/sub1` as merchant changing `status: "active"` or extending `endAt`
6. **10-Year Free Trial Forge**: `POST /subscriptions/sub1` with `endAt: request.time + 3650d`
7. **Self-Approved Payment**: `POST /payments/p1` with `status: "approved"` or `PATCH /payments/p1` as merchant
8. **Cross-Merchant Product Hijack**: `PATCH /products/otherProd` as `attackerMerchant`
9. **Spoofed Unverified Owner Email**: `GET /auditLogs` with `email: "jmalwalfqy@gmail.com"` and `email_verified: false`
10. **Order Owner Spoofing**: `POST /orders/o1` with `buyerId: "someoneElse"`
11. **Audit Log Tampering**: `DELETE /auditLogs/log1` or `PATCH /auditLogs/log1`
12. **Poisoned Oversized Document ID**: `PUT /products/<1500 char string>`
