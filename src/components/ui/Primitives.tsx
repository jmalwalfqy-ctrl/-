import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  Heart,
  Home,
  Info,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  User,
} from 'lucide-react';
import { useBrandPreferences } from '@/src/context/BrandPreferencesContext';
import { SamrandaMark } from '@/src/components/brand/SamrandaLogo';

/* =========================================================================
   1. Button — Primary reusable interactive trigger
   ========================================================================= */
export type ButtonVariant = 'primary' | 'gold' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-on-brand hover:bg-primary-hover active:scale-[0.98] shadow-[var(--shadow-brand)] border border-transparent',
  gold:
    'bg-[var(--accent-yellow)] text-on-gold hover:bg-[var(--accent-yellow-hover)] active:scale-[0.98] border border-transparent font-bold',
  secondary:
    'bg-primary-soft text-primary-text hover:bg-brand-200 dark:hover:bg-brand-900/70 border border-primary-soft-border',
  outline:
    'bg-surface text-primary-text border border-primary hover:bg-primary-soft active:scale-[0.98]',
  ghost:
    'bg-transparent text-ink-secondary hover:text-ink hover:bg-surface-subtle border border-transparent',
  danger:
    'bg-[#C81E1E] text-white hover:bg-[#9B1C1C] dark:bg-[#DC2626] dark:hover:bg-[#B91C1C] border border-transparent',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5 rounded-xl',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-7 text-[15px] gap-2.5 rounded-2xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  startIcon,
  endIcon,
  className = '',
  disabled,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : startIcon}
      <span>{children}</span>
      {!loading && endIcon}
    </button>
  );
}

/* =========================================================================
   2. IconButton — Circular action button with optional numeric counter
   ========================================================================= */
interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  count?: number;
  tone?: 'neutral' | 'brand';
  children: React.ReactNode;
}

export function IconButton({
  label,
  count,
  tone = 'neutral',
  className = '',
  children,
  type = 'button',
  ...rest
}: IconButtonProps) {
  const toneClasses =
    tone === 'brand'
      ? 'bg-primary text-on-brand hover:bg-primary-hover shadow-[var(--shadow-brand)]'
      : 'bg-surface text-ink border border-edge hover:bg-surface-subtle hover:border-edge-strong';

  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`relative inline-flex items-center justify-center w-11 h-11 rounded-full cursor-pointer transition-all duration-150 shrink-0 ${toneClasses} ${className}`}
      {...rest}
    >
      {children}
      {typeof count === 'number' && count > 0 && (
        <span className="absolute -top-1 -end-1 min-w-[20px] h-5 px-1.5 rounded-full bg-[#EA580C] text-white text-[11px] font-bold leading-none flex items-center justify-center tabular-nums ring-2 ring-surface">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  );
}

/* =========================================================================
   3. SearchBar — Inspired by the reference pill search + filter trigger
   ========================================================================= */
interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  onFilterClick?: () => void;
  filterLabel?: string;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder,
  onFilterClick,
  filterLabel,
  className = '',
}: SearchBarProps) {
  return (
    <div className={`flex items-center gap-2.5 w-full ${className}`}>
      <div className="relative flex-1 min-w-0">
        <Search
          className="w-5 h-5 text-ink-muted absolute start-4 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-12 rounded-full bg-surface text-ink placeholder:text-ink-muted border border-edge ps-12 pe-4 text-sm transition-colors duration-150 hover:border-edge-strong focus:border-primary focus:outline-none"
        />
      </div>
      {onFilterClick && (
        <button
          type="button"
          onClick={onFilterClick}
          aria-label={filterLabel}
          title={filterLabel}
          className="w-12 h-12 rounded-2xl bg-primary text-on-brand hover:bg-primary-hover flex items-center justify-center shrink-0 cursor-pointer transition-all duration-150 active:scale-[0.97]"
        >
          <SlidersHorizontal className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}

/* =========================================================================
   4. Form Fields — Accessible text & select inputs
   ========================================================================= */
interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  errorText?: string;
}

export function TextField({
  label,
  helperText,
  errorText,
  id,
  className = '',
  ...rest
}: TextFieldProps) {
  const fieldId = id ?? label.replace(/\s+/g, '-').toLowerCase();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={fieldId} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <input
        id={fieldId}
        className={`w-full h-11 rounded-xl px-4 text-sm bg-surface text-ink placeholder:text-ink-muted border transition-colors duration-150 focus:outline-none ${
          errorText
            ? 'border-[var(--state-danger)] focus:border-[var(--state-danger)]'
            : 'border-edge hover:border-edge-strong focus:border-primary'
        }`}
        aria-invalid={Boolean(errorText)}
        {...rest}
      />
      {errorText ? (
        <span className="text-xs font-medium text-[var(--state-danger)] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {errorText}
        </span>
      ) : helperText ? (
        <span className="text-xs text-ink-muted">{helperText}</span>
      ) : null}
    </div>
  );
}

/* =========================================================================
   5. SurfaceCard — Single-elevation clean container
   ========================================================================= */
export function SurfaceCard({
  children,
  className = '',
  interactive = false,
}: {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={`bg-surface border border-edge rounded-2xl p-6 transition-all duration-150 ${
        interactive
          ? 'hover:border-edge-strong hover:shadow-[var(--shadow-card)] hover:-translate-y-0.5'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

/* =========================================================================
   6. SectionHeader — Reusable header row with optional View All button
   ========================================================================= */
export function SectionHeader({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { isRTL } = useBrandPreferences();
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-1 max-w-2xl">
        <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink leading-tight">
          {title}
        </h2>
        {description && (
          <p className="text-[15px] text-ink-secondary leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actionLabel && onAction && (
        <Button
          variant="primary"
          size="sm"
          onClick={onAction}
          endIcon={<ArrowIcon className="w-4 h-4 shrink-0" />}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

/* =========================================================================
   7. SemanticAlert — Always pairs color + icon + explicit text label
   ========================================================================= */
export type AlertTone = 'success' | 'warning' | 'danger' | 'info';

export function SemanticAlert({
  tone,
  title,
  description,
}: {
  tone: AlertTone;
  title: string;
  description: string;
}) {
  const config: Record<
    AlertTone,
    { icon: React.ReactNode; bg: string; ink: string }
  > = {
    success: {
      icon: <CheckCircle2 className="w-5 h-5 shrink-0" />,
      bg: 'bg-[var(--state-success-bg)]',
      ink: 'text-[var(--state-success)]',
    },
    warning: {
      icon: <AlertTriangle className="w-5 h-5 shrink-0" />,
      bg: 'bg-[var(--state-warning-bg)]',
      ink: 'text-[var(--state-warning)]',
    },
    danger: {
      icon: <AlertCircle className="w-5 h-5 shrink-0" />,
      bg: 'bg-[var(--state-danger-bg)]',
      ink: 'text-[var(--state-danger)]',
    },
    info: {
      icon: <Info className="w-5 h-5 shrink-0" />,
      bg: 'bg-[var(--state-info-bg)]',
      ink: 'text-[var(--state-info)]',
    },
  };

  const { icon, bg, ink } = config[tone];
  return (
    <div
      role="status"
      className={`rounded-2xl p-4 flex items-start gap-3 border border-edge ${bg}`}
    >
      <span className={`mt-0.5 ${ink}`}>{icon}</span>
      <div className="space-y-0.5 min-w-0">
        <p className={`text-sm font-bold ${ink}`}>{title}</p>
        <p className="text-xs text-ink-secondary leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

/* =========================================================================
   8. SegmentedTabs — Interactive functional tabs
   ========================================================================= */
export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
}: {
  items: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-subtle border border-edge max-w-full overflow-x-auto"
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ${
              active
                ? 'bg-surface text-primary-text shadow-sm'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

/* =========================================================================
   9. ToggleSwitch — Accessible on/off switch
   ========================================================================= */
export function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-3 cursor-pointer group"
    >
      <span
        className={`relative w-12 h-7 rounded-full p-1 transition-colors duration-150 shrink-0 ${
          checked ? 'bg-primary' : 'bg-edge-strong'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
            checked ? 'ltr:translate-x-5 rtl:-translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
      <span className="text-sm font-medium text-ink group-hover:text-primary-text transition-colors">
        {label}
      </span>
    </button>
  );
}

/* =========================================================================
   10. AppShellBlueprint — Reusable structural header + bottom nav pattern
       (Inspired by the reference image; contains ZERO demo stores/products)
   ========================================================================= */
export function AppShellBlueprint({
  activeTab,
  onTabChange,
}: {
  activeTab: string;
  onTabChange: (tab: string) => void;
}) {
  const { locale, isRTL } = useBrandPreferences();
  const isAr = locale === 'ar';

  const navItems = [
    { id: 'stores', label: isAr ? 'المتاجر' : 'Stores', icon: Store },
    { id: 'favorites', label: isAr ? 'المفضلة' : 'Saved', icon: Heart },
    { id: 'home', label: isAr ? 'الرئيسية' : 'Home', icon: Home, center: true },
    { id: 'messages', label: isAr ? 'المحادثات' : 'Inbox', icon: MessageCircle },
    { id: 'more', label: isAr ? 'المزيد' : 'More', icon: LayoutGrid },
  ];

  return (
    <div className="rounded-3xl bg-canvas border border-edge overflow-hidden">
      {/* Top Bar Template */}
      <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-surface border-b border-edge">
        <div className="flex items-center gap-2.5 shrink-0">
          <SamrandaMark size={30} />
          <div className="leading-tight hidden sm:block">
            <p className="font-display font-extrabold text-sm text-primary-text dark:text-white whitespace-nowrap">
              {isAr ? 'سمرندا ماركت' : 'SAMRANDA MARKET'}
            </p>
            <p className="text-[10px] font-semibold text-ink-muted whitespace-nowrap">
              {isAr ? 'شريط التطبيق العلوي' : 'App Header Blueprint'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <IconButton label={isAr ? 'الإشعارات' : 'Notifications'} count={0}>
            <Bell className="w-[18px] h-[18px]" />
          </IconButton>
          <IconButton label={isAr ? 'السلة' : 'Cart'} count={0}>
            <ShoppingCart className="w-[18px] h-[18px]" />
          </IconButton>
          <IconButton label={isAr ? 'الحساب' : 'Account'} tone="brand">
            <User className="w-[18px] h-[18px]" />
          </IconButton>
        </div>
      </div>

      {/* Neutral Empty Workspace Slot (No demo products or stores) */}
      <div className="px-5 py-8 sm:px-8 sm:py-10 text-center space-y-2">
        <p className="text-sm font-bold text-ink">
          {isAr
            ? 'منطقة عرض المحتوى المستقبلية'
            : 'Future Page Content Canvas'}
        </p>
        <p className="text-xs text-ink-muted max-w-md mx-auto leading-relaxed">
          {isAr
            ? `التبويب النشط حالياً: ${navItems.find((n) => n.id === activeTab)?.label} · اتجاه التخطيط: ${isRTL ? 'RTL (يمين إلى يسار)' : 'LTR (يسار إلى يمين)'}`
            : `Active tab: ${navItems.find((n) => n.id === activeTab)?.label} · Layout direction: ${isRTL ? 'RTL' : 'LTR'}`}
        </p>
      </div>

      {/* Mobile Bottom Navigation Pattern with Center Elevated Home Button */}
      <div className="bg-surface border-t border-edge px-3 pt-2 pb-3">
        <div className="grid grid-cols-5 items-end max-w-lg mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            if (item.center) {
              return (
                <div key={item.id} className="flex flex-col items-center -mt-6">
                  <button
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    aria-label={item.label}
                    className={`w-14 h-14 rounded-full flex flex-col items-center justify-center cursor-pointer transition-transform duration-150 active:scale-95 ring-4 ring-surface shadow-[var(--shadow-brand)] ${
                      active
                        ? 'bg-primary text-on-brand'
                        : 'bg-primary-soft text-primary-text hover:bg-primary hover:text-on-brand'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                  <span
                    className={`mt-1 text-[11px] font-bold whitespace-nowrap ${
                      active ? 'text-primary-text' : 'text-ink-muted'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl cursor-pointer transition-colors duration-150 ${
                  active
                    ? 'text-primary-text font-bold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
