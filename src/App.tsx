import { useEffect, useState } from 'react';
import {
  Bell,
  Globe,
  Heart,
  Home,
  LayoutDashboard,
  LayoutGrid,
  Moon,
  ShieldCheck,
  ShoppingCart,
  Store,
  Sun,
  User,
} from 'lucide-react';
import {
  BrandPreferencesProvider,
  useBrandPreferences,
} from '@/src/context/BrandPreferencesContext';
import { AuthProvider, useAuth } from '@/src/context/AuthContext';
import { ErrorBoundary, StatePanel, ToastProvider } from '@/src/components/common/AppFeedback';
import { SamrandaMark } from '@/src/components/brand/SamrandaLogo';
import { Button, IconButton } from '@/src/components/ui/Primitives';
import { BRAND_INFO } from '@/src/design-system/tokens';
import {
  HomePage,
  ProductDetailPage,
  ProductsPage,
  StoreDetailPage,
  StoresPage,
} from '@/src/pages/StorefrontPages';
import {
  BuyerOrdersPage,
  CartPage,
  CheckoutPage,
  FavoritesPage,
} from '@/src/pages/CartCheckoutOrdersPages';
import { AuthPage } from '@/src/pages/AuthPage';
import { NotificationsPage, SettingsPage } from '@/src/pages/SettingsAndNotificationsPages';
import { MerchantDashboard } from '@/src/pages/MerchantDashboard';
import { OwnerDashboard } from '@/src/pages/OwnerDashboard';
import type { AppView, MerchantTab, OwnerTab } from '@/src/types/marketplace';

function parseHashToView(): AppView {
  if (typeof window === 'undefined') return { name: 'home' };
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw || raw === 'home') return { name: 'home' };
  if (raw === 'stores') return { name: 'stores' };
  if (raw === 'products') return { name: 'products' };
  if (raw.startsWith('store/')) return { name: 'store', storeId: raw.slice(6) };
  if (raw.startsWith('product/')) return { name: 'product', productId: raw.slice(8) };
  if (raw === 'cart') return { name: 'cart' };
  if (raw === 'checkout') return { name: 'checkout' };
  if (raw === 'favorites') return { name: 'favorites' };
  if (raw === 'orders') return { name: 'orders' };
  if (raw === 'login') return { name: 'auth', mode: 'login' };
  if (raw === 'register') return { name: 'auth', mode: 'register' };
  if (raw === 'settings') return { name: 'settings' };
  if (raw === 'notifications') return { name: 'notifications' };
  if (raw === 'merchant' || raw.startsWith('merchant/')) {
    const tab = (raw.split('/')[1] || 'overview') as MerchantTab;
    return { name: 'merchant', tab };
  }
  if (raw === 'owner' || raw.startsWith('owner/')) {
    const tab = (raw.split('/')[1] || 'overview') as OwnerTab;
    return { name: 'owner', tab };
  }
  return { name: 'home' };
}

function viewToHash(view: AppView): string {
  switch (view.name) {
    case 'home':
      return '#/home';
    case 'stores':
      return '#/stores';
    case 'products':
      return '#/products';
    case 'store':
      return `#/store/${view.storeId}`;
    case 'product':
      return `#/product/${view.productId}`;
    case 'cart':
      return '#/cart';
    case 'checkout':
      return '#/checkout';
    case 'favorites':
      return '#/favorites';
    case 'orders':
      return '#/orders';
    case 'auth':
      return `#/${view.mode === 'register' ? 'register' : 'login'}`;
    case 'settings':
      return '#/settings';
    case 'notifications':
      return '#/notifications';
    case 'merchant':
      return `#/merchant/${view.tab ?? 'overview'}`;
    case 'owner':
      return `#/owner/${view.tab ?? 'overview'}`;
  }
}

