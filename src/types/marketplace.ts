import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'buyer' | 'merchant' | 'owner';
export type AccountStatus = 'active' | 'suspended';
export type SubscriptionStatus = 'trial' | 'active' | 'expired';
export type SubscriptionPlan = 'trial_2m' | 'monthly_15000';
export type ProductAvailability = 'in_stock' | 'out_of_stock';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';
export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'rejected'
  | 'cancelled';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: AccountStatus;
  preferredLanguage?: 'ar' | 'en';
  preferredTheme?: 'light' | 'dark';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface StoreRecord {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: string;
  logoUrl?: string;
  city?: string;
  publicContactPhone?: string;
  publicContactWhatsapp?: string;
  deliveryInfo?: string;
  isPublished: boolean;
  subscriptionStatus: SubscriptionStatus;
  subscriptionStartAt: Timestamp;
  subscriptionEndAt: Timestamp;
  productCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ProductRecord {
  id: string;
  storeId: string;
  ownerId: string;
  storeName: string;
  name: string;
  description: string;
  price: number;
  currency: 'YER';
  category: string;
  availability: ProductAvailability;
  isPublished: boolean;
  primaryImageUrl: string;
  imageCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ProductImageRecord {
  id: string;
  productId: string;
  storeId: string;
  ownerId: string;
  imageData: string;
  isPrimary: boolean;
  sortOrder: number;
  createdAt: Timestamp;
}

export interface CartItemRecord {
  id: string;
  userId: string;
  productId: string;
  storeId: string;
  storeName: string;
  productName: string;
  price: number;
  imageUrl?: string;
  quantity: number;
  updatedAt: Timestamp;
}

export interface FavoriteItemRecord {
  id: string;
  userId: string;
  productId: string;
  storeId: string;
  productName: string;
  price: number;
  imageUrl?: string;
  createdAt: Timestamp;
}

export interface OrderLineItem {
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  imageUrl?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  buyerAddress?: string;
  contactMethod?: string;
  storeId: string;
  merchantId: string;
  storeName: string;
  items: OrderLineItem[];
  totalAmount: number;
  currency: 'YER';
  status: OrderStatus;
  notes?: string;
  rejectionReason?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SubscriptionRecord {
  id: string;
  storeId: string;
  merchantId: string;
  storeName: string;
  planType: SubscriptionPlan;
  monthlyPriceYer: number;
  status: SubscriptionStatus;
  startAt: Timestamp;
  endAt: Timestamp;
  renewalCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PaymentRecord {
  id: string;
  subscriptionId: string;
  storeId: string;
  storeName: string;
  merchantId: string;
  merchantName: string;
  methodId: string;
  methodName: string;
  amountYer: number;
  referenceNumber: string;
  proofImageData?: string;
  notes?: string;
  status: PaymentStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PaymentMethodRecord {
  id: string;
  name: string;
  beneficiaryName: string;
  accountNumber: string;
  instructions?: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface NotificationRecord {
  id: string;
  recipientId: string;
  recipientRole: UserRole;
  type: string;
  title: string;
  body: string;
  targetView?: string;
  relatedId?: string;
  isRead: boolean;
  createdAt: Timestamp;
}

export interface PlatformSettingsRecord {
  platformNameAr: string;
  platformNameEn: string;
  sloganAr: string;
  monthlyFeeYer: number;
  trialDays: number;
  supportPhone?: string;
  supportEmail?: string;
  updatedAt: Timestamp;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  previousValue?: string;
  newValue?: string;
  reason?: string;
  createdAt: Timestamp;
}

export interface CategoryMeta {
  id: string;
  nameAr: string;
  nameEn: string;
  tintClass: string;
}

/**
 * Official marketplace category taxonomy (NOT demo stores or demo products).
 * Styled with soft tint backgrounds echoing the reference app's category icons row.
 */
export const MARKET_CATEGORIES: CategoryMeta[] = [
  { id: 'groceries', nameAr: 'البقالات', nameEn: 'Groceries', tintClass: 'bg-[#FFF3E0] dark:bg-[#332210] text-[#EA580C]' },
  { id: 'clothing', nameAr: 'الملابس', nameEn: 'Clothing', tintClass: 'bg-[#EEF2FF] dark:bg-[#1B2242] text-[#4F46E5]' },
  { id: 'shoes', nameAr: 'الأحذية', nameEn: 'Footwear', tintClass: 'bg-[#EFF6FF] dark:bg-[#162742] text-[#2563EB]' },
  { id: 'electronics', nameAr: 'الجوالات والإلكترونيات', nameEn: 'Phones & Tech', tintClass: 'bg-[#F5F3FF] dark:bg-[#261942] text-[#6422C8]' },
  { id: 'furniture', nameAr: 'الأثاث', nameEn: 'Furniture', tintClass: 'bg-[#ECFDF5] dark:bg-[#112D21] text-[#059669]' },
  { id: 'restaurants', nameAr: 'المطاعم والكافيهات', nameEn: 'Food & Cafes', tintClass: 'bg-[#FEFCE8] dark:bg-[#332A0D] text-[#CA8A04]' },
  { id: 'pharmacies', nameAr: 'الصيدليات', nameEn: 'Pharmacies', tintClass: 'bg-[#FEF2F2] dark:bg-[#35171A] text-[#DC2626]' },
  { id: 'perfumes', nameAr: 'العطور والتجميل', nameEn: 'Beauty & Oud', tintClass: 'bg-[#FDF2F8] dark:bg-[#33182A] text-[#DB2777]' },
  { id: 'other', nameAr: 'أخرى', nameEn: 'Other', tintClass: 'bg-[#F3F1F8] dark:bg-[#231B36] text-[#6422C8]' },
];

export type AppView =
  | { name: 'home' }
  | { name: 'stores' }
  | { name: 'products'; category?: string; query?: string }
  | { name: 'store'; storeId: string }
  | { name: 'product'; productId: string }
  | { name: 'cart' }
  | { name: 'checkout' }
  | { name: 'favorites' }
  | { name: 'orders' }
  | { name: 'auth'; mode: 'login' | 'register' | 'reset' }
  | { name: 'settings' }
  | { name: 'notifications' }
  | { name: 'merchant'; tab?: MerchantTab }
  | { name: 'owner'; tab?: OwnerTab };

export type MerchantTab =
  | 'overview'
  | 'store'
  | 'products'
  | 'add-product'
  | 'orders'
  | 'subscription'
  | 'payments'
  | 'notifications'
  | 'store-settings'
  | 'account-settings';

export type OwnerTab =
  | 'overview'
  | 'merchants'
  | 'stores'
  | 'products'
  | 'subscriptions'
  | 'payments'
  | 'notifications'
  | 'analytics'
  | 'payment-settings'
  | 'platform-settings'
  | 'audit-logs';
