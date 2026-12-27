import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, ArrowRight } from 'lucide-react';
import { Product } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';

interface ProductSliderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  products: Product[];
  autoRunIntervalMs?: number;
  category: 'Eyeglasses' | 'Sunglasses' | 'Attachments';
  id?: string;
}

export const ProductSlider: React.FC<ProductSliderProps> = ({
  title,
  subtitle,
  badge,
  products,
  autoRunIntervalMs = 2000,
  category,
  id
}) => {
  const { navigateTo } = useStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [itemsPerSlide, setItemsPerSlide] = useState(4);
  const sliderRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  // Determine responsive items per view (2 per row on mobile)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) {
        setItemsPerSlide(2);
      } else if (window.innerWidth < 1024) {
        setItemsPerSlide(2);
      } else if (window.innerWidth < 1280) {
        setItemsPerSlide(3);
      } else {
        setItemsPerSlide(4);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Calculate maximum index
  const maxIndex = Math.max(0, products.length - itemsPerSlide);

  // Auto-run every 2 seconds (autoRunIntervalMs)
  useEffect(() => {
    if (products.length <= itemsPerSlide || isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, autoRunIntervalMs);

    return () => clearInterval(timer);
  }, [products.length, itemsPerSlide, isPaused, maxIndex, autoRunIntervalMs]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  if (!products || products.length === 0) {
    return null;
  }

  // Calculate total pages for dot indicators
  const totalPages = maxIndex + 1;

  const categoryHref =
    category === 'Eyeglasses'
      ? '/product-category/eyeglasses/'
      : category === 'Attachments'
        ? '/product-category/attachments/'
        : '/product-category/sunglasses/';

  return (
    <section id={id} className="py-12 sm:py-16 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 overflow-hidden">
      {/* Header with Title, Badge, Navigation Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-4 pb-4 border-b border-neutral-200">
        <div>
          {badge && (
            <div className="text-xs font-extrabold text-[#EA1D24] uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#EA1D24]" />
              <span>{badge}</span>
            </div>
          )}
          <h2 className="text-xl sm:text-3xl font-black text-neutral-950 uppercase tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-neutral-500 mt-1 max-w-xl">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <a
            href={categoryHref}
            onClick={(e) => {
              if (!e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                navigateTo('shop', { category });
              }
            }}
            className="text-xs font-bold uppercase tracking-wider text-neutral-900 hover:text-[#EA1D24] flex items-center gap-1 group mr-2"
          >
            <span>View All {category}</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
          </a>

          {/* Prev / Next controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handlePrev}
              aria-label="Previous slide"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xs bg-neutral-100 hover:bg-neutral-950 hover:text-white text-neutral-900 flex items-center justify-center transition-colors border border-neutral-200 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNext}
              aria-label="Next slide"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xs bg-neutral-100 hover:bg-neutral-950 hover:text-white text-neutral-900 flex items-center justify-center transition-colors border border-neutral-200 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Carousel Container */}
      <div
        ref={sliderRef}
        className="relative touch-pan-y"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={(e) => {
          setIsPaused(true);
          touchStartX.current = e.touches[0].clientX;
          touchEndX.current = e.touches[0].clientX;
        }}
        onTouchMove={(e) => {
          touchEndX.current = e.touches[0].clientX;
        }}
        onTouchEnd={() => {
          if (touchStartX.current !== null && touchEndX.current !== null) {
            const dx = touchStartX.current - touchEndX.current;
            if (Math.abs(dx) > 40) {
              if (dx > 0) handleNext();
              else handlePrev();
            }
          }
          touchStartX.current = null;
          touchEndX.current = null;
          setIsPaused(false);
        }}
      >
        <div className="overflow-hidden -mx-1 sm:-mx-2.5">
          <div
            className="flex items-stretch transition-transform duration-500 ease-out"
            style={{
              transform: `translateX(-${currentIndex * (100 / itemsPerSlide)}%)`
            }}
          >
            {products.map((product) => (
              <div
                key={product.id}
                className="shrink-0 px-1 sm:px-2.5 flex"
                style={{ width: `${100 / itemsPerSlide}%` }}
              >
                <div className="w-full">
                  <ProductCard product={product} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Auto-run status indicator & Dot Navigation */}
        {totalPages > 1 && (
          <div className="mt-6 sm:mt-8 flex items-center justify-center gap-2">
            {Array.from({ length: Math.min(8, totalPages) }).map((_, idx) => {
              const isActive =
                maxIndex === 0 || Math.round(currentIndex * (Math.min(8, totalPages) - 1) / maxIndex) === idx;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    const denom = Math.max(1, Math.min(8, totalPages) - 1);
                    const targetIdx = Math.round(idx * maxIndex / denom);
                    setCurrentIndex(targetIdx);
                  }}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-1.5 transition-all rounded-full cursor-pointer ${
                    isActive ? 'w-8 bg-[#EA1D24]' : 'w-2 bg-neutral-300 hover:bg-neutral-500'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
