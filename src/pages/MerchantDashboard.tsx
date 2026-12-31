import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Clock,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Home,
  Image as ImageIcon,
  LogOut,
  MessageCircle,
  Package,
  PlusCircle,
  Receipt,
  Settings,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  Upload,
  UserCog,
} from 'lucide-react';
import { useBrandPreferences } from '@/src/context/BrandPreferencesContext';
import { useAuth } from '@/src/context/AuthContext';
import { ConfirmDialog, StatePanel, useToast } from '@/src/components/common/AppFeedback';
import { NotificationsPage, SettingsPage } from '@/src/pages/SettingsAndNotificationsPages';
import {
  createMerchantStore,
  deleteProductWithImages,
  getActivePaymentMethods,
  getMerchantOrders,
  getMerchantPayments,
  getMerchantProducts,
  getMerchantStore,
  getMerchantSubscription,
  getProductImages,
  saveProductWithImages,
  submitPaymentProof,
  updateMerchantOrderStatus,
  updateMerchantStore,
  updateProductQuickFlags,
  type DraftProductImage,
} from '@/src/services/firestoreService';
import { compressImageToDataUrl, isSafeImageSrc } from '@/src/lib/imageUtils';
import {
  buildWhatsappHref,
  formatDateTime,
  formatTimestamp,
  formatYer,
  getCategoryName,
  getOrderStatusLabel,
  getPaymentStatusLabel,
  getSubscriptionCountdown,
  getSubscriptionStatusLabel,
} from '@/src/lib/formatters';
import { MONTHLY_SUBSCRIPTION_YER } from '@/src/lib/firebase';
import { Button, SemanticAlert, SurfaceCard, TextField } from '@/src/components/ui/Primitives';
import {
  MARKET_CATEGORIES,
  type AppView,
  type MerchantTab,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethodRecord,
  type PaymentRecord,
  type ProductAvailability,
  type ProductRecord,
  type StoreRecord,
  type SubscriptionRecord,
} from '@/src/types/marketplace';

interface MerchantDashboardProps {
  initialTab?: MerchantTab;
  onNavigate: (view: AppView) => void;
}

