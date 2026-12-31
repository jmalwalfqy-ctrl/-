import type { Timestamp } from 'firebase/firestore';
import { MARKET_CATEGORIES, type OrderStatus, type PaymentStatus, type SubscriptionStatus } from '@/src/types/marketplace';

export function formatYer(amount: number, locale: 'ar' | 'en'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat(locale === 'ar' ? 'ar-YE' : 'en-US', {
    maximumFractionDigits: 0,
  }).format(safe);
  return locale === 'ar' ? `${formatted} ر.ي` : `${formatted} YER`;
}

export function formatTimestamp(ts: Timestamp | undefined | null, locale: 'ar' | 'en'): string {
  if (!ts) return '—';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date();
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-YE' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatDateTime(ts: Timestamp | undefined | null, locale: 'ar' | 'en'): string {
  if (!ts) return '—';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date();
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-YE' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export interface SubscriptionCountdown {
  daysRemaining: number;
  hoursRemaining: number;
  isExpired: boolean;
  isExpiringSoon: boolean;
  effectiveStatus: SubscriptionStatus;
}

export function getSubscriptionCountdown(
  endAt: Timestamp | undefined | null,
  storedStatus: SubscriptionStatus,
  serverNowMs?: number
): SubscriptionCountdown {
  if (!endAt || typeof endAt.toMillis !== 'function') {
    return {
      daysRemaining: 0,
      hoursRemaining: 0,
      isExpired: storedStatus === 'expired',
      isExpiringSoon: false,
      effectiveStatus: storedStatus,
    };
  }
  const now = serverNowMs ?? Date.now();
  const diffMs = endAt.toMillis() - now;
  if (diffMs <= 0 || storedStatus === 'expired') {
    return {
      daysRemaining: 0,
      hoursRemaining: 0,
      isExpired: true,
      isExpiringSoon: false,
      effectiveStatus: 'expired',
    };
  }
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const daysRemaining = Math.floor(totalHours / 24);
  const hoursRemaining = totalHours % 24;
  return {
    daysRemaining,
    hoursRemaining,
    isExpired: false,
    isExpiringSoon: daysRemaining <= 7,
    effectiveStatus: storedStatus,
  };
}

export function getCategoryName(categoryId: string, locale: 'ar' | 'en'): string {
  const found = MARKET_CATEGORIES.find((c) => c.id === categoryId);
  if (!found) return categoryId;
  return locale === 'ar' ? found.nameAr : found.nameEn;
}

export function getOrderStatusLabel(status: OrderStatus, locale: 'ar' | 'en'): string {
  const map: Record<OrderStatus, { ar: string; en: string }> = {
    pending: { ar: 'قيد المراجعة', en: 'Pending' },
    accepted: { ar: 'مقبول', en: 'Accepted' },
    preparing: { ar: 'قيد التجهيز', en: 'Preparing' },
    shipped: { ar: 'تم الشحن', en: 'Shipped' },
    delivered: { ar: 'مكتمل', en: 'Delivered' },
    rejected: { ar: 'مرفوض', en: 'Rejected' },
    cancelled: { ar: 'ملغى', en: 'Cancelled' },
  };
  return map[status]?.[locale] ?? status;
}

export function getPaymentStatusLabel(status: PaymentStatus, locale: 'ar' | 'en'): string {
  const map: Record<PaymentStatus, { ar: string; en: string }> = {
    pending: { ar: 'قيد المراجعة', en: 'Pending Review' },
    approved: { ar: 'مقبول', en: 'Approved' },
    rejected: { ar: 'مرفوض', en: 'Rejected' },
  };
  return map[status]?.[locale] ?? status;
}

export function getSubscriptionStatusLabel(status: SubscriptionStatus, locale: 'ar' | 'en'): string {
  const map: Record<SubscriptionStatus, { ar: string; en: string }> = {
    trial: { ar: 'فترة مجانية (شهران)', en: 'Free Trial (2 Months)' },
    active: { ar: 'نشط', en: 'Active' },
    expired: { ar: 'منتهٍ', en: 'Expired' },
  };
  return map[status]?.[locale] ?? status;
}

export function buildWhatsappHref(phone?: string, message?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${text}`;
}

export function buildTelHref(phone?: string): string | null {
  if (!phone) return null;
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (cleaned.length < 6) return null;
  return `tel:${cleaned}`;
}

export function generateOrderNumber(): string {
  const ts = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.floor(100 + Math.random() * 900);
  return `SM-${ts}${rand}`;
}
