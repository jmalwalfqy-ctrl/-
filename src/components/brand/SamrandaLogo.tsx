import { useId } from 'react';
import { useBrandPreferences } from '@/src/context/BrandPreferencesContext';

export type SamrandaLogoVariant =
  | 'mark'
  | 'horizontal'
  | 'stacked'
  | 'mono-light'
  | 'mono-dark';

interface SamrandaLogoProps {
  variant?: SamrandaLogoVariant;
  size?: number;
  className?: string;
  showEnglish?: boolean;
  inverted?: boolean;
  forceLightSurface?: boolean;
}

/**
 * Generates clean standalone SVG markup string for exporting/downloading the official mark.
 */
export function buildSamrandaMarkSvgString(options?: {
  mode?: 'color' | 'mono-light' | 'mono-dark' | 'app-icon-purple' | 'app-icon-white' | 'app-icon-dark';
  size?: number;
}): string {
  const mode = options?.mode ?? 'color';
  const size = options?.size ?? 512;

  const isColor = mode === 'color' || mode.startsWith('app-icon');
  const bgFill =
    mode === 'app-icon-purple'
      ? '#5219A8'
      : mode === 'app-icon-white'
      ? '#FFFFFF'
      : mode === 'app-icon-dark'
      ? '#181228'
      : null;

  const defs = isColor
    ? `<defs>
    <linearGradient id="samrandaBagBody" x1="18%" y1="12%" x2="88%" y2="92%">
      <stop offset="0%" stop-color="#FDE047"/>
      <stop offset="32%" stop-color="#F59E0B"/>
      <stop offset="60%" stop-color="#F97316"/>
      <stop offset="100%" stop-color="#6422C8"/>
    </linearGradient>
    <linearGradient id="samrandaBagWing" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#7C3AED"/>
      <stop offset="100%" stop-color="#4B159E"/>
    </linearGradient>
    <linearGradient id="samrandaHandle" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#5219A8"/>
      <stop offset="100%" stop-color="#8B5CF6"/>
    </linearGradient>
  </defs>`
    : '';

  const monoStroke = mode === 'mono-light' ? '#FFFFFF' : '#1B1429';
  const innerCutColor =
    mode === 'mono-light'
      ? '#5219A8'
      : mode === 'mono-dark'
      ? '#FFFFFF'
      : '#FFFFFF';

  const handleStroke = isColor
    ? mode === 'app-icon-purple'
      ? '#FDE047'
      : 'url(#samrandaHandle)'
    : monoStroke;

  const backgroundRect = bgFill
    ? `<rect x="0" y="0" width="128" height="128" rx="30" fill="${bgFill}"/>`
    : '';

  const transformGroup = bgFill ? `transform="translate(18 18) scale(0.71875)"` : '';

  const wingPath = isColor
    ? `<path d="M84 36 C103 44 114 68 109 93 C106 107 95 114 79 114 L52 114 C69 102 82 82 84 36 Z" fill="url(#samrandaBagWing)" opacity="0.96"/>`
    : '';

  const bodyFill = isColor ? 'url(#samrandaBagBody)' : monoStroke;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128" fill="none">
  ${defs}
  ${backgroundRect}
  <g ${transformGroup}>
    <!-- Shopping Bag Handle -->
    <path d="M44 40 V29 C44 17 53 10 64 10 C75 10 84 17 84 29 V40" stroke="${handleStroke}" stroke-width="7.5" stroke-linecap="round"/>
    <!-- Tilted Back Rim -->
    <path d="M29 38 C29 34 32 31 36 31 H85 C89 31 92 34 92 38 L94 48 H27 L29 38 Z" fill="${isColor ? '#F59E0B' : monoStroke}" opacity="${isColor ? '0.55' : '0.35'}"/>
    <!-- Curved Dynamic Purple Wing -->
    ${wingPath}
    <!-- Main Rounded Bag Body -->
    <path d="M28 38 C28.5 34.5 31.5 32 35 32 H87 C90.6 32 93.6 34.6 94 38.2 L99.5 89.5 C101.1 104 90.2 116 75.6 116 H45.8 C30.8 116 19.6 102.8 21.8 88 L28 38 Z" fill="${bodyFill}"/>
    <!-- Crisp Bottom Purple Sweep matching Reference Identity -->
    ${
      isColor
        ? `<path d="M21.8 92 C35 105 56 108 77 95 C89 87 96 73 98.4 58 L99.8 89.5 C101.2 104 90.3 116 75.6 116 H45.8 C31.7 116 21.1 104.9 21.8 92 Z" fill="url(#samrandaBagWing)"/>`
        : ''
    }
    <!-- Signature Flowing White "S" Emblem -->
    <path d="M78 52.5 C71 45 53 45.5 47.5 53.5 C43.2 59.8 47.6 67 57.5 69.8 L69.2 73 C77.6 75.4 81.2 81.8 76.8 88.2 C71.5 96 52.8 96.8 42.5 88.8" stroke="${innerCutColor}" stroke-width="11.5" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Subtle Warm Spark Accent inside Rim -->
    ${
      isColor
        ? `<circle cx="38" cy="46" r="3" fill="#FEF9C3" opacity="0.75"/>`
        : ''
    }
  </g>
</svg>`;
}

export function SamrandaMark({
  size = 44,
  mode = 'color',
  className = '',
}: {
  size?: number;
  mode?: 'color' | 'mono-light' | 'mono-dark';
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const isColor = mode === 'color';
  const monoColor = mode === 'mono-light' ? '#FFFFFF' : '#1B1429';
  const sStroke = mode === 'mono-light' ? '#5219A8' : '#FFFFFF';

  const bodyId = `sr-body-${uid}`;
  const wingId = `sr-wing-${uid}`;
  const handleId = `sr-handle-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {isColor && (
        <defs>
          <linearGradient id={bodyId} x1="16%" y1="10%" x2="88%" y2="92%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="34%" stopColor="#F59E0B" />
            <stop offset="62%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#6422C8" />
          </linearGradient>
          <linearGradient id={wingId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#4B159E" />
          </linearGradient>
          <linearGradient id={handleId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5219A8" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M44 40V29C44 17 53 10 64 10C75 10 84 17 84 29V40"
        stroke={isColor ? `url(#${handleId})` : monoColor}
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      <path
        d="M29 38C29 34 32 31 36 31H85C89 31 92 34 92 38L94 48H27L29 38Z"
        fill={isColor ? '#F59E0B' : monoColor}
        opacity={isColor ? 0.55 : 0.3}
      />
      {isColor && (
        <path
          d="M84 36C103 44 114 68 109 93C106 107 95 114 79 114H52C69 102 82 82 84 36Z"
          fill={`url(#${wingId})`}
          opacity="0.96"
        />
      )}
      <path
        d="M28 38C28.5 34.5 31.5 32 35 32H87C90.6 32 93.6 34.6 94 38.2L99.5 89.5C101.1 104 90.2 116 75.6 116H45.8C30.8 116 19.6 102.8 21.8 88L28 38Z"
        fill={isColor ? `url(#${bodyId})` : monoColor}
      />
      {isColor && (
        <path
          d="M21.8 92C35 105 56 108 77 95C89 87 96 73 98.4 58L99.8 89.5C101.2 104 90.3 116 75.6 116H45.8C31.7 116 21.1 104.9 21.8 92Z"
          fill={`url(#${wingId})`}
        />
      )}
      <path
        d="M78 52.5C71 45 53 45.5 47.5 53.5C43.2 59.8 47.6 67 57.5 69.8L69.2 73C77.6 75.4 81.2 81.8 76.8 88.2C71.5 96 52.8 96.8 42.5 88.8"
        stroke={sStroke}
        strokeWidth="11.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {isColor && <circle cx="38" cy="46" r="3" fill="#FEF9C3" opacity="0.75" />}
    </svg>
  );
}

export function SamrandaLogo({
  variant = 'horizontal',
  size = 42,
  className = '',
  showEnglish = true,
  inverted = false,
  forceLightSurface = false,
}: SamrandaLogoProps) {
  const { locale } = useBrandPreferences();
  const markMode =
    variant === 'mono-light'
      ? 'mono-light'
      : variant === 'mono-dark'
      ? 'mono-dark'
      : 'color';

  if (variant === 'mark') {
    return <SamrandaMark size={size} mode={markMode} className={className} />;
  }

  const primaryTextClass = inverted
    ? 'text-white'
    : forceLightSurface
    ? 'text-[#5219A8]'
    : 'text-primary-text dark:text-white';
  const secondaryTextClass = inverted
    ? 'text-white/80'
    : forceLightSurface
    ? 'text-[#6422C8]'
    : 'text-brand-600 dark:text-brand-300';

  if (variant === 'stacked') {
    return (
      <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
        <SamrandaMark size={size} mode={markMode} />
        <div className="flex flex-col items-center leading-tight text-center">
          <span
            className={`font-display font-extrabold tracking-tight whitespace-nowrap ${primaryTextClass}`}
            style={{ fontSize: Math.max(18, Math.round(size * 0.44)) }}
          >
            سمرندا ماركت
          </span>
          {showEnglish && (
            <span
              dir="ltr"
              className={`font-display font-bold tracking-[0.06em] whitespace-nowrap mt-0.5 ${secondaryTextClass}`}
              style={{ fontSize: Math.max(10, Math.round(size * 0.2)) }}
            >
              SAMRANDA MARKET
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-3 shrink-0 ${className}`}>
      <SamrandaMark size={size} mode={markMode} className="shrink-0" />
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight whitespace-nowrap ${primaryTextClass}`}
          style={{ fontSize: Math.max(17, Math.round(size * 0.46)) }}
        >
          {locale === 'ar' ? 'سمرندا ماركت' : 'SAMRANDA'}
        </span>
        {showEnglish && (
          <span
            dir="ltr"
            className={`font-display font-bold tracking-[0.06em] whitespace-nowrap mt-1 ${secondaryTextClass}`}
            style={{ fontSize: Math.max(9, Math.round(size * 0.22)) }}
          >
            {locale === 'ar' ? 'SAMRANDA MARKET' : 'MARKET · سمرندا ماركت'}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Triggers browser download of SVG file.
 */
export function downloadSvgFile(svgContent: string, filename: string) {
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Converts SVG markup to high-resolution PNG and downloads it.
 */
export function downloadPngFromSvg(svgContent: string, filename: string, pixelSize = 1024) {
  const img = new Image();
  const encoded = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgContent);
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = pixelSize;
    canvas.height = pixelSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, pixelSize, pixelSize);
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  img.src = encoded;
}
