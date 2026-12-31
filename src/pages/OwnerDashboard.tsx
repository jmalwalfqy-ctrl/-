import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Clock,
  CreditCard,
  History,
  Home,
  LogOut,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  Store,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useBrandPreferences } from '@/src/context/BrandPreferencesContext';
import { useAuth } from '@/src/context/AuthContext';
import { ConfirmDialog, StatePanel, useToast } from '@/src/components/common/AppFeedback';
import { NotificationsPage } from '@/src/pages/SettingsAndNotificationsPages';
import {
  approvePaymentByOwner,
  deleteProductByOwner,
  deleteStoreByOwner,
  getAllPaymentMethodsForOwner,
  getAllPaymentsForOwner,
  getAllProductsForOwner,
  getAllStoresForOwner,
  getAllSubscriptionsForOwner,
  getAllUsersForOwner,
  getAuditLogsForOwner,
  getPlatformSettings,
  initializeDefaultPaymentTemplates,
  rejectPaymentByOwner,
  savePaymentMethodByOwner,
  setUserAccountStatus,
  toggleProductPublishByOwner,
  toggleStorePublishByOwner,
  updatePlatformSettingsByOwner,
  updateSubscriptionByOwner,
} from '@/src/services/firestoreService';
import {
  formatDateTime,
  formatTimestamp,
  formatYer,
  getPaymentStatusLabel,
  getSubscriptionCountdown,
  getSubscriptionStatusLabel,
} from '@/src/lib/formatters';
import { isSafeImageSrc } from '@/src/lib/imageUtils';
import { Button, SemanticAlert, SurfaceCard, TextField } from '@/src/components/ui/Primitives';
import type {
  AppView,
  AuditLogRecord,
  OwnerTab,
  PaymentMethodRecord,
  PaymentRecord,
  ProductRecord,
  StoreRecord,
  SubscriptionRecord,
  UserProfile,
} from '@/src/types/marketplace';

interface OwnerDashboardProps {
  initialTab?: OwnerTab;
  onNavigate: (view: AppView) => void;
}