function SamrandaAppShell() {
  const { locale, isDark, toggleLocale, toggleTheme } = useBrandPreferences();
  const isAr = locale === 'ar';
  const {
    firebaseUser,
    profile,
    authReady,
    isOwner,
    isMerchant,
    cartCount,
    unreadNotifications,
    connectionOk,
  } = useAuth();

  const [view, setView] = useState<AppView>(parseHashToView);
  const [historyStack, setHistoryStack] = useState<AppView[]>([]);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const navigate = (next: AppView) => {
    setMoreMenuOpen(false);
    setHistoryStack((prev) => [...prev.slice(-15), view]);
    setView(next);
    if (typeof window !== 'undefined') {
      window.location.hash = viewToHash(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const goBack = () => {
    const previous = historyStack[historyStack.length - 1];
    if (previous) {
      setHistoryStack((prev) => prev.slice(0, -1));
      setView(previous);
      window.location.hash = viewToHash(previous);
    } else {
      navigate({ name: 'home' });
    }
  };

  useEffect(() => {
    const onHash = () => setView(parseHashToView());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const primaryAccountAction = () => {
    if (!firebaseUser) {
      navigate({ name: 'auth', mode: 'login' });
      return;
    }
    if (isOwner) {
      navigate({ name: 'owner', tab: 'overview' });
    } else if (isMerchant) {
      navigate({ name: 'merchant', tab: 'overview' });
    } else {
      navigate({ name: 'settings' });
    }
  };

  const renderMainContent = () => {
    if (!authReady && (view.name === 'merchant' || view.name === 'owner' || view.name === 'settings')) {
      return <StatePanel kind="loading" title={isAr ? 'جاري التحقق من الجلسة...' : 'Checking session...'} />;
    }

    switch (view.name) {
      case 'home':
        return <HomePage onNavigate={navigate} />;
      case 'stores':
        return <StoresPage onNavigate={navigate} />;
      case 'products':
        return (
          <ProductsPage
            initialCategory={view.category}
            initialQuery={view.query}
            onNavigate={navigate}
          />
        );
      case 'store':
        return <StoreDetailPage storeId={view.storeId} onNavigate={navigate} />;
      case 'product':
        return <ProductDetailPage productId={view.productId} onNavigate={navigate} />;
      case 'cart':
        return <CartPage onNavigate={navigate} />;
      case 'checkout':
        return <CheckoutPage onNavigate={navigate} />;
      case 'favorites':
        return <FavoritesPage onNavigate={navigate} />;
      case 'orders':
        return <BuyerOrdersPage onNavigate={navigate} />;
      case 'auth':
        return <AuthPage initialMode={view.mode} onNavigate={navigate} onBack={goBack} />;
      case 'settings':
        return <SettingsPage onNavigate={navigate} />;
      case 'notifications':
        return <NotificationsPage onNavigate={navigate} />;
      case 'merchant':
        return <MerchantDashboard initialTab={view.tab} onNavigate={navigate} />;
      case 'owner':
        return <OwnerDashboard initialTab={view.tab} onNavigate={navigate} />;
    }
  };

  const mobileNav = [
    { id: 'stores', label: isAr ? 'المتاجر' : 'Stores', icon: Store, target: { name: 'stores' } as AppView },
    { id: 'favorites', label: isAr ? 'المفضلة' : 'Saved', icon: Heart, target: { name: 'favorites' } as AppView },
    { id: 'home', label: isAr ? 'الرئيسية' : 'Home', icon: Home, target: { name: 'home' } as AppView, center: true },
    { id: 'notifications', label: isAr ? 'الإشعارات' : 'Alerts', icon: Bell, target: { name: 'notifications' } as AppView, badge: unreadNotifications },
    { id: 'more', label: isAr ? 'المزيد' : 'More', icon: LayoutGrid },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col pb-20 lg:pb-0">
      {/* Top Navigation Bar (Strict clean header matching reference brand) */}
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-edge">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Mark + Title */}
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SamrandaMark size={34} />
            <span className="font-display font-extrabold text-lg tracking-tight text-primary-text dark:text-white whitespace-nowrap">
              {isAr ? BRAND_INFO.nameAr : BRAND_INFO.nameEn}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label={isAr ? 'التنقل الرئيسي' : 'Main Navigation'}
            className="hidden md:flex items-center gap-6 text-sm font-semibold text-ink-secondary"
          >
            <button
              type="button"
              onClick={() => navigate({ name: 'home' })}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${view.name === 'home' ? 'text-primary-text font-bold' : 'hover:text-ink'}`}
            >
              {isAr ? 'الرئيسية' : 'Home'}
            </button>
            <button
              type="button"
              onClick={() => navigate({ name: 'stores' })}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${view.name === 'stores' ? 'text-primary-text font-bold' : 'hover:text-ink'}`}
            >
              {isAr ? 'المتاجر' : 'Stores'}
            </button>
            <button
              type="button"
              onClick={() => navigate({ name: 'products' })}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${view.name === 'products' ? 'text-primary-text font-bold' : 'hover:text-ink'}`}
            >
              {isAr ? 'المنتجات' : 'Products'}
            </button>
            <button
              type="button"
              onClick={() => navigate({ name: 'favorites' })}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${view.name === 'favorites' ? 'text-primary-text font-bold' : 'hover:text-ink'}`}
            >
              {isAr ? 'المفضلة' : 'Saved'}
            </button>
            {isMerchant && (
              <button
                type="button"
                onClick={() => navigate({ name: 'merchant', tab: 'overview' })}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${view.name === 'merchant' ? 'text-primary-text font-bold' : 'hover:text-ink'}`}
              >
                {isAr ? 'لوحة متجري' : 'My Store'}
              </button>
            )}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <Button
            variant="primary"
            size="sm"
            onClick={primaryAccountAction}
            startIcon={
              isOwner ? (
                <ShieldCheck className="w-4 h-4 shrink-0" />
              ) : isMerchant ? (
                <LayoutDashboard className="w-4 h-4 shrink-0" />
              ) : (
                <User className="w-4 h-4 shrink-0" />
              )
            }
          >
            {!firebaseUser
              ? isAr
                ? 'دخول'
                : 'Sign In'
              : isOwner
              ? isAr
                ? 'لوحة المالك'
                : 'Owner'
              : isMerchant
              ? isAr
                ? 'لوحة التاجر'
                : 'Merchant'
              : profile?.name?.split(' ')[0] || (isAr ? 'حسابي' : 'Account')}
          </Button>
        </div>
      </header>

      {/* Secondary Action Bar (Cart, Notifications, Orders, Language, Dark Mode) */}
      <div className="border-b border-edge bg-surface/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-3 overflow-x-auto">
          <div className="flex items-center gap-3 text-xs font-semibold text-ink-secondary shrink-0">
            {firebaseUser ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'orders' })}
                  className="hover:text-primary-text cursor-pointer whitespace-nowrap"
                >
                  {isAr ? 'طلباتي' : 'My Orders'}
                </button>
                <span className="text-edge-strong">·</span>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'settings' })}
                  className="hover:text-primary-text cursor-pointer whitespace-nowrap"
                >
                  {isAr ? 'الإعدادات' : 'Settings'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => navigate({ name: 'auth', mode: 'register' })}
                className="text-primary-text hover:underline cursor-pointer whitespace-nowrap"
              >
                {isAr ? 'إنشاء حساب جديد (مشتري / تاجر)' : 'Create Account (Buyer / Merchant)'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <IconButton
              label={isAr ? 'الإشعارات' : 'Notifications'}
              count={unreadNotifications}
              className="w-9 h-9"
              onClick={() => navigate({ name: 'notifications' })}
            >
              <Bell className="w-4 h-4" />
            </IconButton>
            <IconButton
              label={isAr ? 'السلة' : 'Cart'}
              count={cartCount}
              className="w-9 h-9"
              onClick={() => navigate({ name: 'cart' })}
            >
              <ShoppingCart className="w-4 h-4" />
            </IconButton>
            <button
              type="button"
              onClick={toggleLocale}
              className="h-9 px-3 rounded-full bg-surface border border-edge hover:border-edge-strong text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-primary-text" />
              <span>{isAr ? 'EN' : 'عربي'}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isAr ? 'تبديل الوضع الليلي والنهاري' : 'Toggle theme'}
              className="w-9 h-9 rounded-full bg-surface border border-edge hover:border-edge-strong text-ink inline-flex items-center justify-center cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#FACC15]" /> : <Moon className="w-4 h-4 text-primary-text" />}
            </button>
          </div>
        </div>
      </div>

      {/* Offline Banner */}
      {!connectionOk && (
        <div className="max-w-7xl w-full mx-auto px-4 pt-4">
          <StatePanel
            kind="offline"
            title={isAr ? 'لا يوجد اتصال بقاعدة البيانات حالياً' : 'Database Offline'}
            description={isAr ? 'تحقق من اتصال الإنترنت ثم أعد المحاولة.' : 'Check your connection and retry.'}
          />
        </div>
      )}

      {/* Main Routed Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {renderMainContent()}
      </main>

      {/* Footer */}
      <footer className="border-t border-edge bg-surface mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SamrandaMark size={30} />
            <div className="leading-tight">
              <p className="font-display font-bold text-sm text-ink">
                {BRAND_INFO.nameAr} · {BRAND_INFO.nameEn}
              </p>
              <p className="text-xs text-ink-muted">{BRAND_INFO.sloganAr}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-ink-secondary">
            <button type="button" onClick={() => navigate({ name: 'stores' })} className="hover:text-primary-text cursor-pointer">
              {isAr ? 'المتاجر' : 'Stores'}
            </button>
            <button type="button" onClick={() => navigate({ name: 'products' })} className="hover:text-primary-text cursor-pointer">
              {isAr ? 'المنتجات' : 'Products'}
            </button>
            <button type="button" onClick={() => navigate({ name: 'auth', mode: 'register' })} className="hover:text-primary-text cursor-pointer">
              {isAr ? 'انضم كتاجر' : 'Become a Merchant'}
            </button>
            <button type="button" onClick={() => navigate({ name: 'settings' })} className="hover:text-primary-text cursor-pointer">
              {isAr ? 'الإعدادات' : 'Settings'}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar matching Reference Image (Elevated Circular Center Home!) */}
      <nav
        aria-label={isAr ? 'شريط التنقل السفلي' : 'Mobile Navigation'}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-edge px-2 pt-1.5 pb-2 shadow-[var(--shadow-elevated)]"
      >
        <div className="grid grid-cols-5 items-end max-w-md mx-auto">
          {mobileNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.id === view.name ||
              (item.id === 'more' && moreMenuOpen);

            if (item.center) {
              return (
                <div key={item.id} className="flex flex-col items-center -mt-6">
                  <button
                    type="button"
                    onClick={() => navigate(item.target!)}
                    aria-label={item.label}
                    className="w-14 h-14 rounded-full bg-primary hover:bg-primary-hover text-on-brand flex items-center justify-center ring-4 ring-surface shadow-[var(--shadow-brand)] cursor-pointer transition-transform active:scale-95"
                  >
                    <Icon className="w-6 h-6" />
                  </button>
                  <span className={`text-[10px] font-bold mt-0.5 ${view.name === 'home' ? 'text-primary-text' : 'text-ink-muted'}`}>
                    {item.label}
                  </span>
                </div>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'more') setMoreMenuOpen((v) => !v);
                  else navigate(item.target!);
                }}
                className={`relative flex flex-col items-center gap-0.5 py-1 cursor-pointer ${
                  active ? 'text-primary-text font-bold' : 'text-ink-muted'
                }`}
              >
                <span className="relative">
                  <Icon className="w-5 h-5" />
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="absolute -top-1.5 -end-2 min-w-[16px] h-4 px-1 rounded-full bg-[#EA580C] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </span>
                <span className="text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile More Menu Drawer */}
      {moreMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/55 flex items-end"
          onClick={() => setMoreMenuOpen(false)}
        >
          <div
            className="w-full bg-surface rounded-t-3xl border-t border-edge p-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-ink">{isAr ? 'القائمة السريعة' : 'Quick Menu'}</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="secondary" size="sm" onClick={() => navigate({ name: 'products' })}>
                {isAr ? 'المنتجات' : 'Products'}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => navigate({ name: 'cart' })}>
                {isAr ? `السلة (${cartCount})` : `Cart (${cartCount})`}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => navigate({ name: 'orders' })}>
                {isAr ? 'طلباتي' : 'My Orders'}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => navigate({ name: 'settings' })}>
                {isAr ? 'الإعدادات' : 'Settings'}
              </Button>
              {isMerchant && (
                <Button variant="primary" size="sm" className="col-span-2" onClick={() => navigate({ name: 'merchant', tab: 'overview' })}>
                  {isAr ? 'لوحة تحكم التاجر' : 'Merchant Console'}
                </Button>
              )}
              {isOwner && (
                <Button variant="primary" size="sm" className="col-span-2" onClick={() => navigate({ name: 'owner', tab: 'overview' })}>
                  {isAr ? 'لوحة مالك المنصة' : 'Owner Console'}
                </Button>
              )}
              {!firebaseUser && (
                <Button variant="primary" size="sm" className="col-span-2" onClick={() => navigate({ name: 'auth', mode: 'login' })}>
                  {isAr ? 'تسجيل الدخول / إنشاء حساب' : 'Sign In / Register'}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrandPreferencesProvider>
        <ToastProvider>
          <AuthProvider>
            <SamrandaAppShell />
          </AuthProvider>
        </ToastProvider>
      </BrandPreferencesProvider>
    </ErrorBoundary>
  );
}
