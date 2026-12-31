import React, { useEffect, useMemo, useState } from 'react';
import {
  Image as ImageIcon,
  ShoppingCart,
  Store,
  Trash2,
} from 'lucide-react';
import { useBrandPreferences } from '@/src/context/BrandPreferencesContext';
import { useAuth } from '@/src/context/AuthContext';
import { ConfirmDialog, StatePanel, useToast } from '@/src/components/common/AppFeedback';
import {
  cancelBuyerOrder,
  getBuyerOrders,
  placeMultiStoreOrders,
  removeCartItem,
  updateCartItemQty,
} from '@/src/services/firestoreService';
import {
  formatDateTime,
  formatYer,
  getOrderStatusLabel,
} from '@/src/lib/formatters';
import { isSafeImageSrc } from '@/src/lib/imageUtils';
import { Button, SectionHeader, SemanticAlert, SurfaceCard, TextField } from '@/src/components/ui/Primitives';
import type { AppView, CartItemRecord, OrderRecord } from '@/src/types/marketplace';

/* =========================================================================
   Cart Page
   ========================================================================= */
export function CartPage({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';
  const { firebaseUser, cartItems } = useAuth();
  const { showToast } = useToast();
  const [deleteTarget, setDeleteTarget] = useState<CartItemRecord | null>(null);

  if (!firebaseUser) {
    return (
      <StatePanel
        kind="unauthorized"
        title={isAr ? 'سجّل الدخول لعرض السلة' : 'Sign in to view your cart'}
        actionLabel={isAr ? 'تسجيل الدخول' : 'Sign In'}
        onAction={() => onNavigate({ name: 'auth', mode: 'login' })}
      />
    );
  }

  const total = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const storeCount = new Set(cartItems.map((i) => i.storeId)).size;

  const handleQty = async (item: CartItemRecord, next: number) => {
    try {
      await updateCartItemQty(firebaseUser.uid, item.productId, next);
    } catch {
      showToast(isAr ? 'تعذّر تحديث الكمية' : 'Failed to update quantity', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await removeCartItem(firebaseUser.uid, deleteTarget.productId);
      showToast(isAr ? 'تم حذف المنتج من السلة' : 'Removed from cart', 'info');
    } catch {
      showToast(isAr ? 'تعذّر حذف المنتج' : 'Failed to remove item', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <SectionHeader
        title={isAr ? 'سلة المشتريات' : 'Shopping Cart'}
        description={
          cartItems.length > 0
            ? isAr
              ? `${cartItems.length} منتجات من ${storeCount} متجر`
              : `${cartItems.length} items across ${storeCount} store(s)`
            : undefined
        }
      />

      {cartItems.length === 0 ? (
        <StatePanel
          kind="empty"
          title={isAr ? 'سلة المشتريات فارغة' : 'Your cart is empty'}
          description={
            isAr
              ? 'أضف منتجات حقيقية من المتاجر المنشورة لتظهر هنا.'
              : 'Add products from published stores to see them here.'
          }
          actionLabel={isAr ? 'متابعة التسوق' : 'Continue Shopping'}
          onAction={() => onNavigate({ name: 'products' })}
        />
      ) : (
        <div className="space-y-4">
          {storeCount > 1 && (
            <SemanticAlert
              tone="info"
              title={isAr ? 'طلبات منفصلة لكل متجر' : 'Separate orders per store'}
              description={
                isAr
                  ? 'عند تأكيد الطلب سيتم تقسيم السلة تلقائياً إلى طلب مستقل لكل متجر لحفظ خصوصية كل تاجر.'
                  : 'Your cart will automatically split into one independent order per store upon confirmation.'
              }
            />
          )}

          <div className="space-y-3">
            {cartItems.map((item) => (
              <SurfaceCard key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'product', productId: item.productId })}
                  className="w-20 h-20 rounded-2xl bg-surface-subtle overflow-hidden flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {isSafeImageSrc(item.imageUrl) ? (
                    <img src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-ink-muted" />
                  )}
                </button>
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs text-ink-muted flex items-center gap-1">
                    <Store className="w-3.5 h-3.5" />
                    <span>{item.storeName}</span>
                  </p>
                  <h3 className="text-sm font-bold text-ink truncate">{item.productName}</h3>
                  <p className="text-sm font-extrabold text-[#C81E1E] dark:text-[#F87171] tabular-nums">
                    {formatYer(item.price, locale)}
                  </p>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <div className="inline-flex items-center gap-2 bg-surface-subtle border border-edge rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => handleQty(item, Math.max(1, item.quantity - 1))}
                      aria-label={isAr ? 'تقليل الكمية' : 'Decrease quantity'}
                      className="w-8 h-8 rounded-lg bg-surface text-ink font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => handleQty(item, item.quantity + 1)}
                      aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                      className="w-8 h-8 rounded-lg bg-surface text-ink font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={isAr ? 'حذف' : 'Delete'}
                    className="p-2 rounded-xl text-ink-muted hover:text-[var(--state-danger)] hover:bg-surface-subtle cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </SurfaceCard>
            ))}
          </div>

          <SurfaceCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-ink-muted">{isAr ? 'الإجمالي الكلي' : 'Grand Total'}</p>
              <p className="text-2xl font-extrabold text-ink tabular-nums">
                {formatYer(total, locale)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="ghost" onClick={() => onNavigate({ name: 'products' })}>
                {isAr ? 'متابعة التسوق' : 'Continue Shopping'}
              </Button>
              <Button
                variant="primary"
                size="lg"
                startIcon={<ShoppingCart className="w-4 h-4" />}
                onClick={() => onNavigate({ name: 'checkout' })}
              >
                {isAr ? 'إتمام الطلب' : 'Proceed to Checkout'}
              </Button>
            </div>
          </SurfaceCard>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
        message={
          isAr
            ? 'هل أنت متأكد من حذف هذا المنتج من السلة؟'
            : 'Remove this item from your cart?'
        }
        confirmLabel={isAr ? 'حذف' : 'Delete'}
        cancelLabel={isAr ? 'إلغاء' : 'Cancel'}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

/* =========================================================================
   Checkout Page (Multi-Store Automatic Order Split)
   ========================================================================= */
export function CheckoutPage({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';
  const { firebaseUser, profile, cartItems } = useAuth();
  const { showToast } = useToast();

  const [buyerName, setBuyerName] = useState(profile?.name ?? '');
  const [buyerPhone, setBuyerPhone] = useState(profile?.phone ?? '');
  const [buyerAddress, setBuyerAddress] = useState('');
  const [contactMethod, setContactMethod] = useState(isAr ? 'واتساب أو اتصال' : 'WhatsApp or Call');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const groupedByStore = useMemo(() => {
    const map = new Map<string, { storeName: string; items: CartItemRecord[]; subtotal: number }>();
    for (const item of cartItems) {
      const existing = map.get(item.storeId) ?? { storeName: item.storeName, items: [], subtotal: 0 };
      existing.items.push(item);
      existing.subtotal += item.price * item.quantity;
      map.set(item.storeId, existing);
    }
    return Array.from(map.entries());
  }, [cartItems]);

  if (!firebaseUser || cartItems.length === 0) {
    return (
      <StatePanel
        kind="empty"
        title={isAr ? 'لا توجد عناصر لإتمام الطلب' : 'No items to check out'}
        actionLabel={isAr ? 'العودة للسلة' : 'Back to Cart'}
        onAction={() => onNavigate({ name: 'cart' })}
      />
    );
  }

  if (profile?.status === 'suspended') {
    return (
      <StatePanel
        kind="unauthorized"
        title={isAr ? 'تم تعليق الحساب مؤقتاً' : 'Account Suspended'}
        description={
          isAr
            ? 'لا يمكن إنشاء طلبات جديدة أثناء تعليق الحساب. تم الاحتفاظ بجميع بياناتك دون حذف.'
            : 'New orders cannot be placed while your account is suspended.'
        }
        actionLabel={isAr ? 'العودة للسلة' : 'Back to Cart'}
        onAction={() => onNavigate({ name: 'cart' })}
      />
    );
  }

  const grandTotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (buyerName.trim().length < 2 || buyerPhone.trim().length < 5) {
      setErrorMsg(
        isAr ? 'يرجى إدخال الاسم ورقم الهاتف بشكل صحيح.' : 'Please enter valid name and phone.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const orders = await placeMultiStoreOrders({
        buyerId: firebaseUser.uid,
        buyerName,
        buyerPhone,
        buyerAddress,
        contactMethod,
        notes,
        cartItems,
      });
      showToast(
        isAr
          ? `تم إنشاء ${orders.length} طلب بنجاح وإشعار التجار`
          : `${orders.length} order(s) confirmed and merchants notified`,
        'success'
      );
      onNavigate({ name: 'orders' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.startsWith('UNAVAILABLE_PRODUCT:')) {
        const name = msg.split(':')[1];
        setErrorMsg(
          isAr
            ? `المنتج «${name}» لم يعد متوفراً حالياً. عد إلى السلة لحذفه.`
            : `Product "${name}" is no longer available. Please remove it from cart.`
        );
      } else {
        setErrorMsg(isAr ? 'تعذّر حفظ الطلب. حاول مرة أخرى.' : 'Could not save order.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleConfirmOrder} className="space-y-6 max-w-4xl mx-auto">
      <SectionHeader
        title={isAr ? 'إتمام الطلب' : 'Confirm Order'}
        description={
          isAr
            ? 'أدخل بيانات التواصل اللازمة ليصل طلبك مباشرة إلى التاجر.'
            : 'Provide your contact info so each merchant receives your order.'
        }
      />

      {errorMsg && (
        <SemanticAlert tone="danger" title={isAr ? 'تنبيه' : 'Notice'} description={errorMsg} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard className="lg:col-span-7 space-y-4">
          <h3 className="text-lg font-bold text-ink">{isAr ? 'بيانات المشتري' : 'Buyer Details'}</h3>
          <TextField
            label={isAr ? 'الاسم الكامل' : 'Full Name'}
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            required
          />
          <TextField
            label={isAr ? 'رقم الهاتف' : 'Phone Number'}
            value={buyerPhone}
            onChange={(e) => setBuyerPhone(e.target.value)}
            dir="ltr"
            type="tel"
            required
          />
          <TextField
            label={isAr ? 'العنوان أو المدينة (اختياري)' : 'Address / City'}
            value={buyerAddress}
            onChange={(e) => setBuyerAddress(e.target.value)}
          />
          <TextField
            label={isAr ? 'وسيلة التواصل المفضلة' : 'Preferred Contact Method'}
            value={contactMethod}
            onChange={(e) => setContactMethod(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-ink">{isAr ? 'ملاحظات الطلب' : 'Order Notes'}</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl bg-surface text-ink border border-edge p-3 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-5 space-y-4 h-fit">
          <h3 className="text-lg font-bold text-ink">{isAr ? 'ملخص الطلب' : 'Order Summary'}</h3>
          <div className="space-y-4 divide-y divide-edge">
            {groupedByStore.map(([storeId, group]) => (
              <div key={storeId} className="pt-3 first:pt-0 space-y-2">
                <p className="text-sm font-bold text-primary-text flex items-center gap-1.5">
                  <Store className="w-4 h-4" />
                  <span>{group.storeName}</span>
                </p>
                {group.items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-2 text-xs text-ink-secondary">
                    <span className="truncate">
                      {item.productName} × {item.quantity}
                    </span>
                    <span className="font-mono tabular-nums shrink-0">
                      {formatYer(item.price * item.quantity, locale)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between text-xs font-bold text-ink pt-1">
                  <span>{isAr ? 'مجموع المتجر' : 'Store Subtotal'}</span>
                  <span className="tabular-nums">{formatYer(group.subtotal, locale)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-edge flex justify-between items-center">
            <span className="text-sm font-bold text-ink">{isAr ? 'الإجمالي الكلي' : 'Total'}</span>
            <span className="text-xl font-extrabold text-[#C81E1E] dark:text-[#F87171] tabular-nums">
              {formatYer(grandTotal, locale)}
            </span>
          </div>

          <div className="space-y-2 pt-2">
            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
              {isAr ? 'تأكيد الطلب' : 'Confirm Order'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => onNavigate({ name: 'cart' })}
            >
              {isAr ? 'تعديل الطلب (العودة للسلة)' : 'Modify Order'}
            </Button>
          </div>
        </SurfaceCard>
      </div>
    </form>
  );
}

/* =========================================================================
   Favorites Page
   ========================================================================= */
export function FavoritesPage({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';
  const { firebaseUser, favorites } = useAuth();

  if (!firebaseUser) {
    return (
      <StatePanel
        kind="unauthorized"
        title={isAr ? 'سجّل الدخول لعرض المفضلة' : 'Sign in to view favorites'}
        actionLabel={isAr ? 'تسجيل الدخول' : 'Sign In'}
        onAction={() => onNavigate({ name: 'auth', mode: 'login' })}
      />
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isAr ? 'المفضلة' : 'Saved Favorites'}
        description={
          isAr ? 'المنتجات التي قمت بحفظها للرجوع إليها لاحقاً.' : 'Products saved for later.'
        }
      />
      {favorites.length === 0 ? (
        <StatePanel
          kind="empty"
          title={isAr ? 'قائمة المفضلة فارغة' : 'No saved items yet'}
          actionLabel={isAr ? 'تصفّح المنتجات' : 'Browse Products'}
          onAction={() => onNavigate({ name: 'products' })}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {favorites.map((fav) => (
            <button
              key={fav.id}
              type="button"
              onClick={() => onNavigate({ name: 'product', productId: fav.productId })}
              className="bg-surface border border-edge rounded-2xl overflow-hidden text-start hover:border-primary-soft-border cursor-pointer transition-all"
            >
              <div className="aspect-[4/3] bg-surface-subtle flex items-center justify-center overflow-hidden">
                {isSafeImageSrc(fav.imageUrl) ? (
                  <img src={fav.imageUrl} alt={fav.productName} className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-7 h-7 text-ink-muted" />
                )}
              </div>
              <div className="p-3.5 space-y-1">
                <p className="text-sm font-bold text-ink truncate">{fav.productName}</p>
                <p className="text-sm font-extrabold text-[#C81E1E] dark:text-[#F87171] tabular-nums">
                  {formatYer(fav.price, locale)}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   Buyer Orders History Page
   ========================================================================= */
export function BuyerOrdersPage({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';
  const { firebaseUser } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (!firebaseUser) {
      setLoading(false);
      return;
    }
    getBuyerOrders(firebaseUser.uid)
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  if (!firebaseUser) {
    return (
      <StatePanel
        kind="unauthorized"
        title={isAr ? 'سجّل الدخول لعرض طلباتك' : 'Sign in to view orders'}
        actionLabel={isAr ? 'تسجيل الدخول' : 'Sign In'}
        onAction={() => onNavigate({ name: 'auth', mode: 'login' })}
      />
    );
  }

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelBuyerOrder(cancelTarget.id);
      setOrders((prev) =>
        prev.map((o) => (o.id === cancelTarget.id ? { ...o, status: 'cancelled' } : o))
      );
      showToast(isAr ? 'تم إلغاء الطلب' : 'Order cancelled', 'info');
    } catch {
      showToast(isAr ? 'تعذّر إلغاء الطلب' : 'Failed to cancel order', 'error');
    } finally {
      setCancelTarget(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <SectionHeader
        title={isAr ? 'طلباتي' : 'My Orders'}
        description={isAr ? 'متابعة حالة طلباتك لدى جميع المتاجر.' : 'Track order status across stores.'}
      />

      {loading ? (
        <StatePanel kind="loading" title={isAr ? 'جاري تحميل الطلبات...' : 'Loading orders...'} />
      ) : orders.length === 0 ? (
        <StatePanel
          kind="empty"
          title={isAr ? 'لم تقم بأي طلب بعد' : 'No orders placed yet'}
          actionLabel={isAr ? 'ابدأ التسوق' : 'Start Shopping'}
          onAction={() => onNavigate({ name: 'products' })}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <SurfaceCard key={order.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-edge">
                <div>
                  <p className="text-sm font-extrabold text-ink font-mono">#{order.orderNumber}</p>
                  <p className="text-xs text-ink-muted">
                    {order.storeName} · {formatDateTime(order.createdAt, locale)}
                  </p>
                </div>
                <span className="text-xs font-bold text-primary-text">
                  {getOrderStatusLabel(order.status, locale)}
                </span>
              </div>
              <div className="space-y-1.5">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-xs text-ink-secondary">
                    <span>
                      {item.productName} × {item.quantity}
                    </span>
                    <span className="tabular-nums font-mono">
                      {formatYer(item.price * item.quantity, locale)}
                    </span>
                  </div>
                ))}
              </div>
              {order.rejectionReason && (
                <SemanticAlert
                  tone="danger"
                  title={isAr ? 'سبب الرفض' : 'Rejection Reason'}
                  description={order.rejectionReason}
                />
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-edge">
                <span className="text-sm font-extrabold text-ink tabular-nums">
                  {formatYer(order.totalAmount, locale)}
                </span>
                {order.status === 'pending' && (
                  <Button variant="danger" size="sm" onClick={() => setCancelTarget(order)}>
                    {isAr ? 'إلغاء الطلب' : 'Cancel Order'}
                  </Button>
                )}
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={isAr ? 'تأكيد إلغاء الطلب' : 'Confirm Cancellation'}
        message={isAr ? 'هل تريد بالتأكيد إلغاء هذا الطلب؟' : 'Are you sure you want to cancel this order?'}
        confirmLabel={isAr ? 'إلغاء الطلب' : 'Cancel Order'}
        cancelLabel={isAr ? 'تراجع' : 'Keep'}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