export function OwnerDashboard({ initialTab = 'overview', onNavigate }: OwnerDashboardProps) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';
  const { isOwner, profile, logout } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<OwnerTab>(initialTab);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [stores, setStores] = useState<StoreRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Payment method editor state
  const [editMethodId, setEditMethodId] = useState<string | undefined>(undefined);
  const [methodName, setMethodName] = useState('');
  const [methodBeneficiary, setMethodBeneficiary] = useState('');
  const [methodAccount, setMethodAccount] = useState('');
  const [methodInstructions, setMethodInstructions] = useState('');
  const [methodActive, setMethodActive] = useState(true);

  // Platform settings state
  const [platNameAr, setPlatNameAr] = useState('سمرندا ماركت');
  const [platNameEn, setPlatNameEn] = useState('SAMRANDA MARKET');
  const [platSlogan, setPlatSlogan] = useState('كل التجارة في مكان واحد');
  const [platFee, setPlatFee] = useState('15000');
  const [platTrial, setPlatTrial] = useState('60');
  const [platPhone, setPlatPhone] = useState('');
  const [platEmail, setPlatEmail] = useState('');

  // Proof viewer & reject dialog
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [rejectPayTarget, setRejectPayTarget] = useState<PaymentRecord | null>(null);
  const [rejectPayReason, setRejectPayReason] = useState('');

  // Generic audited action dialog state (users / stores / products / subscriptions)
  const [actionDialog, setActionDialog] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    requireReason?: boolean;
    onExecute: (reason: string) => Promise<void>;
  } | null>(null);
  const [actionReason, setActionReason] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAll = useCallback(async () => {
    if (!isOwner) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [u, s, p, sub, pay, methods, logs, settings] = await Promise.all([
        getAllUsersForOwner(),
        getAllStoresForOwner(),
        getAllProductsForOwner(),
        getAllSubscriptionsForOwner(),
        getAllPaymentsForOwner(),
        getAllPaymentMethodsForOwner(),
        getAuditLogsForOwner(),
        getPlatformSettings().catch(() => null),
      ]);
      setUsers(u);
      setStores(s);
      setProducts(p);
      setSubscriptions(sub);
      setPayments(pay);
      setPaymentMethods(methods);
      setAuditLogs(logs);
      if (settings) {
        setPlatNameAr(settings.platformNameAr);
        setPlatNameEn(settings.platformNameEn);
        setPlatSlogan(settings.sloganAr);
        setPlatFee(String(settings.monthlyFeeYer));
        setPlatTrial(String(settings.trialDays));
        setPlatPhone(settings.supportPhone ?? '');
        setPlatEmail(settings.supportEmail ?? '');
      }
    } finally {
      setLoading(false);
    }
  }, [isOwner]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Strict server-aligned owner gate
  if (!isOwner || !profile) {
    return (
      <StatePanel
        kind="unauthorized"
        title={isAr ? 'وصول مرفوض — لوحة مالك المنصة فقط' : 'Access Denied — Owner Only'}
        description={
          isAr
            ? 'هذه اللوحة محمية ولا يمكن الوصول إليها إلا بحساب مالك المنصة المعتمد.'
            : 'This console is strictly restricted to the verified platform owner.'
        }
        actionLabel={isAr ? 'العودة للرئيسية' : 'Return Home'}
        onAction={() => onNavigate({ name: 'home' })}
      />
    );
  }

  const merchants = users.filter((u) => u.role === 'merchant');
  const trialSubs = subscriptions.filter((s) => s.status === 'trial').length;
  const activeSubs = subscriptions.filter((s) => s.status === 'active').length;
  const expiredSubs = subscriptions.filter(
    (s) => getSubscriptionCountdown(s.endAt, s.status).isExpired
  ).length;
  const expiringSoon = subscriptions.filter((s) => {
    const c = getSubscriptionCountdown(s.endAt, s.status);
    return !c.isExpired && c.isExpiringSoon;
  }).length;
  const pendingPays = payments.filter((p) => p.status === 'pending');
  const approvedPays = payments.filter((p) => p.status === 'approved');
  const rejectedPays = payments.filter((p) => p.status === 'rejected');
  const totalRevenue = approvedPays.reduce((sum, p) => sum + p.amountYer, 0);

  const handleSaveMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (methodName.trim().length < 2) {
      showToast(isAr ? 'أدخل اسم وسيلة الدفع' : 'Enter payment method name', 'warning');
      return;
    }
    try {
      await savePaymentMethodByOwner(profile, {
        id: editMethodId,
        name: methodName,
        beneficiaryName: methodBeneficiary,
        accountNumber: methodAccount,
        instructions: methodInstructions,
        isActive: methodActive,
      });
      setEditMethodId(undefined);
      setMethodName('');
      setMethodBeneficiary('');
      setMethodAccount('');
      setMethodInstructions('');
      setMethodActive(true);
      showToast(isAr ? 'تم حفظ وسيلة الدفع' : 'Payment method saved', 'success');
      await loadAll();
    } catch {
      showToast(isAr ? 'تعذّر حفظ الوسيلة' : 'Failed to save method', 'error');
    }
  };

  const handleSavePlatformSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updatePlatformSettingsByOwner(profile, {
        platformNameAr: platNameAr,
        platformNameEn: platNameEn,
        sloganAr: platSlogan,
        monthlyFeeYer: Number(platFee) || 15000,
        trialDays: Number(platTrial) || 60,
        supportPhone: platPhone,
        supportEmail: platEmail,
      });
      showToast(isAr ? 'تم حفظ إعدادات المنصة' : 'Platform settings saved', 'success');
      await loadAll();
    } catch {
      showToast(isAr ? 'تعذّر حفظ الإعدادات' : 'Failed to save settings', 'error');
    }
  };

  const menu: { id: OwnerTab; labelAr: string; labelEn: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', labelAr: 'الرئيسية', labelEn: 'Overview', icon: Home },
    { id: 'merchants', labelAr: 'التجار', labelEn: 'Merchants', icon: Users },
    { id: 'stores', labelAr: 'المتاجر', labelEn: 'Stores', icon: Store },
    { id: 'products', labelAr: 'المنتجات', labelEn: 'Products', icon: Package },
    { id: 'subscriptions', labelAr: 'الاشتراكات', labelEn: 'Subscriptions', icon: Clock },
    { id: 'payments', labelAr: 'المدفوعات', labelEn: 'Payments', icon: CreditCard },
    { id: 'notifications', labelAr: 'التنبيهات', labelEn: 'Alerts', icon: Bell },
    { id: 'analytics', labelAr: 'الإحصائيات', labelEn: 'Analytics', icon: BarChart3 },
    { id: 'payment-settings', labelAr: 'إعدادات الدفع', labelEn: 'Payment Setup', icon: Wallet },
    { id: 'platform-settings', labelAr: 'إعدادات المنصة', labelEn: 'Platform Setup', icon: Settings },
    { id: 'audit-logs', labelAr: 'سجل العمليات', labelEn: 'Audit Log', icon: History },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Secret Owner Sidebar */}
      <aside className="lg:col-span-3 bg-surface border border-edge rounded-3xl p-4 space-y-2 lg:sticky lg:top-20">
        <div className="px-3 pb-3 mb-2 border-b border-edge flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-primary-text shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-ink truncate">{isAr ? 'لوحة مالك المنصة' : 'Owner Panel'}</p>
            <p className="text-[11px] text-ink-muted truncate">{profile.email}</p>
          </div>
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-primary text-on-brand'
                    : 'text-ink-secondary hover:text-ink hover:bg-surface-subtle'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{isAr ? item.labelAr : item.labelEn}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-2 border-t border-edge hidden lg:block">
          <button
            type="button"
            onClick={async () => {
              await logout();
              onNavigate({ name: 'home' });
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--state-danger)] hover:bg-surface-subtle cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:col-span-9 space-y-6">
        {loading ? (
          <StatePanel kind="loading" title={isAr ? 'جاري تحميل بيانات المنصة...' : 'Loading platform data...'} />
        ) : (
          <>
            {/* 1. OVERVIEW (All 12 live KPIs!) */}
            {tab === 'overview' && (
              <div className="space-y-6">
                <h1 className="text-2xl font-extrabold text-ink">{isAr ? 'ملخص المنصة' : 'Platform Overview'}</h1>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {[
                    { label: isAr ? 'إجمالي التجار' : 'Merchants', val: merchants.length },
                    { label: isAr ? 'إجمالي المتاجر' : 'Stores', val: stores.length },
                    { label: isAr ? 'إجمالي المنتجات' : 'Products', val: products.length },
                    { label: isAr ? 'اشتراكات مجانية' : 'Free Trials', val: trialSubs },
                    { label: isAr ? 'اشتراكات نشطة' : 'Active Subs', val: activeSubs },
                    { label: isAr ? 'اشتراكات منتهية' : 'Expired Subs', val: expiredSubs },
                    { label: isAr ? 'قريبة من الانتهاء' : 'Expiring Soon', val: expiringSoon },
                    { label: isAr ? 'مدفوعات معلقة' : 'Pending Pays', val: pendingPays.length },
                    { label: isAr ? 'مدفوعات مقبولة' : 'Approved Pays', val: approvedPays.length },
                    { label: isAr ? 'مدفوعات مرفوضة' : 'Rejected Pays', val: rejectedPays.length },
                    { label: isAr ? 'طلبات التجديد' : 'Renewal Reqs', val: pendingPays.length },
                    { label: isAr ? 'الإيرادات المسجلة' : 'Recorded Revenue', val: formatYer(totalRevenue, locale) },
                  ].map((kpi) => (
                    <SurfaceCard key={kpi.label} className="p-4 space-y-1">
                      <p className="text-xs text-ink-muted">{kpi.label}</p>
                      <p className="text-xl font-extrabold text-ink tabular-nums">{kpi.val}</p>
                    </SurfaceCard>
                  ))}
                </div>
              </div>
            )}

            {/* 2. MERCHANTS */}
            {tab === 'merchants' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-ink">{isAr ? 'إدارة التجار والمستخدمين' : 'Merchants & Users'}</h2>
                {users.length === 0 ? (
                  <StatePanel kind="empty" title={isAr ? 'لا يوجد مستخدمون' : 'No users'} />
                ) : (
                  users.map((u) => (
                    <SurfaceCard key={u.uid} className="p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink">{u.name}</p>
                        <p className="text-xs text-ink-muted" dir="ltr">
                          {u.email} · {u.role} · {u.status}
                        </p>
                      </div>
                      {u.uid !== profile.uid && (
                        <Button
                          variant={u.status === 'active' ? 'danger' : 'primary'}
                          size="sm"
                          onClick={() => {
                            const nextStatus = u.status === 'active' ? 'suspended' : 'active';
                            setActionReason('');
                            setActionDialog({
                              title:
                                nextStatus === 'suspended'
                                  ? isAr ? 'تعليق الحساب' : 'Suspend Account'
                                  : isAr ? 'إعادة تفعيل الحساب' : 'Reactivate Account',
                              message: isAr
                                ? `سيتم تغيير حالة ${u.email} من ${u.status} إلى ${nextStatus} وتسجيل العملية في السجل.`
                                : `Change ${u.email} status from ${u.status} to ${nextStatus} with an audit log entry.`,
                              confirmLabel:
                                nextStatus === 'suspended'
                                  ? isAr ? 'تعليق' : 'Suspend'
                                  : isAr ? 'إعادة التفعيل' : 'Reactivate',
                              requireReason: nextStatus === 'suspended',
                              onExecute: async (reason) => {
                                await setUserAccountStatus(profile, u.uid, u.email, u.status, nextStatus, reason);
                                showToast(isAr ? 'تم تحديث حالة الحساب وتسجيل العملية' : 'Account status updated', 'success');
                              },
                            });
                          }}
                        >
                          {u.status === 'active' ? (isAr ? 'تعليق الحساب' : 'Suspend') : isAr ? 'إعادة التفعيل' : 'Reactivate'}
                        </Button>
                      )}
                    </SurfaceCard>
                  ))
                )}
              </div>
            )}

            {/* 3. STORES */}
            {tab === 'stores' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-ink">{isAr ? 'جميع المتاجر' : 'All Stores'}</h2>
                {stores.length === 0 ? (
                  <StatePanel kind="empty" title={isAr ? 'لا توجد متاجر مسجلة بعد' : 'No stores registered'} />
                ) : (
                  stores.map((s) => (
                    <SurfaceCard key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-ink">{s.name}</p>
                        <p className="text-xs text-ink-muted">
                          {s.productCount} {isAr ? 'منتج' : 'items'} · {getSubscriptionStatusLabel(s.subscriptionStatus, locale)} · {s.isPublished ? (isAr ? 'منشور' : 'Published') : isAr ? 'مخفي' : 'Hidden'}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const nextPub = !s.isPublished;
                            setActionReason('');
                            setActionDialog({
                              title: nextPub ? (isAr ? 'نشر المتجر' : 'Publish Store') : isAr ? 'إخفاء المتجر' : 'Hide Store',
                              message: isAr
                                ? `تأكيد ${nextPub ? 'نشر' : 'إخفاء'} متجر «${s.name}» وتسجيل العملية في سجل المراقبة.`
                                : `Confirm ${nextPub ? 'publishing' : 'hiding'} store "${s.name}".`,
                              confirmLabel: nextPub ? (isAr ? 'نشر' : 'Publish') : isAr ? 'إخفاء' : 'Hide',
                              onExecute: async (reason) => {
                                await toggleStorePublishByOwner(profile, s, nextPub, reason);
                                showToast(isAr ? 'تم تحديث حالة نشر المتجر' : 'Store visibility updated', 'success');
                              },
                            });
                          }}
                        >
                          {s.isPublished ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'نشر' : 'Publish'}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => onNavigate({ name: 'store', storeId: s.id })}>
                          {isAr ? 'عرض المتجر' : 'View Store'}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setActionReason('');
                            setActionDialog({
                              title: isAr ? 'حذف المتجر' : 'Delete Store',
                              message: isAr
                                ? `سيتم حذف متجر «${s.name}» وإخفاء منتجاته المرتبطة من السوق مع توثيق العملية في سجل المراقبة.`
                                : `Delete store "${s.name}" and hide its linked products. This will be recorded in the audit log.`,
                              confirmLabel: isAr ? 'حذف المتجر' : 'Delete Store',
                              requireReason: true,
                              onExecute: async (reason) => {
                                await deleteStoreByOwner(profile, s, reason);
                                showToast(isAr ? 'تم حذف المتجر وتوثيق العملية' : 'Store deleted', 'info');
                              },
                            });
                          }}
                        >
                          {isAr ? 'حذف' : 'Delete'}
                        </Button>
                      </div>
                    </SurfaceCard>
                  ))
                )}
              </div>
            )}

            {/* 4. PRODUCTS */}
            {tab === 'products' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-ink">{isAr ? 'جميع المنتجات' : 'All Products'}</h2>
                {products.length === 0 ? (
                  <StatePanel kind="empty" title={isAr ? 'لا توجد منتجات مسجلة' : 'No products registered'} />
                ) : (
                  products.map((p) => (
                    <SurfaceCard key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-ink">{p.name}</p>
                        <p className="text-xs text-ink-muted">
                          {p.storeName} · {formatYer(p.price, locale)} · {p.isPublished ? (isAr ? 'منشور' : 'Published') : isAr ? 'مخفي' : 'Hidden'}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const nextPub = !p.isPublished;
                            setActionReason('');
                            setActionDialog({
                              title: nextPub ? (isAr ? 'نشر المنتج' : 'Publish Product') : isAr ? 'إخفاء المنتج' : 'Hide Product',
                              message: isAr
                                ? `تأكيد ${nextPub ? 'نشر' : 'إخفاء'} المنتج «${p.name}».`
                                : `Confirm ${nextPub ? 'publishing' : 'hiding'} "${p.name}".`,
                              confirmLabel: nextPub ? (isAr ? 'نشر' : 'Publish') : isAr ? 'إخفاء' : 'Hide',
                              onExecute: async (reason) => {
                                await toggleProductPublishByOwner(profile, p, nextPub, reason);
                                showToast(isAr ? 'تم تحديث حالة المنتج' : 'Product visibility updated', 'success');
                              },
                            });
                          }}
                        >
                          {p.isPublished ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'نشر' : 'Publish'}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => onNavigate({ name: 'product', productId: p.id })}>
                          {isAr ? 'عرض' : 'View'}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setActionReason('');
                            setActionDialog({
                              title: isAr ? 'حذف المنتج' : 'Delete Product',
                              message: isAr
                                ? `سيتم حذف المنتج «${p.name}» مع صوره نهائياً وتحديث عداد المتجر وتوثيق العملية.`
                                : `Permanently delete "${p.name}" and its images with an audit log entry.`,
                              confirmLabel: isAr ? 'حذف المنتج' : 'Delete',
                              requireReason: true,
                              onExecute: async (reason) => {
                                await deleteProductByOwner(profile, p, reason);
                                showToast(isAr ? 'تم حذف المنتج وتوثيق العملية' : 'Product deleted', 'info');
                              },
                            });
                          }}
                        >
                          {isAr ? 'حذف' : 'Delete'}
                        </Button>
                      </div>
                    </SurfaceCard>
                  ))
                )}
              </div>
            )}

            {/* 5. SUBSCRIPTIONS */}
            {tab === 'subscriptions' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-ink">{isAr ? 'إدارة الاشتراكات' : 'Subscriptions'}</h2>
                {subscriptions.length === 0 ? (
                  <StatePanel kind="empty" title={isAr ? 'لا توجد اشتراكات بعد' : 'No subscriptions yet'} />
                ) : (
                  subscriptions.map((sub) => {
                    const c = getSubscriptionCountdown(sub.endAt, sub.status);
                    return (
                      <SurfaceCard key={sub.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-ink">{sub.storeName}</p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {formatTimestamp(sub.startAt, locale)} → {formatTimestamp(sub.endAt, locale)} · {c.daysRemaining} {isAr ? 'يوم متبقٍ' : 'days left'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-xs font-bold ${c.isExpired ? 'text-[var(--state-danger)]' : 'text-primary-text'}`}>
                            {getSubscriptionStatusLabel(c.effectiveStatus, locale)}
                          </span>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              setActionReason('');
                              setActionDialog({
                                title: isAr ? 'تمديد الاشتراك 30 يوماً' : 'Extend Subscription (+30 days)',
                                message: isAr
                                  ? `سيتم تمديد اشتراك متجر «${sub.storeName}» بمقدار 30 يوماً إضافياً وتحديث الحالة إلى نشط.`
                                  : `Extend "${sub.storeName}" subscription by 30 days and set status to active.`,
                                confirmLabel: isAr ? 'تمديد' : 'Extend',
                                requireReason: true,
                                onExecute: async (reason) => {
                                  await updateSubscriptionByOwner(profile, sub, {
                                    status: 'active',
                                    addDays: 30,
                                    reason,
                                  });
                                  showToast(isAr ? 'تم تمديد الاشتراك وتوثيق العملية' : 'Subscription extended', 'success');
                                },
                              });
                            }}
                          >
                            {isAr ? '+30 يوم' : '+30 Days'}
                          </Button>
                          {sub.status !== 'expired' && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => {
                                setActionReason('');
                                setActionDialog({
                                  title: isAr ? 'إنهاء الاشتراك' : 'Mark Expired',
                                  message: isAr
                                    ? `سيتم تحويل اشتراك «${sub.storeName}» إلى منتهٍ دون حذف بيانات المتجر أو منتجاته.`
                                    : `Mark "${sub.storeName}" as expired without deleting store data.`,
                                  confirmLabel: isAr ? 'تحويل لمنتهٍ' : 'Expire',
                                  requireReason: true,
                                  onExecute: async (reason) => {
                                    await updateSubscriptionByOwner(profile, sub, {
                                      status: 'expired',
                                      reason,
                                    });
                                    showToast(isAr ? 'تم تحديث حالة الاشتراك' : 'Subscription marked expired', 'info');
                                  },
                                });
                              }}
                            >
                              {isAr ? 'إنهاء' : 'Expire'}
                            </Button>
                          )}
                        </div>
                      </SurfaceCard>
                    );
                  })
                )}
              </div>
            )}

            {/* 6. PAYMENTS REVIEW */}
            {tab === 'payments' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-ink">{isAr ? 'مراجعة المدفوعات وإثباتات التحويل' : 'Payment Proofs Review'}</h2>
                {payments.length === 0 ? (
                  <StatePanel kind="empty" title={isAr ? 'لا توجد عمليات دفع بعد' : 'No payments submitted yet'} />
                ) : (
                  payments.map((pay) => (
                    <SurfaceCard key={pay.id} className="p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-ink">{pay.storeName} · {pay.merchantName}</p>
                          <p className="text-xs text-ink-muted font-mono">
                            {pay.methodName} · {formatYer(pay.amountYer, locale)} · #{pay.referenceNumber} · {formatDateTime(pay.createdAt, locale)}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-primary-text">
                          {getPaymentStatusLabel(pay.status, locale)}
                        </span>
                      </div>
                      {pay.notes && <p className="text-xs text-ink-secondary">{pay.notes}</p>}
                      {pay.rejectionReason && (
                        <SemanticAlert tone="danger" title={isAr ? 'سبب الرفض' : 'Rejection Reason'} description={pay.rejectionReason} />
                      )}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-edge">
                        {isSafeImageSrc(pay.proofImageData) && (
                          <Button variant="outline" size="sm" onClick={() => setProofPreview(pay.proofImageData!)}>
                            {isAr ? 'فتح إثبات الدفع' : 'View Proof'}
                          </Button>
                        )}
                        {pay.status === 'pending' && (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setActionReason('');
                                setActionDialog({
                                  title: isAr ? 'تأكيد قبول الدفع' : 'Confirm Payment Approval',
                                  message: isAr
                                    ? `سيتم اعتماد تحويل ${formatYer(pay.amountYer, 'ar')} لمتجر «${pay.storeName}» وتمديد الاشتراك 30 يوماً وتوثيق العملية في سجل المراقبة.`
                                    : `Approve ${formatYer(pay.amountYer, 'en')} for "${pay.storeName}", extend subscription by 30 days, and record audit entry.`,
                                  confirmLabel: isAr ? 'اعتماد الدفع' : 'Approve Payment',
                                  onExecute: async () => {
                                    await approvePaymentByOwner(profile, pay);
                                    showToast(isAr ? 'تم قبول الدفع وتمديد الاشتراك 30 يوماً' : 'Payment approved (+30 days)', 'success');
                                  },
                                });
                              }}
                            >
                              {isAr ? 'قبول الدفع' : 'Approve'}
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => {
                                setRejectPayTarget(pay);
                                setRejectPayReason('');
                              }}
                            >
                              {isAr ? 'رفض الدفع' : 'Reject'}
                            </Button>
                          </>
                        )}
                      </div>
                    </SurfaceCard>
                  ))
                )}
              </div>
            )}

            {tab === 'notifications' && <NotificationsPage onNavigate={onNavigate} />}

            {/* 8. ANALYTICS */}
            {tab === 'analytics' && (
              <SurfaceCard className="space-y-4">
                <h2 className="text-xl font-bold text-ink">{isAr ? 'ملخص الإحصائيات' : 'Analytics Summary'}</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between py-2 border-b border-edge">
                    <span className="text-ink-secondary">{isAr ? 'إجمالي الإيرادات المعتمدة' : 'Approved Revenue'}</span>
                    <span className="font-extrabold text-ink tabular-nums">{formatYer(totalRevenue, locale)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-edge">
                    <span className="text-ink-secondary">{isAr ? 'متوسط المنتجات لكل متجر' : 'Avg Products / Store'}</span>
                    <span className="font-extrabold text-ink tabular-nums">
                      {stores.length > 0 ? (products.length / stores.length).toFixed(1) : '0'}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-ink-secondary">{isAr ? 'نسبة المدفوعات المعلقة' : 'Pending Payments Count'}</span>
                    <span className="font-extrabold text-ink tabular-nums">{pendingPays.length}</span>
                  </div>
                </div>
              </SurfaceCard>
            )}

            {/* 9. PAYMENT SETTINGS (Kuraimi / Al-Omqi / Busairi) */}
            {tab === 'payment-settings' && (
              <div className="space-y-6">
                <SurfaceCard className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-bold text-ink">{isAr ? 'إعدادات وسائل الدفع' : 'Payment Transfer Methods'}</h2>
                    {paymentMethods.length === 0 && (
                      <Button
                        variant="secondary"
                        size="sm"
                        startIcon={<Plus className="w-4 h-4" />}
                        onClick={async () => {
                          try {
                            await initializeDefaultPaymentTemplates(profile);
                            showToast(isAr ? 'تم إنشاء قوالب كريمي والعمقي وبسيري (غير مفعلة حتى تدخل أرقام الحسابات)' : 'Added Kuraimi, Al-Omqi & Busairi templates', 'success');
                            await loadAll();
                          } catch {
                            showToast(isAr ? 'تعذّر إنشاء قوالب الدفع' : 'Failed to add templates', 'error');
                          }
                        }}
                      >
                        {isAr ? 'إضافة قوالب كريمي / العمقي / بسيري' : 'Add Default Templates'}
                      </Button>
                    )}
                  </div>

                  <form onSubmit={handleSaveMethod} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-edge">
                    <TextField label={isAr ? 'اسم الوسيلة' : 'Method Name'} value={methodName} onChange={(e) => setMethodName(e.target.value)} required />
                    <TextField label={isAr ? 'اسم المستفيد' : 'Beneficiary Name'} value={methodBeneficiary} onChange={(e) => setMethodBeneficiary(e.target.value)} />
                    <TextField label={isAr ? 'رقم الحساب / الهاتف' : 'Account / Phone'} value={methodAccount} onChange={(e) => setMethodAccount(e.target.value)} dir="ltr" />
                    <TextField label={isAr ? 'تعليمات التحويل' : 'Instructions'} value={methodInstructions} onChange={(e) => setMethodInstructions(e.target.value)} />
                    <label className="sm:col-span-2 inline-flex items-center gap-2 text-sm font-semibold text-ink cursor-pointer">
                      <input type="checkbox" checked={methodActive} onChange={(e) => setMethodActive(e.target.checked)} className="w-4 h-4 accent-[#6422C8]" />
                      <span>{isAr ? 'تفعيل وإظهار للتجار' : 'Active for merchants'}</span>
                    </label>
                    <div className="sm:col-span-2 flex gap-2">
                      <Button type="submit" variant="primary">
                        {editMethodId ? (isAr ? 'حفظ التعديل' : 'Update') : isAr ? 'إضافة وسيلة دفع' : 'Add Method'}
                      </Button>
                      {editMethodId && (
                        <Button type="button" variant="ghost" onClick={() => {
                          setEditMethodId(undefined);
                          setMethodName('');
                          setMethodBeneficiary('');
                          setMethodAccount('');
                          setMethodInstructions('');
                        }}>
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </Button>
                      )}
                    </div>
                  </form>
                </SurfaceCard>

                <div className="space-y-3">
                  {paymentMethods.map((m) => (
                    <SurfaceCard key={m.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-ink">{m.name} · {m.isActive ? (isAr ? 'مفعّل' : 'Active') : isAr ? 'معطّل' : 'Disabled'}</p>
                        <p className="text-xs text-ink-muted font-mono" dir="ltr">
                          {m.beneficiaryName || '—'} · {m.accountNumber || '—'}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditMethodId(m.id);
                          setMethodName(m.name);
                          setMethodBeneficiary(m.beneficiaryName);
                          setMethodAccount(m.accountNumber);
                          setMethodInstructions(m.instructions ?? '');
                          setMethodActive(m.isActive);
                        }}
                      >
                        {isAr ? 'تعديل' : 'Edit'}
                      </Button>
                    </SurfaceCard>
                  ))}
                </div>
              </div>
            )}

            {/* 10. PLATFORM SETTINGS */}
            {tab === 'platform-settings' && (
              <SurfaceCard>
                <form onSubmit={handleSavePlatformSettings} className="space-y-4">
                  <h2 className="text-xl font-bold text-ink">{isAr ? 'إعدادات المنصة' : 'Platform Settings'}</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <TextField label={isAr ? 'الاسم العربي' : 'Arabic Name'} value={platNameAr} onChange={(e) => setPlatNameAr(e.target.value)} />
                    <TextField label={isAr ? 'الاسم الإنجليزي' : 'English Name'} value={platNameEn} onChange={(e) => setPlatNameEn(e.target.value)} dir="ltr" />
                    <TextField label={isAr ? 'الشعار النصي' : 'Slogan'} value={platSlogan} onChange={(e) => setPlatSlogan(e.target.value)} />
                    <TextField label={isAr ? 'الاشتراك الشهري (ر.ي)' : 'Monthly Fee (YER)'} type="number" value={platFee} onChange={(e) => setPlatFee(e.target.value)} />
                    <TextField label={isAr ? 'أيام الفترة المجانية' : 'Trial Days'} type="number" value={platTrial} onChange={(e) => setPlatTrial(e.target.value)} />
                    <TextField label={isAr ? 'هاتف الدعم' : 'Support Phone'} value={platPhone} onChange={(e) => setPlatPhone(e.target.value)} dir="ltr" />
                    <TextField label={isAr ? 'بريد الدعم' : 'Support Email'} value={platEmail} onChange={(e) => setPlatEmail(e.target.value)} dir="ltr" />
                  </div>
                  <Button type="submit" variant="primary">{isAr ? 'حفظ الإعدادات' : 'Save Settings'}</Button>
                </form>
              </SurfaceCard>
            )}

            {/* 11. IMMUTABLE AUDIT LOGS */}
            {tab === 'audit-logs' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-ink">{isAr ? 'سجل العمليات الإدارية' : 'Audit Logs'}</h2>
                <p className="text-xs text-ink-muted">
                  {isAr
                    ? 'سجل محمي للقراءة فقط: لا يُسمح بتعديل أو حذف أي قيد من واجهة التطبيق أو قواعد البيانات.'
                    : 'Read-only immutable trail: updating or deleting entries is strictly blocked.'}
                </p>
                {auditLogs.length === 0 ? (
                  <StatePanel kind="empty" title={isAr ? 'لا توجد عمليات مسجلة بعد' : 'No audit entries yet'} />
                ) : (
                  auditLogs.map((log) => (
                    <SurfaceCard key={log.id} className="p-4 flex flex-col gap-1.5">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="text-xs font-mono font-bold text-primary-text">{log.action}</span>
                        <span className="text-[11px] font-mono text-ink-muted tabular-nums">{formatDateTime(log.createdAt, locale)}</span>
                      </div>
                      <p className="text-sm font-medium text-ink">{log.details}</p>
                      {(log.previousValue || log.newValue) && (
                        <div className="text-xs font-mono text-ink-secondary bg-surface-subtle rounded-lg px-2.5 py-1.5 flex flex-wrap gap-x-4 gap-y-1" dir="ltr">
                          {log.previousValue && <span>before: {log.previousValue}</span>}
                          {log.newValue && <span>after: {log.newValue}</span>}
                        </div>
                      )}
                      {log.reason && (
                        <p className="text-xs text-ink-secondary">
                          <span className="font-bold">{isAr ? 'السبب:' : 'Reason:'}</span> {log.reason}
                        </p>
                      )}
                      <p className="text-xs text-ink-muted" dir="ltr">{log.actorEmail} · {log.targetType}/{log.targetId}</p>
                    </SurfaceCard>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Proof Fullscreen Viewer */}
      {proofPreview && (
        <div
          className="fixed inset-0 z-[90] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setProofPreview(null)}
        >
          <button
            type="button"
            onClick={() => setProofPreview(null)}
            className="absolute top-4 end-4 w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={proofPreview}
            alt="Payment proof"
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Reject Payment Dialog */}
      <ConfirmDialog
        open={Boolean(rejectPayTarget)}
        title={isAr ? 'رفض إثبات الدفع' : 'Reject Payment Proof'}
        message={isAr ? 'أدخل سبب رفض العملية:' : 'Enter rejection reason:'}
        confirmLabel={isAr ? 'رفض' : 'Reject'}
        cancelLabel={isAr ? 'إلغاء' : 'Cancel'}
        onConfirm={async () => {
          if (rejectPayTarget) {
            try {
              await rejectPaymentByOwner(profile, rejectPayTarget, rejectPayReason);
              showToast(isAr ? 'تم رفض العملية وتسجيل السبب' : 'Payment rejected', 'info');
              await loadAll();
            } catch {
              showToast(isAr ? 'تعذّر تنفيذ الرفض ولم يُسجّل التعديل' : 'Failed to reject payment', 'error');
            }
          }
          setRejectPayTarget(null);
        }}
        onCancel={() => setRejectPayTarget(null)}
      >
        <TextField label={isAr ? 'السبب' : 'Reason'} value={rejectPayReason} onChange={(e) => setRejectPayReason(e.target.value)} />
      </ConfirmDialog>

      {/* Generic Audited Admin Action Dialog */}
      <ConfirmDialog
        open={Boolean(actionDialog)}
        title={actionDialog?.title ?? ''}
        message={actionDialog?.message ?? ''}
        confirmLabel={actionDialog?.confirmLabel ?? (isAr ? 'تأكيد' : 'Confirm')}
        cancelLabel={isAr ? 'إلغاء' : 'Cancel'}
        onConfirm={async () => {
          if (!actionDialog) return;
          if (actionDialog.requireReason && actionReason.trim().length < 2) {
            showToast(isAr ? 'يرجى كتابة سبب العملية لتوثيقها في السجل' : 'Please enter a reason for the audit log', 'warning');
            return;
          }
          try {
            await actionDialog.onExecute(actionReason.trim());
            await loadAll();
          } catch {
            showToast(isAr ? 'تعذّر تنفيذ العملية (لم يتم حفظ التغيير دون تسجيل)' : 'Action failed atomically', 'error');
          } finally {
            setActionDialog(null);
            setActionReason('');
          }
        }}
        onCancel={() => {
          setActionDialog(null);
          setActionReason('');
        }}
      >
        <TextField
          label={
            actionDialog?.requireReason
              ? isAr ? 'سبب العملية (مطلوب)' : 'Reason (required)'
              : isAr ? 'سبب العملية (اختياري)' : 'Reason (optional)'
          }
          value={actionReason}
          onChange={(e) => setActionReason(e.target.value)}
        />
      </ConfirmDialog>
    </div>
  );
}