export function MerchantDashboard({ initialTab = 'overview', onNavigate }: MerchantDashboardProps) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';
  const { firebaseUser, profile, isSuspended, logout, isOwner } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<MerchantTab>(initialTab);
  const [store, setStore] = useState<StoreRecord | null>(null);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Store Form State
  const [storeName, setStoreName] = useState('');
  const [storeDesc, setStoreDesc] = useState('');
  const [storeCategory, setStoreCategory] = useState(MARKET_CATEGORIES[0].id);
  const [storeCity, setStoreCity] = useState('');
  const [storePhone, setStorePhone] = useState('');
  const [storeWhatsapp, setStoreWhatsapp] = useState('');
  const [storeDelivery, setStoreDelivery] = useState('');
  const [storeLogo, setStoreLogo] = useState('');
  const [storePublished, setStorePublished] = useState(true);
  const [savingStore, setSavingStore] = useState(false);

  // Product Form State (Unlimited Images!)
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState(MARKET_CATEGORIES[0].id);
  const [prodAvailability, setProdAvailability] = useState<ProductAvailability>('in_stock');
  const [prodPublished, setProdPublished] = useState(true);
  const [draftImages, setDraftImages] = useState<DraftProductImage[]>([]);
  const [removedImgIds, setRemovedImgIds] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deleteProdTarget, setDeleteProdTarget] = useState<ProductRecord | null>(null);

  // Order Rejection Dialog
  const [rejectOrderTarget, setRejectOrderTarget] = useState<OrderRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Payment Submission Form
  const [selectedMethodId, setSelectedMethodId] = useState('');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [paymentProofImg, setPaymentProofImg] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // Live countdown ticker (refreshes every 60 seconds)
  const [, setClockTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setClockTick((t) => t + 1), 60000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAll = useCallback(async () => {
    if (!firebaseUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [s, p, o, sub, pay, methods] = await Promise.all([
        getMerchantStore(firebaseUser.uid),
        getMerchantProducts(firebaseUser.uid),
        getMerchantOrders(firebaseUser.uid),
        getMerchantSubscription(firebaseUser.uid),
        getMerchantPayments(firebaseUser.uid),
        getActivePaymentMethods().catch(() => []),
      ]);
      setStore(s);
      setProducts(p);
      setOrders(o);
      setSubscription(sub);
      setPayments(pay);
      setPaymentMethods(methods);
      if (methods.length > 0 && !selectedMethodId) {
        setSelectedMethodId(methods[0].id);
      }
      if (s) {
        setStoreName(s.name);
        setStoreDesc(s.description);
        setStoreCategory(s.category);
        setStoreCity(s.city ?? '');
        setStorePhone(s.publicContactPhone ?? '');
        setStoreWhatsapp(s.publicContactWhatsapp ?? '');
        setStoreDelivery(s.deliveryInfo ?? '');
        setStoreLogo(s.logoUrl ?? '');
        setStorePublished(s.isPublished);
      }
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, selectedMethodId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Auth / Role guard
  if (!firebaseUser || !profile) {
    return (
      <StatePanel
        kind="unauthorized"
        title={isAr ? 'سجّل الدخول للوصول إلى لوحة التاجر' : 'Sign in to access Merchant Dashboard'}
        actionLabel={isAr ? 'تسجيل الدخول' : 'Sign In'}
        onAction={() => onNavigate({ name: 'auth', mode: 'login' })}
      />
    );
  }

  if (profile.role !== 'merchant' && !isOwner) {
    return (
      <StatePanel
        kind="unauthorized"
        title={isAr ? 'هذه اللوحة مخصصة للتجار فقط' : 'Merchants Only'}
        description={
          isAr
            ? 'حسابك الحالي مسجل كمشتري. لا يمكنك الوصول إلى لوحة إدارة المتاجر.'
            : 'Your account is registered as a buyer.'
        }
        actionLabel={isAr ? 'العودة للرئيسية' : 'Back to Home'}
        onAction={() => onNavigate({ name: 'home' })}
      />
    );
  }

  if (isSuspended && !isOwner) {
    return (
      <StatePanel
        kind="unauthorized"
        title={isAr ? 'تم تعليق الحساب مؤقتاً' : 'Account Suspended'}
        description={
          isAr
            ? 'تم إيقاف صلاحيات الحساب مؤقتاً من إدارة المنصة. تم الاحتفاظ بجميع بياناتك دون حذف.'
            : 'Your account is temporarily suspended. All data remains preserved.'
        }
      />
    );
  }

  const countdown = getSubscriptionCountdown(
    subscription?.endAt ?? store?.subscriptionEndAt,
    subscription?.status ?? store?.subscriptionStatus ?? 'trial'
  );

  const startNewProductForm = () => {
    setEditingProduct(null);
    setProdName('');
    setProdDesc('');
    setProdPrice('');
    setProdCategory(store?.category ?? MARKET_CATEGORIES[0].id);
    setProdAvailability('in_stock');
    setProdPublished(true);
    setDraftImages([]);
    setRemovedImgIds([]);
    setUploadProgress(0);
    setTab('add-product');
  };

  const startEditProduct = async (product: ProductRecord) => {
    setEditingProduct(product);
    setProdName(product.name);
    setProdDesc(product.description);
    setProdPrice(String(product.price));
    setProdCategory(product.category);
    setProdAvailability(product.availability);
    setProdPublished(product.isPublished);
    setRemovedImgIds([]);
    setUploadProgress(0);
    const imgs = await getProductImages(product.id).catch(() => []);
    setDraftImages(
      imgs.map((img) => ({
        id: img.id,
        imageData: img.imageData,
        isPrimary: img.isPrimary,
        isNew: false,
      }))
    );
    setTab('add-product');
  };

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (storeName.trim().length < 2) {
      showToast(isAr ? 'أدخل اسم المتجر' : 'Enter store name', 'warning');
      return;
    }
    setSavingStore(true);
    try {
      if (!store) {
        await createMerchantStore({
          ownerId: firebaseUser.uid,
          merchantName: profile.name,
          name: storeName,
          description: storeDesc,
          category: storeCategory,
          city: storeCity,
          publicContactPhone: storePhone,
          publicContactWhatsapp: storeWhatsapp,
          deliveryInfo: storeDelivery,
          logoUrl: storeLogo,
        });
        showToast(
          isAr ? 'تم إنشاء المتجر وبدء الفترة المجانية لمدة شهرين' : 'Store created with 2-month free trial',
          'success'
        );
      } else {
        await updateMerchantStore(store.id, {
          name: storeName,
          description: storeDesc,
          category: storeCategory,
          city: storeCity,
          publicContactPhone: storePhone,
          publicContactWhatsapp: storeWhatsapp,
          deliveryInfo: storeDelivery,
          logoUrl: storeLogo,
          isPublished: storePublished,
        });
        showToast(isAr ? 'تم حفظ بيانات المتجر' : 'Store updated', 'success');
      }
      await loadAll();
    } catch {
      showToast(isAr ? 'تعذّر حفظ بيانات المتجر' : 'Failed to save store', 'error');
    } finally {
      setSavingStore(false);
    }
  };

  const handlePickStoreLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, { maxWidth: 600, maxHeight: 600, quality: 0.8 });
      setStoreLogo(compressed);
    } catch {
      showToast(isAr ? 'الملف المختار غير صالح كصورة' : 'Invalid image file', 'error');
    }
  };

  const handlePickProductImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    try {
      const added: DraftProductImage[] = [];
      for (let i = 0; i < files.length; i++) {
        const compressed = await compressImageToDataUrl(files[i], { maxWidth: 1200, maxHeight: 1200, quality: 0.78 });
        added.push({
          imageData: compressed,
          isPrimary: draftImages.length === 0 && i === 0,
          isNew: true,
        });
      }
      setDraftImages((prev) => [...prev, ...added]);
      showToast(
        isAr ? `تم تجهيز ${added.length} صورة للمعاينة` : `${added.length} image(s) added`,
        'success'
      );
    } catch {
      showToast(isAr ? 'تعذّر قراءة إحدى الصور' : 'Failed to process image', 'error');
    }
    e.target.value = '';
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) {
      showToast(isAr ? 'يرجى إنشاء متجرك أولاً' : 'Please create your store first', 'warning');
      setTab('store');
      return;
    }
    if (countdown.isExpired) {
      showToast(
        isAr ? 'انتهى الاشتراك. جدّد الاشتراك لنشر منتجات جديدة.' : 'Subscription expired. Renew to publish.',
        'warning'
      );
      setTab('subscription');
      return;
    }
    const numericPrice = Number(prodPrice);
    if (prodName.trim().length < 2 || !Number.isFinite(numericPrice) || numericPrice < 0) {
      showToast(isAr ? 'تحقق من اسم المنتج والسعر' : 'Check product name and price', 'warning');
      return;
    }
    setSavingProduct(true);
    setUploadProgress(5);
    try {
      await saveProductWithImages({
        existingProductId: editingProduct?.id,
        store,
        ownerId: firebaseUser.uid,
        name: prodName,
        description: prodDesc,
        price: numericPrice,
        category: prodCategory,
        availability: prodAvailability,
        isPublished: prodPublished,
        images: draftImages,
        removedImageIds: removedImgIds,
        onProgress: setUploadProgress,
      });
      showToast(
        editingProduct
          ? isAr
            ? 'تم حفظ تعديلات المنتج'
            : 'Product updated'
          : isAr
          ? 'تم إضافة المنتج وصوره بنجاح'
          : 'Product added with images',
        'success'
      );
      await loadAll();
      setTab('products');
    } catch {
      showToast(isAr ? 'تعذّر حفظ المنتج' : 'Failed to save product', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!deleteProdTarget) return;
    try {
      await deleteProductWithImages(deleteProdTarget);
      showToast(isAr ? 'تم حذف المنتج' : 'Product deleted', 'success');
      await loadAll();
    } catch {
      showToast(isAr ? 'تعذّر حذف المنتج' : 'Failed to delete product', 'error');
    } finally {
      setDeleteProdTarget(null);
    }
  };

  const handleOrderStatus = async (order: OrderRecord, status: OrderStatus, reason?: string) => {
    try {
      await updateMerchantOrderStatus(order, status, reason);
      showToast(isAr ? 'تم تحديث حالة الطلب' : 'Order status updated', 'success');
      await loadAll();
    } catch {
      showToast(isAr ? 'تعذّر تحديث الطلب' : 'Failed to update order', 'error');
    }
  };

  const handlePickProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, { maxWidth: 1100, maxHeight: 1100, quality: 0.78 });
      setPaymentProofImg(compressed);
    } catch {
      showToast(isAr ? 'اختر صورة صالحة لإثبات الدفع' : 'Select a valid image', 'error');
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscription) {
      showToast(isAr ? 'لا يوجد سجل اشتراك مرتبط بالمتجر' : 'No subscription found', 'warning');
      return;
    }
    const method = paymentMethods.find((m) => m.id === selectedMethodId);
    if (!method) {
      showToast(isAr ? 'اختر وسيلة الدفع' : 'Select a payment method', 'warning');
      return;
    }
    if (paymentRef.trim().length < 2) {
      showToast(isAr ? 'أدخل رقم المرجع أو العملية' : 'Enter transfer reference number', 'warning');
      return;
    }
    setSubmittingPayment(true);
    try {
      await submitPaymentProof({
        subscription,
        merchantName: profile.name,
        method,
        referenceNumber: paymentRef,
        proofImageData: paymentProofImg,
        notes: paymentNotes,
      });
      setPaymentRef('');
      setPaymentNotes('');
      setPaymentProofImg('');
      showToast(
        isAr ? 'تم إرسال إثبات الدفع بنجاح وهو الآن قيد مراجعة المالك' : 'Payment proof submitted for owner review',
        'success'
      );
      await loadAll();
    } catch {
      showToast(isAr ? 'تعذّر إرسال إثبات الدفع' : 'Failed to submit payment proof', 'error');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const menu: { id: MerchantTab; labelAr: string; labelEn: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', labelAr: 'الرئيسية', labelEn: 'Overview', icon: Home },
    { id: 'store', labelAr: 'متجري', labelEn: 'My Store', icon: Store },
    { id: 'products', labelAr: 'المنتجات', labelEn: 'Products', icon: Package },
    { id: 'add-product', labelAr: 'إضافة منتج', labelEn: 'Add Product', icon: PlusCircle },
    { id: 'orders', labelAr: 'الطلبات', labelEn: 'Orders', icon: ShoppingBag },
    { id: 'subscription', labelAr: 'الاشتراك', labelEn: 'Subscription', icon: Clock },
    { id: 'payments', labelAr: 'المدفوعات', labelEn: 'Payments', icon: CreditCard },
    { id: 'notifications', labelAr: 'الإشعارات', labelEn: 'Alerts', icon: Bell },
    { id: 'store-settings', labelAr: 'إعدادات المتجر', labelEn: 'Store Settings', icon: Settings },
    { id: 'account-settings', labelAr: 'إعدادات الحساب', labelEn: 'Account', icon: UserCog },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Merchant Sidebar */}
      <aside className="lg:col-span-3 bg-surface border border-edge rounded-3xl p-4 space-y-2 lg:sticky lg:top-20">
        <div className="px-3 pb-3 mb-2 border-b border-edge">
          <p className="text-xs text-ink-muted">{isAr ? 'لوحة تحكم التاجر' : 'Merchant Console'}</p>
          <p className="text-base font-extrabold text-ink truncate">
            {store?.name || profile.name}
          </p>
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'add-product') startNewProductForm();
                  else setTab(item.id);
                }}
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

        <div className="pt-2 border-t border-edge hidden lg:flex flex-col gap-1">
          {store && (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'store', storeId: store.id })}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-primary-text hover:bg-primary-soft cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>{isAr ? 'عرض متجري للزوار' : 'View Public Store'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              onNavigate({ name: 'home' });
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--state-danger)] hover:bg-surface-subtle cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="lg:col-span-9 space-y-6">
        {loading ? (
          <StatePanel kind="loading" title={isAr ? 'جاري تحميل بيانات متجرك...' : 'Loading merchant data...'} />
        ) : (
          <>
            {countdown.isExpired && store && (
              <SemanticAlert
                tone="warning"
                title={isAr ? 'انتهى اشتراك المتجر' : 'Subscription Expired'}
                description={
                  isAr
                    ? 'تم الاحتفاظ بجميع منتجاتك وصورك وطلباتك دون حذف. يرجى رفع إثبات التجديد الشهري (15,000 ر.ي) لاستئناف النشر.'
                    : 'All store data is preserved. Please submit the 15,000 YER monthly renewal proof.'
                }
              />
            )}

            {/* 1. OVERVIEW */}
            {tab === 'overview' && (
              <div className="space-y-6">
                {!store ? (
                  <StatePanel
                    kind="empty"
                    title={isAr ? 'أنشئ متجرك الآن وابدأ مجاناً' : 'Create Your Store'}
                    description={
                      isAr
                        ? 'يحصل كل متجر جديد على شهرين مجاناً (60 يوماً)، وبعدها 15,000 ر.ي شهرياً فقط.'
                        : 'Every new store gets 60 days free, then 15,000 YER/month.'
                    }
                    actionLabel={isAr ? 'إنشاء متجري' : 'Create Store'}
                    onAction={() => setTab('store')}
                  />
                ) : (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <SurfaceCard className="p-4 space-y-1">
                        <p className="text-xs text-ink-muted">{isAr ? 'المنتجات' : 'Products'}</p>
                        <p className="text-2xl font-extrabold text-ink tabular-nums">{products.length}</p>
                      </SurfaceCard>
                      <SurfaceCard className="p-4 space-y-1">
                        <p className="text-xs text-ink-muted">{isAr ? 'الطلبات' : 'Orders'}</p>
                        <p className="text-2xl font-extrabold text-ink tabular-nums">{orders.length}</p>
                      </SurfaceCard>
                      <SurfaceCard className="p-4 space-y-1">
                        <p className="text-xs text-ink-muted">{isAr ? 'الأيام المتبقية' : 'Days Left'}</p>
                        <p className={`text-2xl font-extrabold tabular-nums ${countdown.isExpired ? 'text-[var(--state-danger)]' : 'text-primary-text'}`}>
                          {countdown.daysRemaining}
                        </p>
                      </SurfaceCard>
                      <SurfaceCard className="p-4 space-y-1">
                        <p className="text-xs text-ink-muted">{isAr ? 'حالة الاشتراك' : 'Plan Status'}</p>
                        <p className="text-sm font-bold text-ink pt-1">
                          {getSubscriptionStatusLabel(countdown.effectiveStatus, locale)}
                        </p>
                      </SurfaceCard>
                    </div>

                    <SurfaceCard className="flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <h3 className="text-lg font-bold text-ink">{store.name}</h3>
                        <p className="text-xs text-ink-muted">
                          {isAr ? 'تاريخ انتهاء الاشتراك:' : 'Expires:'}{' '}
                          {formatTimestamp(subscription?.endAt ?? store.subscriptionEndAt, locale)}
                          {' · '}
                          <span className="tabular-nums">
                            {countdown.daysRemaining} {isAr ? 'يوم' : 'days'} / {countdown.hoursRemaining} {isAr ? 'ساعة' : 'hrs'}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="primary" size="sm" onClick={startNewProductForm}>
                          {isAr ? 'إضافة منتج' : 'Add Product'}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setTab('subscription')}>
                          {isAr ? 'إدارة الاشتراك' : 'Manage Plan'}
                        </Button>
                      </div>
                    </SurfaceCard>
                  </>
                )}
              </div>
            )}

            {/* 2. STORE CREATE / EDIT */}
            {(tab === 'store' || tab === 'store-settings') && (
              <SurfaceCard>
                <form onSubmit={handleSaveStore} className="space-y-5">
                  <h2 className="text-xl font-bold text-ink">
                    {!store
                      ? isAr
                        ? 'إنشاء متجر جديد (فترة مجانية شهران)'
                        : 'Create New Store (2-Month Free Trial)'
                      : tab === 'store-settings'
                      ? isAr
                        ? 'إعدادات المتجر'
                        : 'Store Settings'
                      : isAr
                      ? 'إدارة بيانات متجري'
                      : 'My Store Details'}
                  </h2>

                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-2xl bg-surface-subtle border border-edge overflow-hidden flex items-center justify-center shrink-0">
                      {isSafeImageSrc(storeLogo) ? (
                        <img src={storeLogo} alt={storeName} className="w-full h-full object-cover" />
                      ) : (
                        <Store className="w-7 h-7 text-ink-muted" />
                      )}
                    </div>
                    <label className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-primary-soft text-primary-text text-xs font-bold cursor-pointer hover:opacity-90">
                      <Upload className="w-4 h-4" />
                      <span>{isAr ? 'رفع شعار المتجر' : 'Upload Logo'}</span>
                      <input type="file" accept="image/*" onChange={handlePickStoreLogo} className="hidden" />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <TextField
                      label={isAr ? 'اسم المتجر' : 'Store Name'}
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      required
                    />
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-semibold text-ink">{isAr ? 'التصنيف' : 'Category'}</label>
                      <select
                        value={storeCategory}
                        onChange={(e) => setStoreCategory(e.target.value)}
                        className="h-11 rounded-xl bg-surface text-ink border border-edge px-3 text-sm focus:border-primary focus:outline-none"
                      >
                        {MARKET_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {isAr ? c.nameAr : c.nameEn}
                          </option>
                        ))}
                      </select>
                    </div>
                    <TextField
                      label={isAr ? 'المدينة' : 'City'}
                      value={storeCity}
                      onChange={(e) => setStoreCity(e.target.value)}
                    />
                    <TextField
                      label={isAr ? 'هاتف التواصل العام' : 'Public Contact Phone'}
                      value={storePhone}
                      onChange={(e) => setStorePhone(e.target.value)}
                      dir="ltr"
                    />
                    <TextField
                      label={isAr ? 'رقم واتساب العام' : 'Public WhatsApp'}
                      value={storeWhatsapp}
                      onChange={(e) => setStoreWhatsapp(e.target.value)}
                      dir="ltr"
                    />
                    <TextField
                      label={isAr ? 'معلومات التوصيل' : 'Delivery Info'}
                      value={storeDelivery}
                      onChange={(e) => setStoreDelivery(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-ink">{isAr ? 'وصف المتجر' : 'Description'}</label>
                    <textarea
                      rows={3}
                      value={storeDesc}
                      onChange={(e) => setStoreDesc(e.target.value)}
                      className="w-full rounded-xl bg-surface text-ink border border-edge p-3 text-sm focus:border-primary focus:outline-none"
                    />
                  </div>

                  {store && (
                    <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={storePublished}
                        onChange={(e) => setStorePublished(e.target.checked)}
                        className="w-4 h-4 accent-[#6422C8]"
                      />
                      <span>{isAr ? 'المتجر ظاهر ومنشور للزوار' : 'Store visible to visitors'}</span>
                    </label>
                  )}

                  <Button type="submit" variant="primary" loading={savingStore}>
                    {!store ? (isAr ? 'إنشاء المتجر الآن' : 'Create Store') : isAr ? 'حفظ التغييرات' : 'Save Changes'}
                  </Button>
                </form>
              </SurfaceCard>
            )}

            {/* 3. PRODUCTS LIST */}
            {tab === 'products' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-bold text-ink">{isAr ? 'إدارة المنتجات' : 'Manage Products'}</h2>
                  <Button variant="primary" size="sm" onClick={startNewProductForm} startIcon={<PlusCircle className="w-4 h-4" />}>
                    {isAr ? 'إضافة منتج جديد' : 'New Product'}
                  </Button>
                </div>

                {products.length === 0 ? (
                  <StatePanel
                    kind="empty"
                    title={isAr ? 'لا توجد منتجات بعد' : 'No products yet'}
                    actionLabel={isAr ? 'إضافة أول منتج' : 'Add First Product'}
                    onAction={startNewProductForm}
                  />
                ) : (
                  <div className="space-y-3">
                    {products.map((prod) => (
                      <SurfaceCard key={prod.id} className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                        <div className="w-20 h-20 rounded-2xl bg-surface-subtle overflow-hidden flex items-center justify-center shrink-0">
                          {isSafeImageSrc(prod.primaryImageUrl) ? (
                            <img src={prod.primaryImageUrl} alt={prod.name} className="w-full h-full object-cover" />
                          ) : (
                            <ImageIcon className="w-6 h-6 text-ink-muted" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <h3 className="text-sm font-bold text-ink truncate">{prod.name}</h3>
                          <p className="text-xs text-ink-muted">
                            {formatYer(prod.price, locale)} · {getCategoryName(prod.category, locale)} ·{' '}
                            {prod.imageCount} {isAr ? 'صور' : 'img'} ·{' '}
                            {prod.availability === 'in_stock' ? (isAr ? 'متوفر' : 'In stock') : isAr ? 'غير متوفر' : 'Out'} ·{' '}
                            {prod.isPublished ? (isAr ? 'منشور' : 'Published') : isAr ? 'مخفي' : 'Hidden'}
                          </p>
                          <p className="text-[11px] text-ink-muted tabular-nums">
                            {formatTimestamp(prod.createdAt, locale)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button variant="outline" size="sm" onClick={() => startEditProduct(prod)}>
                            {isAr ? 'تعديل' : 'Edit'}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={async () => {
                              try {
                                await updateProductQuickFlags(prod.id, { isPublished: !prod.isPublished });
                                showToast(
                                  !prod.isPublished
                                    ? isAr ? 'تم نشر المنتج' : 'Product published'
                                    : isAr ? 'تم إخفاء المنتج' : 'Product hidden',
                                  'success'
                                );
                                await loadAll();
                              } catch {
                                showToast(isAr ? 'تعذّر تحديث حالة نشر المنتج' : 'Failed to update product visibility', 'error');
                              }
                            }}
                          >
                            {prod.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span className="ms-1">{prod.isPublished ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'نشر' : 'Publish'}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              try {
                                await updateProductQuickFlags(prod.id, {
                                  availability: prod.availability === 'in_stock' ? 'out_of_stock' : 'in_stock',
                                });
                                showToast(isAr ? 'تم تحديث حالة التوفر' : 'Availability updated', 'success');
                                await loadAll();
                              } catch {
                                showToast(isAr ? 'تعذّر تحديث حالة التوفر' : 'Failed to update availability', 'error');
                              }
                            }}
                          >
                            {prod.availability === 'in_stock' ? (isAr ? 'تعيين غير متوفر' : 'Set Out') : isAr ? 'تعيين متوفر' : 'Set In'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onNavigate({ name: 'product', productId: prod.id })}
                          >
                            {isAr ? 'عرض' : 'View'}
                          </Button>
                          <button
                            type="button"
                            onClick={() => setDeleteProdTarget(prod)}
                            aria-label={isAr ? 'حذف' : 'Delete'}
                            className="p-2 rounded-xl text-[var(--state-danger)] hover:bg-surface-subtle cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </SurfaceCard>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. ADD / EDIT PRODUCT WITH UNLIMITED IMAGES */}
            {tab === 'add-product' && (
              <SurfaceCard>
                <form onSubmit={handleSaveProduct} className="space-y-5">
                  <h2 className="text-xl font-bold text-ink">
                    {editingProduct ? (isAr ? 'تعديل المنتج' : 'Edit Product') : isAr ? 'إضافة منتج جديد' : 'Add New Product'}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <TextField
                      label={isAr ? 'اسم المنتج' : 'Product Name'}
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      required
                    />
                    <TextField
                      label={isAr ? 'السعر (ريال يمني)' : 'Price (YER)'}
                      type="number"
                      min="0"
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      required
                    />
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-semibold text-ink">{isAr ? 'التصنيف' : 'Category'}</label>
                      <select
                        value={prodCategory}
                        onChange={(e) => setProdCategory(e.target.value)}
                        className="h-11 rounded-xl bg-surface text-ink border border-edge px-3 text-sm focus:border-primary focus:outline-none"
                      >
                        {MARKET_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {isAr ? c.nameAr : c.nameEn}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-semibold text-ink">{isAr ? 'حالة التوفر' : 'Availability'}</label>
                      <select
                        value={prodAvailability}
                        onChange={(e) => setProdAvailability(e.target.value as ProductAvailability)}
                        className="h-11 rounded-xl bg-surface text-ink border border-edge px-3 text-sm focus:border-primary focus:outline-none"
                      >
                        <option value="in_stock">{isAr ? 'متوفر' : 'In Stock'}</option>
                        <option value="out_of_stock">{isAr ? 'غير متوفر' : 'Out of Stock'}</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-ink">{isAr ? 'وصف المنتج' : 'Description'}</label>
                    <textarea
                      rows={4}
                      value={prodDesc}
                      onChange={(e) => setProdDesc(e.target.value)}
                      className="w-full rounded-xl bg-surface text-ink border border-edge p-3 text-sm focus:border-primary focus:outline-none"
                    />
                  </div>

                  {/* Unlimited Multi-Image Uploader */}
                  <div className="space-y-3 pt-2 border-t border-edge">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-ink">
                          {isAr ? 'صور المنتج (بدون حد أقصى للعدد)' : 'Product Images (Unlimited)'}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {isAr ? 'يتم ضغط الصور تلقائياً لسرعة العرض وحفظ المساحة.' : 'Images are automatically optimized for fast loading.'}
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-primary text-on-brand text-xs font-bold cursor-pointer hover:bg-primary-hover">
                        <Upload className="w-4 h-4" />
                        <span>{isAr ? 'اختيار / إضافة صور' : 'Add Images'}</span>
                        <input type="file" accept="image/*" multiple onChange={handlePickProductImages} className="hidden" />
                      </label>
                    </div>

                    {draftImages.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {draftImages.map((img, idx) => (
                          <div
                            key={`${img.id ?? 'new'}-${idx}`}
                            className={`rounded-2xl overflow-hidden border-2 bg-surface-subtle ${
                              img.isPrimary ? 'border-primary' : 'border-edge'
                            }`}
                          >
                            <img src={img.imageData} alt={`Preview ${idx + 1}`} className="w-full h-28 object-cover" />
                            <div className="p-2 flex items-center justify-between gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftImages((prev) =>
                                    prev.map((item, i) => ({ ...item, isPrimary: i === idx }))
                                  )
                                }
                                className={`text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                                  img.isPrimary ? 'text-primary-text' : 'text-ink-muted hover:text-ink'
                                }`}
                              >
                                <Star className={`w-3.5 h-3.5 ${img.isPrimary ? 'fill-current' : ''}`} />
                                <span>{img.isPrimary ? (isAr ? 'رئيسية' : 'Main') : isAr ? 'تعيين رئيسية' : 'Set Main'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (img.id) setRemovedImgIds((r) => [...r, img.id!]);
                                  setDraftImages((prev) => {
                                    const next = prev.filter((_, i) => i !== idx);
                                    if (next.length > 0 && !next.some((n) => n.isPrimary)) {
                                      next[0] = { ...next[0], isPrimary: true };
                                    }
                                    return next;
                                  });
                                }}
                                className="text-[var(--state-danger)] p-1 cursor-pointer"
                                aria-label={isAr ? 'حذف الصورة' : 'Delete image'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {savingProduct && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-primary-text tabular-nums">
                        {isAr ? `جاري حفظ المنتج ورفع الصور... ${uploadProgress}%` : `Uploading... ${uploadProgress}%`}
                      </p>
                      <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
                        <div className="h-full bg-primary transition-all duration-150" style={{ width: `${uploadProgress}%` }} />
                      </div>
                    </div>
                  )}

                  <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodPublished}
                      onChange={(e) => setProdPublished(e.target.checked)}
                      className="w-4 h-4 accent-[#6422C8]"
                    />
                    <span>{isAr ? 'نشر المنتج فوراً للزوار' : 'Publish immediately'}</span>
                  </label>

                  <div className="flex items-center gap-3">
                    <Button type="submit" variant="primary" loading={savingProduct}>
                      {editingProduct ? (isAr ? 'حفظ التعديلات' : 'Save Changes') : isAr ? 'حفظ المنتج' : 'Save Product'}
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setTab('products')}>
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </Button>
                  </div>
                </form>
              </SurfaceCard>
            )}

            {/* 5. ORDERS */}
            {tab === 'orders' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-ink">{isAr ? 'طلبات المتجر' : 'Store Orders'}</h2>
                {orders.length === 0 ? (
                  <StatePanel kind="empty" title={isAr ? 'لا توجد طلبات واردة بعد' : 'No orders yet'} />
                ) : (
                  orders.map((order) => {
                    const waHref = buildWhatsappHref(
                      order.buyerPhone,
                      isAr ? `مرحباً ${order.buyerName}، بخصوص طلبك رقم #${order.orderNumber} من متجر ${order.storeName}` : `Hello ${order.buyerName}, regarding order #${order.orderNumber}`
                    );
                    return (
                      <SurfaceCard key={order.id} className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-edge">
                          <div>
                            <p className="text-sm font-extrabold font-mono text-ink">#{order.orderNumber}</p>
                            <p className="text-xs text-ink-muted">
                              {order.buyerName} · <span dir="ltr">{order.buyerPhone}</span> · {formatDateTime(order.createdAt, locale)}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-primary-text">
                            {getOrderStatusLabel(order.status, locale)}
                          </span>
                        </div>
                        <div className="space-y-1 text-xs text-ink-secondary">
                          {order.items.map((i, idx) => (
                            <p key={idx}>
                              {i.productName} × {i.quantity} — {formatYer(i.price * i.quantity, locale)}
                            </p>
                          ))}
                          {order.buyerAddress && <p>{isAr ? 'العنوان:' : 'Address:'} {order.buyerAddress}</p>}
                          {order.notes && <p>{isAr ? 'ملاحظات:' : 'Notes:'} {order.notes}</p>}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-edge">
                          <span className="text-sm font-extrabold tabular-nums text-ink">
                            {formatYer(order.totalAmount, locale)}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {order.status === 'pending' && (
                              <>
                                <Button variant="primary" size="sm" onClick={() => handleOrderStatus(order, 'accepted')}>
                                  {isAr ? 'قبول الطلب' : 'Accept'}
                                </Button>
                                <Button
                                  variant="danger"
                                  size="sm"
                                  onClick={() => {
                                    setRejectOrderTarget(order);
                                    setRejectReason('');
                                  }}
                                >
                                  {isAr ? 'رفض' : 'Reject'}
                                </Button>
                              </>
                            )}
                            {order.status === 'accepted' && (
                              <Button variant="secondary" size="sm" onClick={() => handleOrderStatus(order, 'preparing')}>
                                {isAr ? 'قيد التجهيز' : 'Preparing'}
                              </Button>
                            )}
                            {order.status === 'preparing' && (
                              <Button variant="secondary" size="sm" onClick={() => handleOrderStatus(order, 'shipped')}>
                                {isAr ? 'تم الشحن' : 'Shipped'}
                              </Button>
                            )}
                            {order.status === 'shipped' && (
                              <Button variant="primary" size="sm" onClick={() => handleOrderStatus(order, 'delivered')}>
                                {isAr ? 'مكتمل' : 'Delivered'}
                              </Button>
                            )}
                            {waHref && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#15803D] text-white text-xs font-semibold"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>{isAr ? 'تواصل مع المشتري' : 'WhatsApp'}</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </SurfaceCard>
                    );
                  })
                )}
              </div>
            )}

            {/* 6. SUBSCRIPTION */}
            {tab === 'subscription' && (
              <div className="space-y-6">
                {!store || !subscription ? (
                  <StatePanel
                    kind="empty"
                    title={isAr ? 'أنشئ متجرك لتفعيل الشهرين المجانيين' : 'Create a store to start your 2-month free trial'}
                    actionLabel={isAr ? 'إنشاء متجري' : 'Create Store'}
                    onAction={() => setTab('store')}
                  />
                ) : (
                  <SurfaceCard className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-bold text-ink">{isAr ? 'اشتراك المتجر' : 'Store Subscription'}</h2>
                        <p className="text-xs text-ink-muted">
                          {isAr
                            ? 'شهران مجاناً ثم 15,000 ر.ي شهرياً · لا توجد باقات سنوية أو تجديد تلقائي'
                            : '2 months free, then 15,000 YER/month · No annual plan or auto-renewal'}
                        </p>
                      </div>
                      <Button variant="primary" onClick={() => setTab('payments')}>
                        {isAr ? 'تجديد الاشتراك' : 'Renew Now'}
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-edge">
                      <div>
                        <p className="text-xs text-ink-muted">{isAr ? 'الحالة' : 'Status'}</p>
                        <p className="text-sm font-bold text-ink mt-1">{getSubscriptionStatusLabel(countdown.effectiveStatus, locale)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-ink-muted">{isAr ? 'البداية' : 'Start Date'}</p>
                        <p className="text-sm font-bold text-ink mt-1 tabular-nums">{formatTimestamp(subscription.startAt, locale)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-ink-muted">{isAr ? 'النهاية' : 'End Date'}</p>
                        <p className="text-sm font-bold text-ink mt-1 tabular-nums">{formatTimestamp(subscription.endAt, locale)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-ink-muted">{isAr ? 'العداد المتبقي' : 'Remaining'}</p>
                        <p className={`text-sm font-extrabold mt-1 tabular-nums ${countdown.isExpired ? 'text-[var(--state-danger)]' : 'text-primary-text'}`}>
                          {countdown.daysRemaining} {isAr ? 'يوم' : 'd'} · {countdown.hoursRemaining} {isAr ? 'ساعة' : 'h'}
                        </p>
                      </div>
                    </div>
                  </SurfaceCard>
                )}
              </div>
            )}

            {/* 7. PAYMENTS & TRANSFER PROOF */}
            {tab === 'payments' && (
              <div className="space-y-6">
                <SurfaceCard className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-ink">{isAr ? 'دفع وتجديد الاشتراك الشهري' : 'Submit Renewal Payment'}</h2>
                    <p className="text-xs text-ink-muted">
                      {isAr
                        ? `قيمة التجديد الشهري: ${formatYer(MONTHLY_SUBSCRIPTION_YER, 'ar')} — لا يتم تفعيل الاشتراك إلا بعد اعتماد مالك المنصة.`
                        : `Monthly renewal: ${formatYer(MONTHLY_SUBSCRIPTION_YER, 'en')} — Activated upon owner approval.`}
                    </p>
                  </div>

                  {paymentMethods.length === 0 ? (
                    <SemanticAlert
                      tone="info"
                      title={isAr ? 'وسائل التحويل قيد الإعداد' : 'Payment methods pending setup'}
                      description={
                        isAr
                          ? 'لم يقم مالك المنصة بتفعيل حسابات التحويل (كريمي / العمقي / بسيري) بعد.'
                          : 'The platform owner has not activated transfer accounts yet.'
                      }
                    />
                  ) : (
                    <form onSubmit={handleSubmitPayment} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {paymentMethods.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedMethodId(m.id)}
                            className={`text-start p-4 rounded-2xl border cursor-pointer transition-colors ${
                              selectedMethodId === m.id
                                ? 'bg-primary-soft border-primary'
                                : 'bg-canvas border-edge hover:border-edge-strong'
                            }`}
                          >
                            <p className="text-sm font-bold text-ink">{m.name}</p>
                            <p className="text-xs text-ink-secondary mt-1">{m.beneficiaryName || '—'}</p>
                            <p dir="ltr" className="text-xs font-mono text-primary-text mt-0.5">{m.accountNumber || '—'}</p>
                          </button>
                        ))}
                      </div>

                      <TextField
                        label={isAr ? 'رقم العملية / المرجع' : 'Reference Number'}
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value)}
                        required
                      />
                      <TextField
                        label={isAr ? 'ملاحظات إضافية (اختياري)' : 'Notes (optional)'}
                        value={paymentNotes}
                        onChange={(e) => setPaymentNotes(e.target.value)}
                      />

                      <div className="flex flex-wrap items-center gap-4">
                        <label className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-surface-subtle border border-edge text-sm font-semibold text-ink cursor-pointer hover:border-primary">
                          <Receipt className="w-4 h-4 text-primary-text" />
                          <span>{isAr ? 'إرفاق صورة إثبات الدفع' : 'Attach Transfer Proof'}</span>
                          <input type="file" accept="image/*" onChange={handlePickProof} className="hidden" />
                        </label>
                        {paymentProofImg && (
                          <img src={paymentProofImg} alt="Proof preview" className="w-16 h-16 rounded-xl object-cover border border-edge" />
                        )}
                      </div>

                      <Button type="submit" variant="primary" loading={submittingPayment}>
                        {isAr ? 'إرسال إثبات الدفع' : 'Submit Payment Proof'}
                      </Button>
                    </form>
                  )}
                </SurfaceCard>

                {/* Payment History */}
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-ink">{isAr ? 'سجل المدفوعات' : 'Payment History'}</h3>
                  {payments.length === 0 ? (
                    <StatePanel kind="empty" title={isAr ? 'لا توجد دفعات مسجلة بعد' : 'No payments submitted yet'} />
                  ) : (
                    payments.map((pay) => (
                      <SurfaceCard key={pay.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-ink">
                            {pay.methodName} · {formatYer(pay.amountYer, locale)}
                          </p>
                          <p className="text-xs text-ink-muted font-mono">
                            #{pay.referenceNumber} · {formatDateTime(pay.createdAt, locale)}
                          </p>
                          {pay.rejectionReason && (
                            <p className="text-xs text-[var(--state-danger)] mt-1">{pay.rejectionReason}</p>
                          )}
                        </div>
                        <span className="text-xs font-bold text-primary-text">
                          {getPaymentStatusLabel(pay.status, locale)}
                        </span>
                      </SurfaceCard>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === 'notifications' && <NotificationsPage onNavigate={onNavigate} />}
            {tab === 'account-settings' && <SettingsPage onNavigate={onNavigate} />}
          </>
        )}
      </div>

      {/* Confirm Delete Product */}
      <ConfirmDialog
        open={Boolean(deleteProdTarget)}
        title={isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
        message={
          isAr
            ? `هل أنت متأكد من حذف المنتج «${deleteProdTarget?.name}» وجميع صوره؟`
            : `Delete "${deleteProdTarget?.name}" and all its images?`
        }
        confirmLabel={isAr ? 'حذف' : 'Delete'}
        cancelLabel={isAr ? 'إلغاء' : 'Cancel'}
        onConfirm={handleDeleteProduct}
        onCancel={() => setDeleteProdTarget(null)}
      />

      {/* Reject Order Dialog */}
      <ConfirmDialog
        open={Boolean(rejectOrderTarget)}
        title={isAr ? 'رفض الطلب' : 'Reject Order'}
        message={isAr ? 'يرجى كتابة سبب رفض الطلب ليظهر للمشتري:' : 'Enter rejection reason:'}
        confirmLabel={isAr ? 'تأكيد الرفض' : 'Confirm Reject'}
        cancelLabel={isAr ? 'إلغاء' : 'Cancel'}
        onConfirm={async () => {
          if (rejectOrderTarget) {
            await handleOrderStatus(rejectOrderTarget, 'rejected', rejectReason);
          }
          setRejectOrderTarget(null);
        }}
        onCancel={() => setRejectOrderTarget(null)}
      >
        <TextField
          label={isAr ? 'سبب الرفض' : 'Reason'}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </ConfirmDialog>
    </div>
  );
}
