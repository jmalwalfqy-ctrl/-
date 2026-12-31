import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Phone,
  RotateCcw,
  ShoppingCart,
  Store,
} from 'lucide-react';
import { useBrandPreferences } from '@/src/context/BrandPreferencesContext';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/components/common/AppFeedback';
import { StatePanel } from '@/src/components/common/AppFeedback';
import { CategoryIcon } from '@/src/components/common/CategoryIcon';
import { ImageGalleryLightbox } from '@/src/components/common/ImageGalleryLightbox';
import { SamrandaMark } from '@/src/components/brand/SamrandaLogo';
import { Button, SearchBar, SectionHeader, SurfaceCard } from '@/src/components/ui/Primitives';
import {
  addItemToCart,
  getProductById,
  getProductImages,
  getPublishedProducts,
  getPublishedStores,
  getStoreById,
  getStoreProducts,
  toggleFavoriteProduct,
} from '@/src/services/firestoreService';
import {
  buildTelHref,
  buildWhatsappHref,
  formatYer,
  getCategoryName,
  getSubscriptionStatusLabel,
} from '@/src/lib/formatters';
import { isSafeImageSrc } from '@/src/lib/imageUtils';
import {
  MARKET_CATEGORIES,
  type AppView,
  type ProductRecord,
  type StoreRecord,
} from '@/src/types/marketplace';

/* =========================================================================
   Shared Store Card (Zero fake data)
   ========================================================================= */
