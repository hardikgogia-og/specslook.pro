import React, { useState, useRef } from 'react';
import { Heart, ShoppingBag, ShieldCheck, Star, Ruler, Calendar, ChevronRight } from 'lucide-react';
import { Product } from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { getProductRestockInfo } from '../utils/preBook.ts';
import { NormalizedProductImage } from './NormalizedProductImage.tsx';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, priority = false }) => {
  const { navigateTo, addToCart, toggleWishlist, isInWishlist } = useStore();
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const didSwipeRef = useRef(false);

  const fallbackImg = 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80';
  const images = Array.isArray(product.images) && product.images.length > 0 ? product.images : [fallbackImg];
  const displayIndex = isHovered && activeImageIdx === 0 && images.length > 1 ? 1 : activeImageIdx;
  const currentImage = images[displayIndex] || images[0] || fallbackImg;
  const inWishlist = isInWishlist(product.id);

  const price = Number(product.price) || 4990;
  const salePrice = Number(product.salePrice) || price;
  const discountPercent = price > salePrice ? Math.round(((price - salePrice) / price) * 100) : 0;
  const restockInfo = getProductRestockInfo(product);
  const isSoldOut = restockInfo.isSoldOut;
  const canPreBook = restockInfo.isPreBook;

  const catLower = (product.category || '').toLowerCase();
  const supportsLenses =
    catLower.includes('eyeglass') ||
    catLower.includes('sunglass') ||
    catLower.includes('attachment') ||
    catLower.includes('clip');

  const lensWidth = product.specifications?.lensWidthMm;
  const bridgeMm = product.specifications?.bridgeMm;
  const templeMm = product.specifications?.templeLengthMm;
  const frameShape = product.specifications?.frameShape || 'Standard';
  const fitValue = product.specifications?.fit || 'Standard';
  const dimsText =
    lensWidth && bridgeMm && templeMm
      ? `${lensWidth}-${bridgeMm}-${templeMm}`
      : lensWidth
        ? `${lensWidth}mm`
        : '';
  const sizeBadgeText = dimsText ? `${dimsText} • ${frameShape}` : frameShape;
  const sizeBadgeCompactText = dimsText || frameShape;

  const ratingValue = Number(product.rating) > 0 ? Number(product.rating).toFixed(1) : '4.8';

  const handleOpenProduct = (e?: React.MouseEvent) => {
    if (e && (e.ctrlKey || e.metaKey)) return;
    if (e) e.preventDefault();
    navigateTo('product', { slug: product.slug, id: product.id });
  };

  return (
    <div
      id={`product-card-${product.id}`}
      className="group relative flex flex-col h-full bg-white border border-neutral-200 rounded-md overflow-hidden hover:shadow-lg hover:border-neutral-950 transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Top Row: Minimal Corner Status + Wishlist */}
      <div className="absolute top-2 left-2 z-10 flex flex-col gap-1 items-start pointer-events-none">
        {isSoldOut ? (
          <span className="bg-neutral-950 text-white font-black text-[9px] tracking-wider px-1.5 py-0.5 uppercase rounded-xs">
            {canPreBook ? 'PRE-BOOK' : 'SOLD OUT'}
          </span>
        ) : product.specifications?.isPolarized ? (
          <span className="bg-neutral-950 text-white font-bold text-[9px] tracking-wider px-1.5 py-0.5 uppercase rounded-xs flex items-center gap-1">
            <ShieldCheck className="w-2.5 h-2.5 text-[#00DF1D]" />
            <span>POLARIZED</span>
          </span>
        ) : product.bestSeller ? (
          <span className="bg-neutral-950 text-white font-bold text-[9px] tracking-wider px-1.5 py-0.5 uppercase rounded-xs">
            BESTSELLER
          </span>
        ) : null}
      </div>

      <button
        id={`wishlist-btn-${product.id}`}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleWishlist(product);
        }}
        aria-label="Save to Wishlist"
        className="absolute top-2 right-2 z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 border border-neutral-200/80 flex items-center justify-center text-neutral-700 hover:text-[#EA1D24] hover:border-[#EA1D24]/40 shadow-2xs transition-colors cursor-pointer"
      >
        <Heart
          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform active:scale-125 ${
            inWishlist ? 'fill-[#EA1D24] text-[#EA1D24]' : 'text-neutral-700'
          }`}
        />
      </button>

      {/* Uniform Studio Product Image Stage */}
      <a
        href={`/product/${encodeURIComponent(product.slug || product.id)}/`}
        className="relative aspect-4/3 w-full bg-white overflow-hidden cursor-pointer flex items-center justify-center p-0.5 sm:p-1 select-none touch-pan-y"
        onClick={(e) => {
          if (didSwipeRef.current) {
            e.preventDefault();
            didSwipeRef.current = false;
            return;
          }
          handleOpenProduct(e);
        }}
        onTouchStart={(e) => {
          didSwipeRef.current = false;
          touchStartX.current = e.touches[0].clientX;
          touchEndX.current = e.touches[0].clientX;
        }}
        onTouchMove={(e) => {
          touchEndX.current = e.touches[0].clientX;
        }}
        onTouchEnd={() => {
          if (images.length > 1 && touchStartX.current !== null && touchEndX.current !== null) {
            const dx = touchStartX.current - touchEndX.current;
            if (Math.abs(dx) > 30) {
              didSwipeRef.current = true;
              setActiveImageIdx((prev) =>
                dx > 0 ? (prev + 1) % images.length : (prev - 1 + images.length) % images.length
              );
            }
          }
          touchStartX.current = null;
          touchEndX.current = null;
        }}
      >
        <NormalizedProductImage
          src={currentImage}
          fallbackSrc={fallbackImg}
          alt={product.name}
          loading={priority ? 'eager' : 'lazy'}
          width={360}
          height={270}
          sizes="(max-width: 640px) 48vw, (max-width: 1024px) 33vw, 25vw"
          className="w-full h-full object-contain object-center transition-transform duration-500 group-hover:scale-105"
        />
      </a>

      {/* Meta Strip: Category Tag + Pagination Dots + Rating Pill (Fixed Height) */}
      <div className="px-2.5 sm:px-3.5 pb-1.5 flex items-center justify-between gap-1.5 h-6 shrink-0">
        <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-neutral-500 truncate max-w-[38%]">
          {product.category || 'Eyewear'}
        </span>

        {images.length > 1 ? (
          <div className="flex items-center justify-center gap-1" aria-label="Product angle indicators">
            {images.slice(0, 4).map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`View image ${idx + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIdx(idx);
                }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  displayIndex === idx
                    ? 'w-3 bg-[#EA1D24]'
                    : 'w-1.5 bg-neutral-300 hover:bg-neutral-500'
                }`}
              />
            ))}
          </div>
        ) : (
          <span />
        )}

        <div className="inline-flex items-center gap-0.5 bg-neutral-100 border border-neutral-200 px-1.5 py-0.5 rounded-full shrink-0">
          <span className="text-[10px] font-extrabold text-neutral-950 leading-none">{ratingValue}</span>
          <Star className="w-2.5 h-2.5 fill-[#009E15] text-[#009E15]" />
        </div>
      </div>

      {/* Product Details & Uniform Bottom */}
      <div className="px-2.5 sm:px-3.5 pb-2.5 sm:pb-3.5 pt-1 flex flex-col flex-1 justify-between gap-2">
        <div className="space-y-1.5">
          {/* Fixed 2-line Title Height so all cards align across rows */}
          <h3 className="font-bold text-xs sm:text-sm text-neutral-950 group-hover:text-[#EA1D24] transition-colors line-clamp-2 leading-snug min-h-[32px] sm:min-h-[38px]">
            <a
              href={`/product/${encodeURIComponent(product.slug || product.id)}/`}
              onClick={handleOpenProduct}
              className="hover:underline"
            >
              {product.name}
            </a>
          </h3>

          {/* Uniform Fit / Frame Dimensions Row */}
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <span
              className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 bg-neutral-50 border border-neutral-200 rounded-xs text-[10px] sm:text-[11px] font-semibold text-neutral-800 truncate min-w-0"
              title={`${sizeBadgeText} • Fit: ${fitValue}`}
            >
              <Ruler className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-neutral-600 shrink-0" />
              <span className="truncate sm:hidden">{sizeBadgeCompactText}</span>
              <span className="truncate hidden sm:inline">{sizeBadgeText}</span>
            </span>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-neutral-600 shrink-0">
              <span className="sm:hidden">{fitValue}</span>
              <span className="hidden sm:inline">{fitValue} Fit</span>
            </span>
          </div>

          {/* Fixed-Height Price & Offer Block */}
          <div className="pt-1 min-h-[40px] sm:min-h-[44px] flex flex-col justify-center">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="font-black text-sm sm:text-base text-neutral-950 tracking-tight leading-none">
                ₹{salePrice.toLocaleString('en-IN')}
              </span>
              {!isSoldOut && (
                <span className="text-[10px] sm:text-[11px] font-bold text-[#008F12] truncate">
                  Free Shipping
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 mt-1 min-h-[16px]">
              {discountPercent > 0 ? (
                <>
                  <span className="text-[10px] sm:text-xs text-neutral-400 line-through leading-none">
                    ₹{price.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[10px] sm:text-xs font-extrabold text-[#EA1D24] leading-none">
                    ({discountPercent}% OFF)
                  </span>
                </>
              ) : canPreBook ? (
                <span className="text-[10px] font-bold text-[#EA1D24] truncate leading-none">
                  Restock: {restockInfo.restockShort}
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-[#008F12] leading-none">
                  Ready to Dispatch
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Uniform Bottom Action Row */}
        <div className="pt-2 border-t border-neutral-100 flex items-center gap-1.5 sm:gap-2 mt-auto">
          <button
            type="button"
            onClick={() => handleOpenProduct()}
            className="flex-1 h-8 sm:h-9 px-2 bg-white hover:bg-neutral-950 text-neutral-950 hover:text-white border border-neutral-900 rounded-sm text-[10px] sm:text-xs font-extrabold uppercase tracking-wide flex items-center justify-center transition-colors cursor-pointer truncate"
          >
            {isSoldOut
              ? canPreBook
                ? 'Pre-Book'
                : 'View Details'
              : supportsLenses
                ? 'Select Lenses'
                : 'View Frame'}
          </button>

          {isSoldOut ? (
            <button
              id={`prebook-card-${product.id}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenProduct();
              }}
              aria-label={canPreBook ? 'Pre-Book Now' : 'View Product'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-sm bg-[#EA1D24] hover:bg-neutral-950 text-white flex items-center justify-center transition-colors shadow-2xs cursor-pointer shrink-0"
            >
              {canPreBook ? <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          ) : (
            <button
              id={`add-to-cart-${product.id}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                addToCart(product);
              }}
              aria-label="Add to Bag"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-sm bg-neutral-950 hover:bg-[#EA1D24] text-white flex items-center justify-center transition-colors shadow-2xs cursor-pointer active:scale-95 shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
