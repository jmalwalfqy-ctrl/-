/**
 * Official design tokens for SAMRANDA MARKET (سمرندا ماركت).
 * Exported as typed constants so all future pages share a single source of truth.
 */

export const BRAND_INFO = {
  nameAr: 'سمرندا ماركت',
  nameEn: 'SAMRANDA MARKET',
  sloganAr: 'كل التجارة في مكان واحد',
  sloganEn: 'All Commerce in One Place',
  versionLabelAr: 'النظام البصري الأساسي',
  versionLabelEn: 'Core Visual Identity',
} as const;

export interface ColorSwatch {
  token: string;
  cssVar?: string;
  hex: string;
  darkHex?: string;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  textOnSwatch: 'light' | 'dark';
  contrastNote?: string;
}

export const PRIMARY_COLORS: ColorSwatch[] = [
  {
    token: 'brand-700',
    cssVar: '--brand-primary-hover',
    hex: '#5219A8',
    nameAr: 'بنفسجي عميق',
    nameEn: 'Deep Royal Purple',
    roleAr: 'حالة التمرير والعناوين التوكيدية',
    roleEn: 'Hover states and emphatic headings',
    textOnSwatch: 'light',
    contrastNote: '10.6:1 / White',
  },
  {
    token: 'brand-600',
    cssVar: '--brand-primary',
    hex: '#6422C8',
    nameAr: 'بنفسجي سمرندا الأساسي',
    nameEn: 'Samranda Primary Purple',
    roleAr: 'الأزرار الرئيسية، الشعار، والتنقل النشط',
    roleEn: 'Primary actions, brand mark, active nav',
    textOnSwatch: 'light',
    contrastNote: '8.4:1 / White',
  },
  {
    token: 'brand-500',
    hex: '#7C3AED',
    nameAr: 'بنفسجي مضيء',
    nameEn: 'Luminous Violet',
    roleAr: 'اللون الأساسي في الوضع الليلي والتدرجات',
    roleEn: 'Dark mode primary and gradients',
    textOnSwatch: 'light',
    contrastNote: '5.7:1 / White',
  },
  {
    token: 'brand-100',
    cssVar: '--brand-soft',
    hex: '#EDE9FE',
    nameAr: 'لافندر ناعم',
    nameEn: 'Soft Lavender',
    roleAr: 'خلفيات التحديد الهادئة والحالات النشطة',
    roleEn: 'Subtle highlights and active fills',
    textOnSwatch: 'dark',
    contrastNote: '9.8:1 / Brand 900',
  },
];

export const SUPPORTING_COLORS: ColorSwatch[] = [
  {
    token: 'gold-400',
    cssVar: '--accent-yellow',
    hex: '#FACC15',
    nameAr: 'أصفر مشرق',
    nameEn: 'Sun Yellow',
    roleAr: 'أزرار الدعوة داخل البنفسجي وإبراز الشعار',
    roleEn: 'Hero highlight text and CTA on purple',
    textOnSwatch: 'dark',
    contrastNote: '10.1:1 / Brand 900',
  },
  {
    token: 'amber-500',
    cssVar: '--accent-gold',
    hex: '#F59E0B',
    nameAr: 'ذهبي متوازن',
    nameEn: 'Warm Gold',
    roleAr: 'تدرج الحقيبة، النجوم، وعناصر التمييز',
    roleEn: 'Logo gradient, rating stars, accents',
    textOnSwatch: 'dark',
    contrastNote: '8.2:1 / Ink',
  },
  {
    token: 'orange-500',
    cssVar: '--accent-orange',
    hex: '#F97316',
    nameAr: 'برتقالي حيوي',
    nameEn: 'Tangerine Orange',
    roleAr: 'دفء الشعار وعدادات التنبيه الفورية',
    roleEn: 'Bag warmth and notification counters',
    textOnSwatch: 'dark',
    contrastNote: '6.1:1 / Ink',
  },
  {
    token: 'white',
    cssVar: '--surface-card',
    hex: '#FFFFFF',
    nameAr: 'أبيض نقي',
    nameEn: 'Pure White',
    roleAr: 'أسطح البطاقات والوضوح العام في الوضع النهاري',
    roleEn: 'Card surfaces and clean daylight clarity',
    textOnSwatch: 'dark',
    contrastNote: '17.6:1 / Ink',
  },
];

