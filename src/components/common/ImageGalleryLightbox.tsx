import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  X,
  ZoomIn,
  ZoomOut,
  Image as ImageIcon,
} from 'lucide-react';
import { useBrandPreferences } from '@/src/context/BrandPreferencesContext';
import { isSafeImageSrc } from '@/src/lib/imageUtils';

interface ImageGalleryLightboxProps {
  images: string[];
  alt: string;
  initialFullscreen?: boolean;
  onCloseFullscreen?: () => void;
}

export function ImageGalleryLightbox({
  images,
  alt,
  initialFullscreen = false,
}: ImageGalleryLightboxProps) {
  const { locale } = useBrandPreferences();
  const isAr = locale === 'ar';

  const safeImages = images.filter(isSafeImageSrc);
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(initialFullscreen);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const draggingRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    setIndex((prev) => (prev >= safeImages.length ? 0 : prev));
  }, [safeImages.length]);

  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const goPrev = () => {
    if (safeImages.length <= 1) return;
    resetZoom();
    setIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length);
  };

  const goNext = () => {
    if (safeImages.length <= 1) return;
    resetZoom();
    setIndex((prev) => (prev + 1) % safeImages.length);
  };

  const zoomIn = () => setZoom((z) => Math.min(3.5, Number((z + 0.5).toFixed(2))));
  const zoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.5).toFixed(2)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreen(false);
        resetZoom();
      } else if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === '+') {
        zoomIn();
      } else if (e.key === '-') {
        zoomOut();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handlePointerDown = (e: React.PointerEvent) => {
    if (zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current || zoom <= 1) return;
    setPan({
      x: draggingRef.current.originX + (e.clientX - draggingRef.current.startX),
      y: draggingRef.current.originY + (e.clientY - draggingRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (zoom > 1) return;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (zoom > 1 || touchStartXRef.current === null) return;
    const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 45) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  if (safeImages.length === 0) {
    return (
      <div className="aspect-square rounded-3xl bg-surface-subtle border border-edge flex flex-col items-center justify-center gap-2 text-ink-muted">
        <ImageIcon className="w-10 h-10" />
        <span className="text-sm font-medium">
          {isAr ? 'لا توجد صور مضافة لهذا المنتج' : 'No images uploaded yet'}
        </span>
      </div>
    );
  }

  const currentSrc = safeImages[index];

  const renderViewport = (isModal: boolean) => (
    <div
      dir="ltr"
      className={`relative overflow-hidden select-none flex items-center justify-center ${
        isModal
          ? 'w-full h-full bg-black/95'
          : 'aspect-square w-full rounded-3xl bg-surface-subtle border border-edge'
      }`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <img
        src={currentSrc}
        alt={`${alt} (${index + 1}/${safeImages.length})`}
        referrerPolicy="no-referrer"
        draggable={false}
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          cursor: zoom > 1 ? 'grab' : 'zoom-in',
        }}
        onClick={() => {
          if (!isModal && zoom === 1) setFullscreen(true);
        }}
        className={`transition-transform duration-150 ${
          isModal ? 'max-h-[84vh] max-w-[92vw] object-contain' : 'w-full h-full object-contain p-2'
        }`}
      />

      {/* Counter */}
      <span className="absolute top-3 start-3 px-3 py-1 rounded-full bg-black/60 text-white text-xs font-mono tabular-nums">
        {index + 1} / {safeImages.length}
      </span>

      {/* Control Toolbar (+, -, Fullscreen, Close) */}
      <div className="absolute top-3 end-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            zoomOut();
          }}
          disabled={zoom <= 1}
          title={isAr ? 'تصغير (-)' : 'Zoom out (-)'}
          aria-label={isAr ? 'تصغير' : 'Zoom out'}
          className="w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            zoomIn();
          }}
          disabled={zoom >= 3.5}
          title={isAr ? 'تكبير (+)' : 'Zoom in (+)'}
          aria-label={isAr ? 'تكبير' : 'Zoom in'}
          className="w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer transition-colors"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (isModal) {
              setFullscreen(false);
              resetZoom();
            } else {
              setFullscreen(true);
            }
          }}
          title={isModal ? (isAr ? 'إنهاء ملء الشاشة' : 'Exit fullscreen') : isAr ? 'ملء الشاشة' : 'Fullscreen'}
          aria-label={isModal ? (isAr ? 'تصغير العرض' : 'Exit fullscreen') : isAr ? 'ملء الشاشة' : 'Fullscreen'}
          className="w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer transition-colors"
        >
          {isModal ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
        {isModal && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFullscreen(false);
              resetZoom();
            }}
            title={isAr ? 'إغلاق' : 'Close'}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="w-9 h-9 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Left / Right Navigation Arrows */}
      {safeImages.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            title={isAr ? 'الصورة السابقة' : 'Previous image'}
            aria-label={isAr ? 'الصورة السابقة' : 'Previous image'}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            title={isAr ? 'الصورة التالية' : 'Next image'}
            aria-label={isAr ? 'الصورة التالية' : 'Next image'}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-3">
      {renderViewport(false)}

      {/* Unlimited Scrollable Thumbnails Strip */}
      {safeImages.length > 1 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {safeImages.map((src, idx) => (
            <button
              key={`${idx}-${src.slice(-12)}`}
              type="button"
              onClick={() => {
                resetZoom();
                setIndex(idx);
              }}
              aria-label={`${isAr ? 'صورة' : 'Image'} ${idx + 1}`}
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden shrink-0 border-2 cursor-pointer transition-all ${
                idx === index
                  ? 'border-primary shadow-[var(--shadow-card)]'
                  : 'border-edge opacity-70 hover:opacity-100'
              }`}
            >
              <img
                src={src}
                alt={`${alt} ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox Overlay */}
      {fullscreen && (
        <div
          className="fixed inset-0 z-[90] flex flex-col bg-black/95"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex-1 min-h-0">{renderViewport(true)}</div>
          {safeImages.length > 1 && (
            <div className="p-3 bg-black/80 flex items-center justify-center gap-2 overflow-x-auto">
              {safeImages.map((src, idx) => (
                <button
                  key={`fs-${idx}-${src.slice(-12)}`}
                  type="button"
                  onClick={() => {
                    resetZoom();
                    setIndex(idx);
                  }}
                  className={`w-14 h-14 rounded-xl overflow-hidden shrink-0 border-2 cursor-pointer transition-all ${
                    idx === index ? 'border-[#FACC15]' : 'border-white/25 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={src}
                    alt={`${alt} ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