export function StoreCard({
  store,
  onNavigate,
}: {
  store: StoreRecord;
  onNavigate: (view: AppView) => void;
}) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';
  const hasLogo = isSafeImageSrc(store.logoUrl);

  return (
    <div className="bg-surface border border-edge rounded-2xl overflow-hidden flex flex-col transition-all duration-150 hover:border-edge-strong hover:shadow-[var(--shadow-card)] hover:-translate-y-0.5">
      <button
        type="button"
        onClick={() => onNavigate({ name: 'store', storeId: store.id })}
        className="h-32 w-full bg-surface-subtle flex items-center justify-center overflow-hidden cursor-pointer border-b border-edge"
      >
        {hasLogo ? (
          <img
            src={store.logoUrl}
            alt={store.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-primary-text">
            <Store className="w-8 h-8" />
            <span className="text-xs font-bold">{store.name}</span>
          </div>
        )}
      </button>
      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="space-y-1 flex-1">
          <h3 className="text-base font-bold text-ink truncate">{store.name}</h3>
          <p className="text-xs text-ink-muted">
            {getCategoryName(store.category, locale)}
            <span aria-hidden="true" className="mx-1.5">·</span>
            {getSubscriptionStatusLabel(store.subscriptionStatus, locale)}
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span className="tabular-nums">
              {store.productCount} {isAr ? 'منتج' : 'items'}
            </span>
          </p>
          {store.description && (
            <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed pt-0.5">
              {store.description}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 rounded-full"
            onClick={() => onNavigate({ name: 'store', storeId: store.id })}
          >
            {isAr ? 'زيارة المتجر' : 'Visit Store'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="rounded-full"
            onClick={() => onNavigate({ name: 'store', storeId: store.id })}
          >
            {isAr ? 'المنتجات' : 'Items'}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   Shared Product Card (Every button wired to real actions!)
   ========================================================================= */
export function ProductCard({
  product,
  onNavigate,
}: {
  product: ProductRecord;
  onNavigate: (view: AppView) => void;
}) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';
  const { firebaseUser, favoriteIds } = useAuth();
  const { showToast } = useToast();
  const [adding, setAdding] = useState(false);

  const isFav = favoriteIds.has(product.id);
  const inStock = product.availability === 'in_stock';
  const hasImage = isSafeImageSrc(product.primaryImageUrl);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!inStock) {
      showToast(isAr ? 'هذا المنتج غير متوفر حالياً' : 'Product is out of stock', 'warning');
      return;
    }
    if (!firebaseUser) {
      showToast(isAr ? 'سجّل الدخول لإضافة المنتج إلى السلة' : 'Sign in to add to cart', 'info');
      onNavigate({ name: 'auth', mode: 'login' });
      return;
    }
    setAdding(true);
    try {
      await addItemToCart(firebaseUser.uid, product, 1);
      showToast(isAr ? 'تمت الإضافة إلى السلة' : 'Added to cart', 'success');
    } catch {
      showToast(isAr ? 'تعذّر إضافة المنتج' : 'Failed to add item', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleFavorite = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!firebaseUser) {
      showToast(isAr ? 'سجّل الدخول لحفظ المنتجات في المفضلة' : 'Sign in to save favorites', 'info');
      onNavigate({ name: 'auth', mode: 'login' });
      return;
    }
    try {
      const added = await toggleFavoriteProduct(firebaseUser.uid, product, isFav);
      showToast(
        added
          ? isAr
            ? 'تمت الإضافة إلى المفضلة'
            : 'Saved to favorites'
          : isAr
          ? 'تمت الإزالة من المفضلة'
          : 'Removed from favorites',
        'info'
      );
    } catch {
      showToast(isAr ? 'تعذّر تحديث المفضلة' : 'Failed to update favorite', 'error');
    }
  };

  return (
    <div className="bg-surface border border-edge rounded-2xl overflow-hidden flex flex-col transition-all duration-150 hover:border-edge-strong hover:shadow-[var(--shadow-card)] hover:-translate-y-0.5">
      <div className="relative aspect-[4/3] w-full bg-surface-subtle overflow-hidden">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'product', productId: product.id })}
          className="w-full h-full flex items-center justify-center cursor-pointer"
          aria-label={product.name}
        >
          {hasImage ? (
            <img
              src={product.primaryImageUrl}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-8 h-8 text-ink-muted" />
          )}
        </button>
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={isAr ? 'المفضلة' : 'Favorite'}
          title={isAr ? 'حفظ في المفضلة' : 'Save to favorites'}
          className={`absolute top-2.5 end-2.5 w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
            isFav
              ? 'bg-[#EA580C] text-white'
              : 'bg-surface/90 text-ink-secondary hover:text-primary-text'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-2">
        <p className="text-[11px] font-semibold text-ink-muted truncate">
          {product.storeName} · {getCategoryName(product.category, locale)}
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'product', productId: product.id })}
          className="text-sm font-bold text-ink hover:text-primary-text text-start line-clamp-1 cursor-pointer"
        >
          {product.name}
        </button>
        <p className="text-xs text-ink-muted">
          {inStock ? (isAr ? 'متوفر' : 'In stock') : isAr ? 'غير متوفر' : 'Out of stock'}
        </p>

        <div className="mt-auto pt-2 flex items-center justify-between gap-2">
          <span className="text-[15px] font-extrabold text-[#C81E1E] dark:text-[#F87171] tabular-nums whitespace-nowrap">
            {formatYer(product.price, locale)}
          </span>
          <button
            type="button"
            disabled={!inStock || adding}
            onClick={handleAddToCart}
            aria-label={isAr ? 'إضافة للسلة' : 'Add to cart'}
            title={isAr ? 'إضافة للسلة' : 'Add to cart'}
            className="w-10 h-10 rounded-full bg-primary hover:bg-primary-hover disabled:opacity-45 text-on-brand flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-95"
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-edge text-xs font-semibold">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'product', productId: product.id })}
            className="text-primary-text hover:underline cursor-pointer"
          >
            {isAr ? 'التفاصيل' : 'Details'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'store', storeId: product.storeId })}
            className="text-ink-secondary hover:text-ink cursor-pointer"
          >
            {isAr ? 'تواصل' : 'Contact'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   HOME PAGE (Exact Samranda Market Reference Visual Identity!)
   ========================================================================= */
export function HomePage({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const { locale, isRTL } = useBrandPreferences();
  const isAr = locale === 'ar';
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  const [searchQuery, setSearchQuery] = useState('');
  const [stores, setStores] = useState<StoreRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([getPublishedStores(), getPublishedProducts()])
      .then(([s, p]) => {
        if (!active) return;
        setStores(s);
        setProducts(p);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ name: 'products', query: searchQuery.trim() || undefined });
  };

  return (
    <div className="space-y-10">
      {/* Search Bar matching Reference */}
      <form onSubmit={handleSearch}>
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={isAr ? 'ابحث عن منتج أو متجر...' : 'Search products or stores...'}
          filterLabel={isAr ? 'بحث وتصفية' : 'Search & Filter'}
          onFilterClick={() =>
            onNavigate({ name: 'products', query: searchQuery.trim() || undefined })
          }
        />
      </form>

      {/* Iconic Hero Banner (Exact Reference Style: Woman + Bags | Slogan + Yellow CTA | Cart + Bags) */}
      <section className="relative overflow-hidden rounded-3xl brand-hero-surface shadow-[var(--shadow-elevated)] min-h-[300px] lg:min-h-[350px]">
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute -bottom-24 -left-16 w-72 h-44 rotate-[28deg] bg-[#FACC15]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute -bottom-20 -right-12 w-72 h-40 -rotate-[24deg] bg-[#FACC15]"
        />
        <div
          dir="ltr"
          className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[300px] lg:min-h-[350px]"
        >
          {/* Smiling Shopper Woman */}
          <div className="relative lg:col-span-4 order-2 lg:order-1 flex items-end justify-center overflow-hidden min-h-[240px] lg:min-h-[350px]">
            <div
              aria-hidden="true"
              className="pointer-events-none hidden sm:block absolute top-12 left-6 w-7 h-2.5 rounded-full bg-[#FDE047] -rotate-25 z-20"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none hidden sm:block absolute top-20 left-9 w-5 h-2 rounded-full bg-[#FDE047] -rotate-6 z-20"
            />
            <img
              src="/src/assets/images/hero_shopper_woman_1798742868591.jpg"
              alt={isAr ? 'متسوقة مبتسمة تحمل حقائب تسوق — سمرندا ماركت' : 'Smiling shopper — Samranda Market'}
              referrerPolicy="no-referrer"
              className="relative z-10 w-full max-w-[300px] lg:max-w-none h-[280px] sm:h-[320px] lg:h-[365px] object-cover object-[50%_20%] hero-mask-woman select-none"
            />
          </div>

          {/* Center Headline & CTA */}
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="relative z-20 lg:col-span-4 order-1 lg:order-2 flex flex-col items-center justify-center text-center px-5 pt-8 pb-3 lg:py-8 space-y-4"
          >
            <div className="flex items-center gap-2">
              <SamrandaMark size={34} />
              <span className="font-display font-bold text-sm text-[#FEF08A] whitespace-nowrap">
                {isAr ? 'سمرندا ماركت' : 'SAMRANDA MARKET'}
              </span>
            </div>
            <h1 className="font-display font-extrabold text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.18] text-white">
              {isAr ? (
                <>
                  كل التجارة
                  <span className="block text-[#FDE047] mt-1">في مكان واحد</span>
                </>
              ) : (
                <>
                  All Commerce
                  <span className="block text-[#FDE047] mt-1">in One Place</span>
                </>
              )}
            </h1>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <Button
                variant="gold"
                size="lg"
                className="rounded-full px-7 shadow-lg"
                endIcon={<ArrowIcon className="w-4 h-4" />}
                onClick={() => onNavigate({ name: 'products' })}
              >
                {isAr ? 'تسوق الآن' : 'Shop Now'}
              </Button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'stores' })}
                className="h-11 px-5 rounded-full text-sm font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/25 cursor-pointer whitespace-nowrap transition-colors"
              >
                {isAr ? 'المتاجر' : 'Stores'}
              </button>
            </div>
          </div>

          {/* Chrome Shopping Cart */}
          <div className="relative lg:col-span-4 order-3 hidden lg:flex items-end justify-center overflow-hidden min-h-[350px]">
            <img
              src="/src/assets/images/hero_shopping_cart_1798742869377.jpg"
              alt={isAr ? 'عربة تسوق مملوءة بحقائب ملونة' : 'Shopping cart with colorful bags'}
              referrerPolicy="no-referrer"
              className="relative z-10 w-full max-w-[360px] h-[335px] object-cover object-center hero-mask-cart select-none"
            />
          </div>
        </div>
      </section>

      {/* Official Categories Row (Echoing reference icon grid) */}
      <section className="space-y-4">
        <SectionHeader
          title={isAr ? 'الأقسام التجارية' : 'Commercial Categories'}
          actionLabel={isAr ? 'عرض الكل' : 'View All'}
          onAction={() => onNavigate({ name: 'products' })}
        />
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
          {MARKET_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate({ name: 'products', category: cat.id })}
              className="group flex flex-col items-center gap-2 p-2.5 rounded-2xl bg-surface border border-edge hover:border-primary-soft-border cursor-pointer transition-all hover:-translate-y-0.5"
            >
              <span
                className={`w-12 h-12 rounded-2xl flex items-center justify-center ${cat.tintClass}`}
              >
                <CategoryIcon categoryId={cat.id} className="w-6 h-6" />
              </span>
              <span className="text-xs font-bold text-ink text-center leading-snug line-clamp-2">
                {isAr ? cat.nameAr : cat.nameEn}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Published Stores (REAL Firestore Data — ZERO Fake Stores) */}
      <section className="space-y-4">
        <SectionHeader
          title={isAr ? 'المتاجر المنشورة' : 'Published Stores'}
          actionLabel={isAr ? 'عرض الكل' : 'View All'}
          onAction={() => onNavigate({ name: 'stores' })}
        />
        {loading ? (
          <StatePanel kind="loading" title={isAr ? 'جاري تحميل المتاجر...' : 'Loading stores...'} />
        ) : stores.length === 0 ? (
          <StatePanel
            kind="empty"
            title={isAr ? 'لا توجد متاجر منشورة حتى الآن' : 'No published stores yet'}
            description={
              isAr
                ? 'ابدأ الآن بإنشاء حساب تاجر وافتح متجرك مجاناً لمدة شهرين كاملين.'
                : 'Register as a merchant and launch your store with a 2-month free trial.'
            }
            actionLabel={isAr ? 'افتح متجرك الآن' : 'Open Your Store'}
            onAction={() => onNavigate({ name: 'auth', mode: 'register' })}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {stores.slice(0, 6).map((store) => (
              <StoreCard key={store.id} store={store} onNavigate={onNavigate} />
            ))}
          </div>
        )}
      </section>

      {/* Latest Available Products (REAL Firestore Data — ZERO Fake Products) */}
      <section className="space-y-4">
        <SectionHeader
          title={isAr ? 'المنتجات المضافة حديثاً' : 'Recently Added Products'}
          actionLabel={isAr ? 'عرض الكل' : 'View All'}
          onAction={() => onNavigate({ name: 'products' })}
        />
        {loading ? (
          <StatePanel kind="loading" title={isAr ? 'جاري تحميل المنتجات...' : 'Loading products...'} />
        ) : products.length === 0 ? (
          <StatePanel
            kind="empty"
            title={isAr ? 'لا توجد منتجات منشورة حتى الآن' : 'No products published yet'}
            description={
              isAr
                ? 'ستظهر هنا المنتجات الحقيقية فور إضافتها ونشرها من قِبل التجار.'
                : 'Real products will appear here as soon as merchants publish them.'
            }
            actionLabel={isAr ? 'تصفّح المتاجر' : 'Browse Stores'}
            onAction={() => onNavigate({ name: 'stores' })}
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {products.slice(0, 8).map((prod) => (
              <ProductCard key={prod.id} product={prod} onNavigate={onNavigate} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* =========================================================================
   All Stores Page
   ========================================================================= */
export function StoresPage({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';

  const [stores, setStores] = useState<StoreRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  useEffect(() => {
    getPublishedStores()
      .then(setStores)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return stores.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          (s.city ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [stores, category, search]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isAr ? 'جميع المتاجر' : 'All Stores'}
        description={
          isAr
            ? 'تصفّح المتاجر الفعلية المسجلة والمنشورة في سمرندا ماركت.'
            : 'Browse verified published stores on Samranda Market.'
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder={isAr ? 'ابحث باسم المتجر أو المدينة...' : 'Search by store name or city...'}
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-12 rounded-2xl bg-surface text-ink border border-edge px-4 text-sm font-semibold focus:border-primary focus:outline-none shrink-0"
        >
          <option value="all">{isAr ? 'جميع التصنيفات' : 'All Categories'}</option>
          {MARKET_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {isAr ? c.nameAr : c.nameEn}
            </option>
          ))}
        </select>
        {(search || category !== 'all') && (
          <Button
            variant="ghost"
            size="md"
            startIcon={<RotateCcw className="w-4 h-4" />}
            onClick={() => {
              setSearch('');
              setCategory('all');
            }}
          >
            {isAr ? 'إعادة ضبط' : 'Reset'}
          </Button>
        )}
      </div>

      {loading ? (
        <StatePanel kind="loading" title={isAr ? 'جاري تحميل المتاجر...' : 'Loading stores...'} />
      ) : filtered.length === 0 ? (
        <StatePanel
          kind="empty"
          title={isAr ? 'لا توجد متاجر مطابقة' : 'No matching stores'}
          description={
            isAr
              ? 'جرّب تغيير كلمات البحث أو التصنيف.'
              : 'Try adjusting your search or category filter.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((s) => (
            <StoreCard key={s.id} store={s} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   Products Catalog Page (Search + Filter + Availability + Reset)
   ========================================================================= */
export function ProductsPage({
  initialCategory,
  initialQuery,
  onNavigate,
}: {
  initialCategory?: string;
  initialQuery?: string;
  onNavigate: (view: AppView) => void;
}) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';

  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialQuery ?? '');
  const [category, setCategory] = useState(initialCategory ?? 'all');
  const [availability, setAvailability] = useState<'all' | 'in_stock'>('all');

  useEffect(() => {
    setCategory(initialCategory ?? 'all');
  }, [initialCategory]);

  useEffect(() => {
    setSearch(initialQuery ?? '');
  }, [initialQuery]);

  useEffect(() => {
    getPublishedProducts()
      .then(setProducts)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (availability === 'in_stock' && p.availability !== 'in_stock') return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.storeName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, category, availability, search]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isAr ? 'تصفّح المنتجات' : 'Browse Products'}
        description={
          isAr
            ? `إجمالي النتائج: ${filtered.length} منتج`
            : `Showing ${filtered.length} products`
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={isAr ? 'ابحث باسم المنتج أو المتجر...' : 'Search by product or store...'}
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="md:col-span-3 h-12 rounded-2xl bg-surface text-ink border border-edge px-4 text-sm font-semibold focus:border-primary focus:outline-none"
        >
          <option value="all">{isAr ? 'جميع التصنيفات' : 'All Categories'}</option>
          {MARKET_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {isAr ? c.nameAr : c.nameEn}
            </option>
          ))}
        </select>
        <div className="md:col-span-3 flex items-center gap-2">
          <select
            value={availability}
            onChange={(e) => setAvailability(e.target.value as 'all' | 'in_stock')}
            className="flex-1 h-12 rounded-2xl bg-surface text-ink border border-edge px-4 text-sm font-semibold focus:border-primary focus:outline-none"
          >
            <option value="all">{isAr ? 'الكل' : 'All Status'}</option>
            <option value="in_stock">{isAr ? 'المتوفر فقط' : 'In Stock Only'}</option>
          </select>
          {(search || category !== 'all' || availability !== 'all') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setCategory('all');
                setAvailability('all');
              }}
              aria-label={isAr ? 'إعادة ضبط' : 'Reset'}
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <StatePanel kind="loading" title={isAr ? 'جاري تحميل المنتجات...' : 'Loading products...'} />
      ) : filtered.length === 0 ? (
        <StatePanel
          kind="empty"
          title={isAr ? 'لا توجد منتجات مطابقة' : 'No matching products'}
          description={
            isAr ? 'جرّب تغيير البحث أو اختيار تصنيف آخر.' : 'Try changing your search or category.'
          }
          actionLabel={isAr ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
          onAction={() => {
            setSearch('');
            setCategory('all');
            setAvailability('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   Independent Store Page (Public Info Only — Zero Merchant Private PII!)
   ========================================================================= */
export function StoreDetailPage({
  storeId,
  onNavigate,
}: {
  storeId: string;
  onNavigate: (view: AppView) => void;
}) {
  const { locale, isRTL } = useBrandPreferences();
  const isAr = locale === 'ar';
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const [store, setStore] = useState<StoreRecord | null>(null);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  useEffect(() => {
    setLoading(true);
    Promise.all([getStoreById(storeId), getStoreProducts(storeId, false)])
      .then(([s, p]) => {
        setStore(s);
        setProducts(p);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [storeId]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      }
      return true;
    });
  }, [products, category, search]);

  if (loading) return <StatePanel kind="loading" title={isAr ? 'جاري تحميل المتجر...' : 'Loading store...'} />;
  if (!store) {
    return (
      <StatePanel
        kind="empty"
        title={isAr ? 'المتجر غير موجود' : 'Store not found'}
        actionLabel={isAr ? 'العودة للمتاجر' : 'Back to Stores'}
        onAction={() => onNavigate({ name: 'stores' })}
      />
    );
  }

  const waHref = buildWhatsappHref(
    store.publicContactWhatsapp || store.publicContactPhone,
    isAr ? `مرحباً، أود الاستفسار عن متجر ${store.name} عبر سمرندا ماركت.` : `Hello, inquiry about ${store.name} on Samranda Market.`
  );
  const telHref = buildTelHref(store.publicContactPhone);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => onNavigate({ name: 'stores' })}
        className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-primary-text cursor-pointer"
      >
        <BackIcon className="w-4 h-4" />
        <span>{isAr ? 'جميع المتاجر' : 'All Stores'}</span>
      </button>

      <SurfaceCard className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-20 h-20 rounded-2xl bg-surface-subtle border border-edge overflow-hidden flex items-center justify-center shrink-0">
            {isSafeImageSrc(store.logoUrl) ? (
              <img src={store.logoUrl} alt={store.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            ) : (
              <Store className="w-8 h-8 text-primary-text" />
            )}
          </div>
          <div className="space-y-1 min-w-0">
            <h1 className="text-2xl font-extrabold text-ink truncate">{store.name}</h1>
            <p className="text-xs text-ink-muted">
              {getCategoryName(store.category, locale)}
              {store.city && ` · ${store.city}`}
              {` · ${products.length} ${isAr ? 'منتج' : 'items'}`}
            </p>
            {store.description && (
              <p className="text-sm text-ink-secondary leading-relaxed max-w-2xl">
                {store.description}
              </p>
            )}
            {store.deliveryInfo && (
              <p className="text-xs text-primary-text font-medium">{store.deliveryInfo}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
            </a>
          )}
          {telHref && (
            <a
              href={telHref}
              className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-surface-subtle hover:bg-edge text-ink text-sm font-semibold transition-colors"
            >
              <Phone className="w-4 h-4" />
              <span>{isAr ? 'اتصال' : 'Call'}</span>
            </a>
          )}
        </div>
      </SurfaceCard>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder={isAr ? 'ابحث داخل منتجات هذا المتجر...' : 'Search within this store...'}
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-12 rounded-2xl bg-surface text-ink border border-edge px-4 text-sm font-semibold focus:border-primary focus:outline-none shrink-0"
        >
          <option value="all">{isAr ? 'كل التصنيفات' : 'All Categories'}</option>
          {MARKET_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {isAr ? c.nameAr : c.nameEn}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <StatePanel
          kind="empty"
          title={isAr ? 'لا توجد منتجات في هذا المتجر حالياً' : 'No products found in this store'}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   Product Detail Page with UNLIMITED Zoomable/Swipeable Image Gallery
   ========================================================================= */
export function ProductDetailPage({
  productId,
  onNavigate,
}: {
  productId: string;
  onNavigate: (view: AppView) => void;
}) {
  const { locale, isRTL } = useBrandPreferences();
  const isAr = locale === 'ar';
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const { firebaseUser, favoriteIds } = useAuth();
  const { showToast } = useToast();

  const [product, setProduct] = useState<ProductRecord | null>(null);
  const [store, setStore] = useState<StoreRecord | null>(null);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = await getProductById(productId);
      setProduct(p);
      if (p) {
        const [s, imgs] = await Promise.all([
          getStoreById(p.storeId).catch(() => null),
          getProductImages(p.id).catch(() => []),
        ]);
        setStore(s);
        const urls = imgs.map((i) => i.imageData).filter(Boolean);
        if (urls.length === 0 && p.primaryImageUrl) {
          setGalleryUrls([p.primaryImageUrl]);
        } else {
          setGalleryUrls(urls);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <StatePanel kind="loading" title={isAr ? 'جاري تحميل تفاصيل المنتج...' : 'Loading product...'} />;
  if (!product) {
    return (
      <StatePanel
        kind="empty"
        title={isAr ? 'المنتج غير موجود' : 'Product not found'}
        actionLabel={isAr ? 'العودة للمنتجات' : 'Back to Products'}
        onAction={() => onNavigate({ name: 'products' })}
      />
    );
  }

  const inStock = product.availability === 'in_stock';
  const isFav = favoriteIds.has(product.id);
  const waHref = buildWhatsappHref(
    store?.publicContactWhatsapp || store?.publicContactPhone,
    isAr
      ? `مرحباً، أستفسر عن المنتج: ${product.name} (${formatYer(product.price, 'ar')})`
      : `Hello, inquiring about: ${product.name} (${formatYer(product.price, 'en')})`
  );

  const handleAdd = async () => {
    if (!inStock) return;
    if (!firebaseUser) {
      showToast(isAr ? 'سجّل الدخول لإضافة المنتج إلى السلة' : 'Sign in to add to cart', 'info');
      onNavigate({ name: 'auth', mode: 'login' });
      return;
    }
    setAdding(true);
    try {
      await addItemToCart(firebaseUser.uid, product, qty);
      showToast(isAr ? 'تمت الإضافة إلى السلة' : 'Added to cart', 'success');
    } catch {
      showToast(isAr ? 'تعذّر إضافة المنتج' : 'Failed to add to cart', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleToggleFav = async () => {
    if (!firebaseUser) {
      onNavigate({ name: 'auth', mode: 'login' });
      return;
    }
    const added = await toggleFavoriteProduct(firebaseUser.uid, product, isFav);
    showToast(
      added ? (isAr ? 'تم الحفظ في المفضلة' : 'Saved to favorites') : isAr ? 'تمت الإزالة' : 'Removed',
      'info'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'products' })}
          className="inline-flex items-center gap-1.5 text-ink-secondary hover:text-primary-text cursor-pointer"
        >
          <BackIcon className="w-4 h-4" />
          <span>{isAr ? 'العودة للمنتجات' : 'Back to Products'}</span>
        </button>
        <span className="text-edge-strong">/</span>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'store', storeId: product.storeId })}
          className="text-primary-text hover:underline cursor-pointer"
        >
          {product.storeName}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <ImageGalleryLightbox images={galleryUrls} alt={product.name} />
        </div>

        <SurfaceCard className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">
              {getCategoryName(product.category, locale)} ·{' '}
              {inStock ? (isAr ? 'متوفر للطلب' : 'In Stock') : isAr ? 'غير متوفر حالياً' : 'Out of Stock'}
            </p>
            <h1 className="text-2xl font-extrabold text-ink leading-snug">{product.name}</h1>
            <p className="text-3xl font-extrabold text-[#C81E1E] dark:text-[#F87171] tabular-nums">
              {formatYer(product.price, locale)}
            </p>
          </div>

          {product.description && (
            <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-line border-t border-edge pt-4">
              {product.description}
            </p>
          )}

          {/* Store Card Summary */}
          <button
            type="button"
            onClick={() => onNavigate({ name: 'store', storeId: product.storeId })}
            className="w-full p-3.5 rounded-2xl bg-surface-subtle border border-edge hover:border-primary-soft-border flex items-center justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center text-primary-text shrink-0 overflow-hidden">
                {isSafeImageSrc(store?.logoUrl) ? (
                  <img src={store?.logoUrl} alt={product.storeName} className="w-full h-full object-cover" />
                ) : (
                  <Store className="w-5 h-5" />
                )}
              </span>
              <div className="text-start min-w-0">
                <p className="text-sm font-bold text-ink truncate">{product.storeName}</p>
                <p className="text-xs text-ink-muted">
                  {isAr ? 'العودة إلى صفحة المتجر' : 'Visit Store Page'}
                </p>
              </div>
            </div>
            <ArrowLeft className={`w-4 h-4 text-ink-muted shrink-0 ${isRTL ? '' : 'rotate-180'}`} />
          </button>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2 border-t border-edge">
            {inStock && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink">{isAr ? 'الكمية' : 'Quantity'}</span>
                <div className="inline-flex items-center gap-3 bg-surface-subtle border border-edge rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded-lg bg-surface text-ink font-bold cursor-pointer"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(99, q + 1))}
                    className="w-8 h-8 rounded-lg bg-surface text-ink font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <Button
                variant="primary"
                size="lg"
                disabled={!inStock}
                loading={adding}
                className="flex-1"
                startIcon={<ShoppingCart className="w-4 h-4" />}
                onClick={handleAdd}
              >
                {inStock
                  ? isAr
                    ? 'إضافة إلى السلة'
                    : 'Add to Cart'
                  : isAr
                  ? 'غير متوفر حالياً'
                  : 'Out of Stock'}
              </Button>
              <button
                type="button"
                onClick={handleToggleFav}
                aria-label={isAr ? 'المفضلة' : 'Favorite'}
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                  isFav
                    ? 'bg-[#EA580C] border-[#EA580C] text-white'
                    : 'bg-surface border-edge text-ink hover:border-primary'
                }`}
              >
                <Heart className={`w-5 h-5 ${isFav ? 'fill-current' : ''}`} />
              </button>
            </div>

            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{isAr ? 'تواصل مع التاجر' : 'Contact Merchant'}</span>
              </a>
            )}
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