export const NEUTRAL_TOKENS: ColorSwatch[] = [
  {
    token: 'canvas',
    cssVar: '--surface-canvas',
    hex: '#FAF9FD',
    darkHex: '#0F0B1A',
    nameAr: 'خلفية الصفحة',
    nameEn: 'Page Canvas',
    roleAr: '60% من المساحة البصرية',
    roleEn: '60% dominant canvas field',
    textOnSwatch: 'dark',
  },
  {
    token: 'surface',
    cssVar: '--surface-card',
    hex: '#FFFFFF',
    darkHex: '#181228',
    nameAr: 'سطح البطاقة',
    nameEn: 'Card Surface',
    roleAr: '30% حاويات ومناطق المحتوى',
    roleEn: '30% structural containers',
    textOnSwatch: 'dark',
  },
  {
    token: 'surface-subtle',
    cssVar: '--surface-subtle',
    hex: '#F2EFF8',
    darkHex: '#221A36',
    nameAr: 'سطح ثانوي',
    nameEn: 'Subtle Well',
    roleAr: 'حقول الإدخال والتبويبات',
    roleEn: 'Inputs and segmented controls',
    textOnSwatch: 'dark',
  },
  {
    token: 'edge',
    cssVar: '--border-subtle',
    hex: '#E6E0F0',
    darkHex: '#2E2447',
    nameAr: 'حد فاصل رفيع',
    nameEn: 'Hairline Border',
    roleAr: 'فواصل هادئة بدون تكدّس',
    roleEn: 'Subtle clean dividers',
    textOnSwatch: 'dark',
  },
  {
    token: 'ink',
    cssVar: '--ink-primary',
    hex: '#1B1429',
    darkHex: '#F6F4FB',
    nameAr: 'لون النص الأساسي',
    nameEn: 'Primary Ink',
    roleAr: 'العناوين والنصوص عالية الوضوح',
    roleEn: 'Headings and high-legibility prose',
    textOnSwatch: 'light',
  },
  {
    token: 'ink-secondary',
    cssVar: '--ink-secondary',
    hex: '#514766',
    darkHex: '#CBC3DE',
    nameAr: 'لون النص الثانوي',
    nameEn: 'Secondary Ink',
    roleAr: 'الأوصاف والتسميات التوضيحية',
    roleEn: 'Descriptions and supporting labels',
    textOnSwatch: 'light',
  },
];

export const TYPOGRAPHY_SCALE = [
  {
    id: 'display',
    family: 'Cairo',
    weight: '800',
    size: 'clamp(2rem, 4vw, 3.25rem)',
    lineHeight: '1.2',
    labelAr: 'عنوان رئيسي (Display)',
    labelEn: 'Display Headline',
    sampleAr: 'كل التجارة في مكان واحد',
    sampleEn: 'All Commerce in One Place',
  },
  {
    id: 'h2',
    family: 'Cairo',
    weight: '700',
    size: '1.75rem / 28px',
    lineHeight: '1.3',
    labelAr: 'عنوان قسم (H2)',
    labelEn: 'Section Heading (H2)',
    sampleAr: 'نظام موحّد للأنشطة التجارية المتعددة',
    sampleEn: 'Unified system for multi-vendor commerce',
  },
  {
    id: 'h3',
    family: 'Cairo',
    weight: '700',
    size: '1.25rem / 20px',
    lineHeight: '1.4',
    labelAr: 'عنوان فرعي (H3)',
    labelEn: 'Subsection Title (H3)',
    sampleAr: 'مكونات جاهزة للاستخدام في جميع الصفحات',
    sampleEn: 'Reusable components across every screen',
  },
  {
    id: 'body',
    family: 'IBM Plex Sans Arabic',
    weight: '400',
    size: '1rem / 16px',
    lineHeight: '1.65',
    labelAr: 'نص أساسي (Body)',
    labelEn: 'Body Text',
    sampleAr:
      'تم اختيار الخط العربي بعناية لتحقيق أقصى قدر من الوضوح والراحة البصرية على شاشات الهواتف والكمبيوتر مع دعم كامل للأرقام المتناسقة.',
    sampleEn:
      'Paired for effortless bilingual legibility across mobile, tablet, and desktop screens with balanced rhythm and tabular numerals.',
  },
  {
    id: 'meta',
    family: 'IBM Plex Sans Arabic',
    weight: '500',
    size: '0.8125rem / 13px',
    lineHeight: '1.5',
    labelAr: 'نصوص مساندة (Caption)',
    labelEn: 'Caption & Labels',
    sampleAr: 'تاريخ التحديث · النسخة المعتمدة · 2026',
    sampleEn: 'Updated · Approved Guideline · 2026',
  },
] as const;

export const RADIUS_SCALE = [
  { name: 'sm', px: '8px', className: 'rounded-lg', usageAr: 'حقول صغيرة وشارات رقمية', usageEn: 'Small inputs & counters' },
  { name: 'md', px: '12px', className: 'rounded-xl', usageAr: 'أزرار وحقول إدخال', usageEn: 'Buttons & form fields' },
  { name: 'lg', px: '16px', className: 'rounded-2xl', usageAr: 'البطاقات واللوحات', usageEn: 'Cards & panels' },
  { name: 'xl', px: '24px', className: 'rounded-3xl', usageAr: 'بانر الهوية الرئيسي', usageEn: 'Hero showcase frame' },
  { name: 'full', px: '9999px', className: 'rounded-full', usageAr: 'شريط البحث والأيقونات الدائرية', usageEn: 'Search pill & icon buttons' },
] as const;

export const SPACING_SCALE = [
  { token: '1', px: 4, useAr: 'فجوة دقيقة بين الأيقونة والنص', useEn: 'Tight icon-to-label gap' },
  { token: '2', px: 8, useAr: 'تباعد العناصر المتجاورة', useEn: 'Inline sibling gap' },
  { token: '3', px: 12, useAr: 'تباعد داخل حقول النماذج', useEn: 'Form control padding' },
  { token: '4', px: 16, useAr: 'الهامش الأدنى داخل البطاقات', useEn: 'Minimum card padding' },
  { token: '6', px: 24, useAr: 'تباعد شبكات العناصر', useEn: 'Grid gutters' },
  { token: '8', px: 32, useAr: 'فصل المجموعات داخل القسم', useEn: 'Intra-section rhythm' },
  { token: '12', px: 48, useAr: 'فصل الأقسام الرئيسية', useEn: 'Section vertical spacing' },
] as const;
