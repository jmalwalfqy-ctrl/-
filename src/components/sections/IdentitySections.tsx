import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { useBrandPreferences } from '@/src/context/BrandPreferencesContext';
import {
  NEUTRAL_TOKENS,
  PRIMARY_COLORS,
  RADIUS_SCALE,
  SPACING_SCALE,
  SUPPORTING_COLORS,
  TYPOGRAPHY_SCALE,
  type ColorSwatch,
} from '@/src/design-system/tokens';
import {
  SamrandaLogo,
  SamrandaMark,
  buildSamrandaMarkSvgString,
  downloadPngFromSvg,
  downloadSvgFile,
} from '@/src/components/brand/SamrandaLogo';
import {
  AppShellBlueprint,
  Button,
  IconButton,
  SearchBar,
  SectionHeader,
  SegmentedTabs,
  SemanticAlert,
  SurfaceCard,
  TextField,
  ToggleSwitch,
} from '@/src/components/ui/Primitives';

/* =========================================================================
   1. Logo System & App Icon Suite
   ========================================================================= */
export function LogoSystemSection() {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  const handleDownloadSvg = (
    id: string,
    mode: 'color' | 'mono-light' | 'mono-dark' | 'app-icon-purple' | 'app-icon-white' | 'app-icon-dark',
    filename: string
  ) => {
    downloadSvgFile(buildSamrandaMarkSvgString({ mode, size: 512 }), filename);
    setDownloadedId(id);
    window.setTimeout(() => setDownloadedId(null), 1800);
  };

  const handleDownloadPng = (
    id: string,
    mode: 'color' | 'app-icon-purple' | 'app-icon-white' | 'app-icon-dark',
    filename: string
  ) => {
    downloadPngFromSvg(buildSamrandaMarkSvgString({ mode, size: 1024 }), filename, 1024);
    setDownloadedId(id);
    window.setTimeout(() => setDownloadedId(null), 1800);
  };

  const appIcons = [
    {
      id: 'icon-purple',
      mode: 'app-icon-purple' as const,
      bg: 'bg-[#5219A8]',
      border: 'border-transparent',
      labelAr: 'أيقونة بنفسجية',
      labelEn: 'Primary App Icon',
      noteAr: 'مقترحة لمتاجر التطبيقات',
      noteEn: 'Recommended for app stores',
    },
    {
      id: 'icon-white',
      mode: 'app-icon-white' as const,
      bg: 'bg-white',
      border: 'border-[#E6E0F0]',
      labelAr: 'أيقونة بيضاء',
      labelEn: 'Light App Icon',
      noteAr: 'مثالية للخلفيات الملونة والداكنة',
      noteEn: 'Ideal for light system docks',
    },
    {
      id: 'icon-dark',
      mode: 'app-icon-dark' as const,
      bg: 'bg-[#181228]',
      border: 'border-[#2E2447]',
      labelAr: 'أيقونة ليلية',
      labelEn: 'Dark App Icon',
      noteAr: 'متوافقة مع الوضع الليلي',
      noteEn: 'Matched for dark mode UI',
    },
  ];

  return (
    <section id="logo" className="scroll-mt-24 space-y-6">
      <SectionHeader
        title={isAr ? 'الشعار وأيقونة التطبيق' : 'Logo System & App Icons'}
        description={
          isAr
            ? 'حقيبة التسوّق المائلة بتدرّج الأصفر والبرتقالي والبنفسجي مع حرف S الانسيابي — جاهزة للتطبيق والموقع والطباعة.'
            : 'Dynamic rounded shopping bag blending sun yellow, orange, and royal purple with a sweeping S monogram — ready for app, web, and print.'
        }
      />

      {/* Primary Lockups */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <SurfaceCard className="lg:col-span-7 flex flex-col justify-between gap-8 min-h-[260px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-ink-muted">
              {isAr ? 'الشعار الأفقي الرسمي · وضع نهاري / ليلي' : 'Primary Horizontal Lockup'}
            </span>
            <span className="text-xs font-mono text-ink-muted tabular-nums">128 × 128</span>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-around gap-8 py-4">
            <SamrandaLogo variant="horizontal" size={56} />
            <SamrandaLogo variant="stacked" size={62} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-edge">
            <p className="text-xs text-ink-muted">
              {isAr
                ? 'مساحة الأمان حول الشعار: ربع عرض الأيقونة كحد أدنى'
                : 'Minimum clear space: 25% of mark width on all sides'}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                startIcon={
                  downloadedId === 'main-svg' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )
                }
                onClick={() =>
                  handleDownloadSvg('main-svg', 'color', 'samranda-market-logo.svg')
                }
              >
                {downloadedId === 'main-svg'
                  ? isAr
                    ? 'تم التنزيل'
                    : 'Saved'
                  : 'SVG'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                startIcon={
                  downloadedId === 'main-png' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )
                }
                onClick={() =>
                  handleDownloadPng('main-png', 'color', 'samranda-market-logo-1024.png')
                }
              >
                {downloadedId === 'main-png'
                  ? isAr
                    ? 'تم التنزيل'
                    : 'Saved'
                  : 'PNG 1024px'}
              </Button>
            </div>
          </div>
        </SurfaceCard>

        {/* Monochrome & Inverted Treatments */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
          <div className="rounded-2xl bg-[#5219A8] p-6 flex items-center justify-between gap-4 border border-transparent">
            <SamrandaLogo variant="horizontal" size={44} inverted />
            <button
              type="button"
              onClick={() =>
                handleDownloadSvg('mono-light', 'mono-light', 'samranda-mark-white.svg')
              }
              className="text-xs font-semibold text-[#FDE047] hover:text-white whitespace-nowrap shrink-0 cursor-pointer underline underline-offset-4 transition-colors"
            >
              {downloadedId === 'mono-light'
                ? isAr
                  ? 'تم'
                  : 'Saved'
                : isAr
                ? 'تنزيل أبيض'
                : 'Save SVG'}
            </button>
          </div>
          <div className="rounded-2xl bg-surface-subtle p-6 flex items-center justify-between gap-4 border border-edge">
            <div className="inline-flex items-center gap-3 shrink-0">
              <SamrandaMark size={44} mode="mono-dark" />
              <div className="leading-tight">
                <p className="font-display font-extrabold text-base text-[#1B1429] dark:text-[#F6F4FB]">
                  {isAr ? 'سمرندا ماركت' : 'SAMRANDA'}
                </p>
                <p className="text-[11px] font-semibold text-ink-muted">
                  {isAr ? 'نسخة أحادية اللون' : 'Monochrome Mark'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                handleDownloadSvg('mono-dark', 'mono-dark', 'samranda-mark-dark.svg')
              }
              className="text-xs font-semibold text-primary-text hover:opacity-80 whitespace-nowrap shrink-0 cursor-pointer underline underline-offset-4 transition-opacity"
            >
              {downloadedId === 'mono-dark'
                ? isAr
                  ? 'تم'
                  : 'Saved'
                : isAr
                ? 'تنزيل أحادي'
                : 'Save SVG'}
            </button>
          </div>
        </div>
      </div>

      {/* App Icon Squircles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {appIcons.map((item) => (
          <SurfaceCard key={item.id} className="flex flex-col items-center text-center gap-4">
            <div
              className={`w-24 h-24 rounded-[26px] ${item.bg} border ${item.border} flex items-center justify-center shadow-[var(--shadow-card)]`}
            >
              <SamrandaMark size={64} />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-ink">
                {isAr ? item.labelAr : item.labelEn}
              </h3>
              <p className="text-xs text-ink-muted">
                {isAr ? item.noteAr : item.noteEn}
              </p>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  handleDownloadSvg(item.id, item.mode, `samranda-${item.id}.svg`)
                }
                className="text-xs font-semibold text-primary-text hover:underline underline-offset-4 cursor-pointer"
              >
                {downloadedId === item.id ? (isAr ? 'تم التنزيل' : 'Saved') : 'SVG'}
              </button>
              <span className="text-edge-strong" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() =>
                  handleDownloadPng(`${item.id}-png`, item.mode, `samranda-${item.id}-1024.png`)
                }
                className="text-xs font-semibold text-primary-text hover:underline underline-offset-4 cursor-pointer"
              >
                {downloadedId === `${item.id}-png`
                  ? isAr
                    ? 'تم التنزيل'
                    : 'Saved'
                  : 'PNG 1024px'}
              </button>
            </div>
          </SurfaceCard>
        ))}
      </div>
    </section>
  );
}

/* =========================================================================
   2. Color System (Light & Dark Mode)
   ========================================================================= */
function SwatchTile({
  swatch,
  copiedHex,
  onCopy,
}: {
  swatch: ColorSwatch;
  copiedHex: string | null;
  onCopy: (hex: string) => void;
}) {
  const { locale, isDark } = useBrandPreferences();
  const isAr = locale === 'ar';
  const activeHex = isDark && swatch.darkHex ? swatch.darkHex : swatch.hex;
  const isCopied = copiedHex === activeHex;
  const lightLabel =
    swatch.token === 'ink' || swatch.token === 'ink-secondary'
      ? !isDark
      : swatch.textOnSwatch === 'light';

  return (
    <button
      type="button"
      onClick={() => onCopy(activeHex)}
      className="group text-start flex flex-col rounded-2xl border border-edge bg-surface overflow-hidden cursor-pointer transition-all duration-150 hover:border-edge-strong hover:shadow-[var(--shadow-card)] hover:-translate-y-0.5"
    >
      <div
        className="h-24 w-full px-4 py-3 flex flex-col justify-between transition-colors duration-150"
        style={{ backgroundColor: activeHex }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            dir="ltr"
            className={`font-mono text-xs font-semibold tabular-nums ${
              lightLabel ? 'text-white' : 'text-[#1B1429]'
            }`}
          >
            {activeHex}
          </span>
          <span
            className={`opacity-80 group-hover:opacity-100 transition-opacity ${
              lightLabel ? 'text-white' : 'text-[#1B1429]'
            }`}
          >
            {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </span>
        </div>
        {swatch.contrastNote && (
          <span
            dir="ltr"
            className={`text-[11px] font-mono tabular-nums ${
              lightLabel ? 'text-white/85' : 'text-[#1B1429]/75'
            }`}
          >
            {swatch.contrastNote}
          </span>
        )}
      </div>
      <div className="p-4 space-y-1">
        <p className="text-sm font-bold text-ink">
          {isAr ? swatch.nameAr : swatch.nameEn}
        </p>
        <p className="text-xs text-ink-secondary leading-relaxed">
          {isAr ? swatch.roleAr : swatch.roleEn}
        </p>
        <p dir="ltr" className="text-[11px] font-mono text-ink-muted pt-1 truncate">
          {isCopied
            ? isAr
              ? 'تم نسخ الكود'
              : 'Copied to clipboard'
            : swatch.cssVar ?? swatch.token}
        </p>
      </div>
    </button>
  );
}

export function ColorSystemSection() {
  const { locale, isDark, toggleTheme } = useBrandPreferences();
  const isAr = locale === 'ar';
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const handleCopy = (hex: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(hex).catch(() => {});
    }
    setCopiedHex(hex);
    window.setTimeout(() => setCopiedHex(null), 1600);
  };

  return (
    <section id="colors" className="scroll-mt-24 space-y-8">
      <SectionHeader
        title={isAr ? 'نظام الألوان والوضع الليلي' : 'Color Palette & Theme Modes'}
        description={
          isAr
            ? 'توزيع متوازن بنسبة 60% خلفيات محايدة، 30% أسطح وهيكلة، و10% ألوان علامة بارزة. انقر على أي لون لنسخ قيمته.'
            : 'Balanced 60-30-10 allocation pairing Royal Purple with White, Gold, Yellow, and Tangerine Orange. Click any swatch to copy its hex value.'
        }
        actionLabel={
          isDark
            ? isAr
              ? 'معاينة الوضع النهاري'
              : 'Switch to Light'
            : isAr
            ? 'معاينة الوضع الليلي'
            : 'Switch to Dark'
        }
        onAction={toggleTheme}
      />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-ink">
            {isAr ? '01. اللون الأساسي — البنفسجي الملكي' : '01. Primary — Royal Purple'}
          </h3>
          <span className="text-xs text-ink-muted">
            {isAr ? 'للأزرار والتنقل والتمييز الرئيسي' : 'Primary actions & navigation'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PRIMARY_COLORS.map((swatch) => (
            <SwatchTile
              key={swatch.token}
              swatch={swatch}
              copiedHex={copiedHex}
              onCopy={handleCopy}
            />
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-ink">
            {isAr
              ? '02. الألوان المساندة — الأصفر والذهبي والبرتقالي والأبيض'
              : '02. Supporting — Yellow, Gold, Orange & White'}
          </h3>
          <span className="text-xs text-ink-muted">
            {isAr ? 'لإبراز الشعار والدعوات والتنبيهات' : 'Hero highlights, accents & surfaces'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SUPPORTING_COLORS.map((swatch) => (
            <SwatchTile
              key={swatch.token}
              swatch={swatch}
              copiedHex={copiedHex}
              onCopy={handleCopy}
            />
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-ink">
            {isAr
              ? `03. الأسطح المحايدة (${isDark ? 'الوضع الليلي النشط' : 'الوضع النهاري النشط'})`
              : `03. Semantic Neutrals (${isDark ? 'Dark Mode Active' : 'Light Mode Active'})`}
          </h3>
          <span className="text-xs text-ink-muted">
            {isAr ? 'تتغير تلقائياً عند التبديل' : 'Adapts automatically with theme'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {NEUTRAL_TOKENS.map((swatch) => (
            <SwatchTile
              key={swatch.token}
              swatch={swatch}
              copiedHex={copiedHex}
              onCopy={handleCopy}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   3. Typography, Spacing & Radius System
   ========================================================================= */
export function TypographySection() {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';

  return (
    <section id="typography" className="scroll-mt-24 space-y-8">
      <SectionHeader
        title={isAr ? 'الخطوط والقياسات البصرية' : 'Typography & Spatial Scale'}
        description={
          isAr
            ? 'اعتماد خط Cairo للعناوين الرئيسية وخط IBM Plex Sans Arabic للنصوص، مع خط IBM Plex Mono لأكواد الألوان والقياسات.'
            : 'Paired Cairo display headlines with IBM Plex Sans Arabic body copy and IBM Plex Mono strictly for tokens and tabular values.'
        }
      />

      {/* Font Pairing Summary */}
      <SurfaceCard className="divide-y divide-edge p-0 overflow-hidden">
        {TYPOGRAPHY_SCALE.map((row) => {
          const isDisplay = row.id === 'display' || row.id === 'h2' || row.id === 'h3';
          return (
            <div
              key={row.id}
              className="p-6 flex flex-col lg:flex-row lg:items-baseline gap-4 lg:gap-8"
            >
              <div className="lg:w-64 shrink-0 space-y-1">
                <p className="text-sm font-bold text-ink">
                  {isAr ? row.labelAr : row.labelEn}
                </p>
                <p className="text-xs font-mono text-ink-muted tabular-nums">
                  {row.family} · {row.weight} · {row.size}
                </p>
              </div>
              <p
                className={`flex-1 min-w-0 text-ink ${
                  isDisplay ? 'font-display' : 'font-sans'
                } ${
                  row.id === 'display'
                    ? 'text-3xl sm:text-4xl font-extrabold leading-tight'
                    : row.id === 'h2'
                    ? 'text-2xl sm:text-[28px] font-bold leading-snug'
                    : row.id === 'h3'
                    ? 'text-xl font-bold leading-snug'
                    : row.id === 'body'
                    ? 'text-base leading-relaxed text-ink-secondary max-w-2xl'
                    : 'text-[13px] font-medium text-ink-muted'
                }`}
              >
                {isAr ? row.sampleAr : row.sampleEn}
              </p>
            </div>
          );
        })}
      </SurfaceCard>

      {/* Radius & Spacing Tokens */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <SurfaceCard className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-ink">
              {isAr ? 'مقياس الحواف الدائرية' : 'Border Radius Scale'}
            </h3>
            <span className="text-xs font-mono text-ink-muted">px</span>
          </div>
          <div className="space-y-4">
            {RADIUS_SCALE.map((r) => (
              <div key={r.name} className="flex items-center gap-4">
                <div
                  className={`w-12 h-12 shrink-0 bg-primary-soft border border-primary ${r.className}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-mono font-semibold text-ink">
                      {r.name}
                    </span>
                    <span className="text-xs font-mono text-ink-muted tabular-nums">
                      {r.px}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary truncate">
                    {isAr ? r.usageAr : r.usageEn}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-ink">
              {isAr ? 'مقياس المسافات والتباعد' : 'Spacing Rhythm'}
            </h3>
            <span className="text-xs font-mono text-ink-muted">4px grid</span>
          </div>
          <div className="space-y-4">
            {SPACING_SCALE.map((s) => (
              <div key={s.token} className="flex items-center gap-4">
                <span className="w-10 text-xs font-mono font-semibold text-ink-muted tabular-nums shrink-0">
                  {s.px}px
                </span>
                <div className="flex-1 min-w-0 flex items-center gap-3">
                  <div
                    className="h-3 rounded-full bg-primary shrink-0"
                    style={{ width: `${Math.max(12, s.px * 2.6)}px` }}
                  />
                  <span className="text-xs text-ink-secondary truncate">
                    {isAr ? s.useAr : s.useEn}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      </div>
    </section>
  );
}

/* =========================================================================
   4. Reusable Components Library (NO demo stores or demo products!)
   ========================================================================= */
export function ComponentsSection() {
  const { locale, isRTL } = useBrandPreferences();
  const isAr = locale === 'ar';

  const [searchQuery, setSearchQuery] = useState('');
  const [filterNotified, setFilterNotified] = useState(false);
  const [activeSegment, setActiveSegment] = useState<'all' | 'forms' | 'states'>('all');
  const [toggleValue, setToggleValue] = useState(true);
  const [shellTab, setShellTab] = useState('home');
  const [textValue, setTextValue] = useState('');

  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <section id="components" className="scroll-mt-24 space-y-8">
      <SectionHeader
        title={isAr ? 'مكونات التصميم المشتركة' : 'Reusable Component Library'}
        description={
          isAr
            ? 'نماذج تفاعلية جاهزة للاستخدام في جميع صفحات التطبيق القادمة. هذه المرحلة لا تتضمن أي متاجر أو منتجات تجريبية.'
            : 'Interactive building blocks ready for all future application pages. No demo stores or sample products are included in this foundation phase.'
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <SegmentedTabs
          ariaLabel={isAr ? 'تصفية المكونات' : 'Filter components'}
          value={activeSegment}
          onChange={setActiveSegment}
          items={[
            { value: 'all', label: isAr ? 'الكل' : 'All' },
            { value: 'forms', label: isAr ? 'الأزرار والمدخلات' : 'Buttons & Forms' },
            { value: 'states', label: isAr ? 'الحالات والهيكلة' : 'States & Shell' },
          ]}
        />
        <span className="text-xs text-ink-muted">
          {isAr
            ? 'جميع المكونات متوافقة مع RTL وLTR والوضع الليلي'
            : 'All components support RTL, LTR, Light & Dark modes'}
        </span>
      </div>

      {(activeSegment === 'all' || activeSegment === 'forms') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Buttons & Action Variants */}
          <SurfaceCard className="space-y-6">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-ink">
                {isAr ? 'الأزرار والإجراءات' : 'Buttons & Actions'}
              </h3>
              <p className="text-xs text-ink-muted">
                {isAr
                  ? 'ارتفاع قياسي 44px لراحة اللمس على الهواتف والأجهزة اللوحية'
                  : 'Minimum 44px touch targets for mobile and tablet ergonomics'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" endIcon={<ArrowIcon className="w-4 h-4" />}>
                {isAr ? 'إجراء أساسي' : 'Primary Action'}
              </Button>
              <Button variant="gold" endIcon={<ArrowIcon className="w-4 h-4" />}>
                {isAr ? 'دعوة مميزة' : 'Featured CTA'}
              </Button>
              <Button variant="secondary">{isAr ? 'ثانوي' : 'Secondary'}</Button>
              <Button variant="outline">{isAr ? 'محدّد' : 'Outline'}</Button>
              <Button variant="ghost">{isAr ? 'شفاف' : 'Ghost'}</Button>
              <Button variant="danger" size="sm">
                {isAr ? 'إجراء حساس' : 'Destructive'}
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-edge">
              <IconButton label={isAr ? 'زر أيقونة أساسي' : 'Primary icon button'} tone="brand">
                <Layers className="w-5 h-5" />
              </IconButton>
              <IconButton label={isAr ? 'زر أيقونة محايد' : 'Neutral icon button'} count={3}>
                <ShieldCheck className="w-5 h-5" />
              </IconButton>
              <ToggleSwitch
                checked={toggleValue}
                onChange={setToggleValue}
                label={isAr ? 'مفتاح تبديل تفاعلي' : 'Interactive toggle switch'}
              />
            </div>
          </SurfaceCard>

          {/* Search & Form Controls */}
          <SurfaceCard className="space-y-6">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-ink">
                {isAr ? 'حقول البحث والنماذج' : 'Search & Form Controls'}
              </h3>
              <p className="text-xs text-ink-muted">
                {isAr
                  ? 'شريط البحث الدائري المستوحى من المرجع مع زر التصفية البنفسجي'
                  : 'Rounded search field paired with primary filter trigger'}
              </p>
            </div>
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={isAr ? 'نص البحث الإرشادي...' : 'Search placeholder...'}
              filterLabel={isAr ? 'خيارات التصفية' : 'Filter options'}
              onFilterClick={() => {
                setFilterNotified(true);
                window.setTimeout(() => setFilterNotified(false), 1800);
              }}
            />
            {filterNotified && (
              <p className="text-xs font-semibold text-primary-text">
                {isAr
                  ? 'تم تفعيل حدث زر التصفية (جاهز للربط لاحقاً)'
                  : 'Filter trigger handler fired (ready to bind in future pages)'}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextField
                label={isAr ? 'حقل إدخال قياسي' : 'Standard Input'}
                placeholder={isAr ? 'أدخل القيمة هنا' : 'Enter value'}
                helperText={isAr ? 'نص مساعد اختياري' : 'Optional helper note'}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
              />
              <TextField
                label={isAr ? 'حالة خطأ التحقق' : 'Validation Error State'}
                defaultValue=""
                placeholder={isAr ? 'حقل مطلوب' : 'Required field'}
                errorText={isAr ? 'يرجى استكمال هذا الحقل' : 'This field is required'}
              />
            </div>
          </SurfaceCard>
        </div>
      )}

      {(activeSegment === 'all' || activeSegment === 'states') && (
        <div className="space-y-6">
          {/* Semantic Alerts + Structural Empty Card Anatomy */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <SurfaceCard className="lg:col-span-7 space-y-4">
              <h3 className="text-lg font-bold text-ink">
                {isAr ? 'تنبيهات وحالات النظام' : 'Semantic Feedback States'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <SemanticAlert
                  tone="success"
                  title={isAr ? 'عملية ناجحة' : 'Success State'}
                  description={isAr ? 'تم حفظ الإعدادات بنجاح.' : 'Settings saved successfully.'}
                />
                <SemanticAlert
                  tone="warning"
                  title={isAr ? 'تنبيه مراجعة' : 'Warning State'}
                  description={isAr ? 'تحقق من القيمة قبل المتابعة.' : 'Verify details before continuing.'}
                />
                <SemanticAlert
                  tone="danger"
                  title={isAr ? 'تعذّر التنفيذ' : 'Error State'}
                  description={isAr ? 'حدث خطأ، يرجى إعادة المحاولة.' : 'Action failed. Please try again.'}
                />
                <SemanticAlert
                  tone="info"
                  title={isAr ? 'معلومة إرشادية' : 'Info State'}
                  description={isAr ? 'ستظهر البيانات الفعلية في المراحل القادمة.' : 'Live data will connect in upcoming phases.'}
                />
              </div>
            </SurfaceCard>

            {/* Reusable Empty Card Blueprint (Zero fake products or stores) */}
            <SurfaceCard className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-ink">
                  {isAr ? 'هيكل بطاقة فارغ (قابل لإعادة الاستخدام)' : 'Empty Card Anatomy'}
                </h3>
                <p className="text-xs text-ink-muted">
                  {isAr
                    ? 'قالب تخطيط موحّد دون بيانات أو متاجر تجريبية'
                    : 'Reusable layout blueprint with zero demo data'}
                </p>
              </div>
              <div className="rounded-2xl border border-dashed border-edge-strong bg-canvas p-4 space-y-3">
                <div className="h-24 rounded-xl bg-surface-subtle flex items-center justify-center gap-2 text-ink-muted">
                  <ImageIcon className="w-5 h-5" />
                  <span className="text-xs font-medium">
                    {isAr ? 'مساحة الوسائط (4:3)' : 'Media Slot (4:3)'}
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-ink">
                    {isAr ? 'عنوان العنصر الرئيسي' : 'Primary Slot Title'}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {isAr ? 'وصف مختصر · بيانات مساندة' : 'Concise summary · Metadata'}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-edge">
                  <span className="text-xs font-mono text-ink-muted">
                    {isAr ? 'منطقة القيمة' : 'Value Area'}
                  </span>
                  <span className="text-xs font-semibold text-primary-text">
                    {isAr ? 'زر الإجراء' : 'Action Slot'}
                  </span>
                </div>
              </div>
            </SurfaceCard>
          </div>

          {/* App Navigation Shell Blueprint */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-ink">
                {isAr
                  ? 'قالب التنقّل المتجاوب للتطبيق (شريط علوي وسفلي)'
                  : 'Responsive App Shell Blueprint'}
              </h3>
              <span className="text-xs text-ink-muted">
                {isAr
                  ? 'يحافظ على الزر الدائري البارز في المنتصف كما في المرجع'
                  : 'Preserves the elevated circular center Home button from the reference'}
              </span>
            </div>
            <AppShellBlueprint activeTab={shellTab} onTabChange={setShellTab} />
          </div>
        </div>
      )}
    </section>
  );
}
