import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Globe,
  Lock,
  LogOut,
  Moon,
  Sun,
  Trash2,
} from 'lucide-react';
import { useBrandPreferences } from '@/src/context/BrandPreferencesContext';
import { useAuth } from '@/src/context/AuthContext';
import { ConfirmDialog, StatePanel, useToast } from '@/src/components/common/AppFeedback';
import {
  deleteNotificationItem,
  getUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/src/services/firestoreService';
import { formatDateTime } from '@/src/lib/formatters';
import { Button, SectionHeader, SurfaceCard, TextField } from '@/src/components/ui/Primitives';
import type { AppView, MerchantTab, NotificationRecord, OwnerTab } from '@/src/types/marketplace';

/* =========================================================================
   Personal Settings Page (Shared across Buyer, Merchant, Owner)
   ========================================================================= */
export function SettingsPage({
  onNavigate,
}: {
  onNavigate: (view: AppView) => void;
}) {
  const { locale, isDark, setLocale, setTheme, toggleLocale, toggleTheme } = useBrandPreferences();
  const isAr = locale === 'ar';
  const { profile, firebaseUser, updateOwnProfile, changeOwnPassword, logout } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(profile?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [saving, setSaving] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  useEffect(() => {
    setName(profile?.name ?? '');
    setPhone(profile?.phone ?? '');
  }, [profile?.name, profile?.phone]);

  if (!profile) {
    return (
      <StatePanel
        kind="unauthorized"
        title={isAr ? 'يرجى تسجيل الدخول' : 'Sign In Required'}
        description={isAr ? 'سجّل دخولك لتعديل إعدادات حسابك الشخصي.' : 'Sign in to manage account settings.'}
        actionLabel={isAr ? 'تسجيل الدخول' : 'Sign In'}
        onAction={() => onNavigate({ name: 'auth', mode: 'login' })}
      />
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showToast(isAr ? 'الاسم قصير جداً' : 'Name is too short', 'warning');
      return;
    }
    setSaving(true);
    try {
      await updateOwnProfile({
        name,
        phone,
        preferredLanguage: locale,
        preferredTheme: isDark ? 'dark' : 'light',
      });
      showToast(isAr ? 'تم حفظ التعديلات بنجاح' : 'Settings saved successfully', 'success');
    } catch {
      showToast(isAr ? 'تعذّر حفظ التعديلات' : 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast(isAr ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' : 'Password must be at least 6 characters', 'warning');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast(isAr ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match', 'warning');
      return;
    }
    setChangingPwd(true);
    try {
      await changeOwnPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      showToast(isAr ? 'تم تغيير كلمة المرور بنجاح' : 'Password updated', 'success');
    } catch {
      showToast(
        isAr
          ? 'قد يتطلب تغيير كلمة المرور إعادة تسجيل الدخول مؤخراً أو أن الحساب مرتبط بـ Google.'
          : 'Recent sign-in may be required, or this account uses Google Sign-In.',
        'warning'
      );
    } finally {
      setChangingPwd(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast(isAr ? 'تم تسجيل الخروج بأمان' : 'Signed out safely', 'info');
    onNavigate({ name: 'home' });
  };

  const roleLabel =
    profile.role === 'owner'
      ? isAr
        ? 'مالك المنصة'
        : 'Platform Owner'
      : profile.role === 'merchant'
      ? isAr
        ? 'تاجر'
        : 'Merchant'
      : isAr
      ? 'مشتري'
      : 'Buyer';

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <SectionHeader
        title={isAr ? 'الإعدادات الشخصية' : 'Account Settings'}
        description={
          isAr
            ? `البريد الإلكتروني: ${profile.email} · الصلاحية الحالية: ${roleLabel}`
            : `Email: ${profile.email} · Role: ${roleLabel}`
        }
      />

      {/* Profile Data */}
      <SurfaceCard>
        <form onSubmit={handleSaveProfile} className="space-y-5">
          <h3 className="text-lg font-bold text-ink">
            {isAr ? 'البيانات الشخصية' : 'Personal Profile'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField
              label={isAr ? 'الاسم الكامل' : 'Full Name'}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <TextField
              label={isAr ? 'رقم الهاتف' : 'Phone Number'}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
              dir="ltr"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" loading={saving}>
              {isAr ? 'حفظ التعديلات' : 'Save Changes'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setName(profile.name);
                setPhone(profile.phone ?? '');
              }}
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </Button>
          </div>
        </form>
      </SurfaceCard>

      {/* Appearance & Language */}
      <SurfaceCard className="space-y-5">
        <h3 className="text-lg font-bold text-ink">
          {isAr ? 'المظهر واللغة' : 'Appearance & Language'}
        </h3>
        <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-edge">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-ink">
              {isAr ? 'الوضع الليلي والنهاري' : 'Light / Dark Mode'}
            </p>
            <p className="text-xs text-ink-muted">
              {isAr
                ? `الوضع الحالي: ${isDark ? 'الليلي' : 'النهاري'}`
                : `Active: ${isDark ? 'Dark' : 'Light'}`}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              toggleTheme();
              setTheme(isDark ? 'light' : 'dark');
            }}
            startIcon={isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          >
            {isDark ? (isAr ? 'التحويل للنهاري' : 'Switch to Light') : isAr ? 'التحويل لليلي' : 'Switch to Dark'}
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 py-2">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-ink">
              {isAr ? 'لغة التطبيق والاتجاه' : 'Language & Direction'}
            </p>
            <p className="text-xs text-ink-muted">
              {isAr ? 'العربية (RTL) / English (LTR)' : 'Arabic (RTL) / English (LTR)'}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              toggleLocale();
              setLocale(isAr ? 'en' : 'ar');
            }}
            startIcon={<Globe className="w-4 h-4" />}
          >
            {isAr ? 'English (LTR)' : 'العربية (RTL)'}
          </Button>
        </div>
      </SurfaceCard>

      {/* Password Change */}
      {firebaseUser?.providerData?.some((p) => p.providerId === 'password') && (
        <SurfaceCard>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <h3 className="text-lg font-bold text-ink flex items-center gap-2">
              <Lock className="w-4 h-4 text-primary-text" />
              {isAr ? 'تغيير كلمة المرور' : 'Change Password'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextField
                label={isAr ? 'كلمة المرور الجديدة' : 'New Password'}
                type="password"
                dir="ltr"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <TextField
                label={isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                type="password"
                dir="ltr"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <Button type="submit" variant="outline" loading={changingPwd}>
              {isAr ? 'تحديث كلمة المرور' : 'Update Password'}
            </Button>
          </form>
        </SurfaceCard>
      )}

      {/* Logout */}
      <SurfaceCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-ink">{isAr ? 'تسجيل الخروج' : 'Sign Out'}</p>
          <p className="text-xs text-ink-muted">
            {isAr ? 'إنهاء الجلسة الحالية بأمان من هذا الجهاز.' : 'Securely end your session.'}
          </p>
        </div>
        <Button
          variant="danger"
          size="sm"
          startIcon={<LogOut className="w-4 h-4" />}
          onClick={handleLogout}
        >
          {isAr ? 'تسجيل الخروج' : 'Sign Out'}
        </Button>
      </SurfaceCard>
    </div>
  );
}

/* =========================================================================
   Notifications Center (Role-Scoped)
   ========================================================================= */
export function NotificationsPage({
  onNavigate,
}: {
  onNavigate: (view: AppView) => void;
}) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';
  const { firebaseUser, isOwner } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<NotificationRecord | null>(null);

  const load = useCallback(async () => {
    if (!firebaseUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const list = await getUserNotifications(firebaseUser.uid, isOwner);
      setItems(list);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, isOwner]);

  useEffect(() => {
    load();
  }, [load]);

  if (!firebaseUser) {
    return (
      <StatePanel
        kind="unauthorized"
        title={isAr ? 'سجّل الدخول لعرض الإشعارات' : 'Sign in for notifications'}
        actionLabel={isAr ? 'تسجيل الدخول' : 'Sign In'}
        onAction={() => onNavigate({ name: 'auth', mode: 'login' })}
      />
    );
  }

  const handleOpen = async (item: NotificationRecord) => {
    if (!item.isRead) {
      await markNotificationRead(item.id).catch(() => {});
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      );
    }
    if (item.targetView?.startsWith('merchant:')) {
      onNavigate({ name: 'merchant', tab: item.targetView.split(':')[1] as MerchantTab });
    } else if (item.targetView?.startsWith('owner:') && isOwner) {
      onNavigate({ name: 'owner', tab: item.targetView.split(':')[1] as OwnerTab });
    } else if (item.targetView === 'orders') {
      onNavigate({ name: 'orders' });
    }
  };

  const handleMarkAll = async () => {
    const unreadIds = items.filter((n) => !n.isRead).map((n) => n.id);
    if (unreadIds.length === 0) return;
    await markAllNotificationsRead(unreadIds);
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    showToast(isAr ? 'تم تحديد جميع الإشعارات كمقروءة' : 'All marked as read', 'success');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteNotificationItem(deleteTarget.id);
      setItems((prev) => prev.filter((n) => n.id !== deleteTarget.id));
      showToast(isAr ? 'تم حذف الإشعار' : 'Notification deleted', 'success');
    } catch {
      showToast(isAr ? 'تعذّر حذف الإشعار' : 'Failed to delete', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeader
          title={isAr ? 'مركز الإشعارات' : 'Notifications Center'}
          description={
            isAr
              ? 'جميع التنبيهات المتعلقة بحسابك والطلبات والاشتراكات.'
              : 'Live alerts for orders, subscriptions, and approvals.'
          }
        />
        {items.some((n) => !n.isRead) && (
          <Button
            variant="secondary"
            size="sm"
            startIcon={<CheckCheck className="w-4 h-4" />}
            onClick={handleMarkAll}
          >
            {isAr ? 'تحديد الكل كمقروء' : 'Mark all read'}
          </Button>
        )}
      </div>

      {loading ? (
        <StatePanel kind="loading" title={isAr ? 'جاري تحميل الإشعارات...' : 'Loading notifications...'} />
      ) : error ? (
        <StatePanel
          kind="error"
          title={isAr ? 'تعذّر تحميل الإشعارات' : 'Failed to load notifications'}
          actionLabel={isAr ? 'إعادة المحاولة' : 'Retry'}
          onAction={load}
        />
      ) : items.length === 0 ? (
        <StatePanel
          kind="empty"
          title={isAr ? 'لا توجد إشعارات حالياً' : 'No notifications yet'}
          description={
            isAr
              ? 'ستظهر هنا تنبيهات الطلبات والاشتراكات وحالة المدفوعات فور حدوثها.'
              : 'Order, subscription, and payment alerts will appear here.'
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 flex items-start justify-between gap-4 transition-colors ${
                item.isRead
                  ? 'bg-surface border-edge'
                  : 'bg-primary-soft/60 border-primary-soft-border'
              }`}
            >
              <button
                type="button"
                onClick={() => handleOpen(item)}
                className="flex items-start gap-3 text-start flex-1 min-w-0 cursor-pointer"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    item.isRead
                      ? 'bg-surface-subtle text-ink-muted'
                      : 'bg-primary text-on-brand'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-ink">{item.title}</p>
                  <p className="text-xs text-ink-secondary leading-relaxed">{item.body}</p>
                  <p className="text-[11px] text-ink-muted tabular-nums">
                    {formatDateTime(item.createdAt, locale)}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(item)}
                aria-label={isAr ? 'حذف الإشعار' : 'Delete notification'}
                className="p-2 rounded-xl text-ink-muted hover:text-[var(--state-danger)] hover:bg-surface-subtle shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
        message={
          isAr ? 'هل أنت متأكد من حذف هذا الإشعار؟' : 'Are you sure you want to delete this notification?'
        }
        confirmLabel={isAr ? 'حذف' : 'Delete'}
        cancelLabel={isAr ? 'إلغاء' : 'Cancel'}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
