import React, { useState } from 'react';
import { Heart, ShoppingBag, Eye, ShieldCheck, Sparkles, Calendar } from 'lucide-react';
import { Product } from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { getProductRestockInfo } from '../utils/preBook.ts';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigateTo, addToCart, toggleWishlist, isInWishlist } = useStore();
  const [isHovered, setIsHovered] = useState(false);

  const images = Array.isArray(product.images) && product.images.length > 0 ? product.images : [];
  const fallbackImg = 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80';
  const displayImage = images[0] || fallbackImg;
  const secondaryImage = images[1] || displayImage;
  const inWishlist = isInWishlist(product.id);

  const price = Number(product.price) || 4990;
  const salePrice = Number(product.salePrice) || price;
  const discountPercent = price > salePrice ? Math.round(((price - salePrice) / price) * 100) : 0;
  const restockInfo = getProductRestockInfo(product);
  const isSoldOut = restockInfo.isSoldOut;
  const canPreBook = restockInfo.isPreBook;

  return (
    <div
      id={`product-card-${product.id}`}
      className="group relative flex flex-col bg-white border border-neutral-200/80 rounded-sm overflow-hidden hover:shadow-xl hover:border-neutral-900 transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Badges Bar */}
      <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1 items-start">
        {isSoldOut ? (
          <span className="bg-neutral-950 text-white font-black text-[10px] tracking-widest px-2 py-0.5 uppercase shadow-xs">
            SOLD OUT
          </span>
        ) : (
          discountPercent > 0 && (
            <span className="bg-red-600 text-white font-bold text-[10px] tracking-wider px-2 py-0.5 uppercase shadow-xs">
              {discountPercent}% OFF
            </span>
          )
        )}
        {canPreBook && (
          <span className="bg-red-600 text-white font-bold text-[9px] tracking-wider px-1.5 py-0.5 uppercase shadow-xs">
            PRE-BOOK • {restockInfo.restockShort.toUpperCase()}
          </span>
        )}
        {product.specifications?.isPolarized && (
          <span className="bg-neutral-950 text-white font-medium text-[9px] tracking-widest px-1.5 py-0.5 uppercase flex items-center gap-1 border border-neutral-800">
            <ShieldCheck className="w-2.5 h-2.5 text-amber-400" />
            POLARIZED
          </span>
        )}
        {product.bestSeller && (
          <span className="bg-neutral-100 text-neutral-800 font-semibold text-[9px] tracking-wider px-1.5 py-0.5 uppercase border border-neutral-300 flex items-center gap-0.5">
            <Sparkles className="w-2.5 h-2.5 text-amber-500" />
            BESTSELLER
          </span>
        )}
      </div>

      {/* Wishlist Button */}
      <button
        id={`wishlist-btn-${product.id}`}
        onClick={(e) => {
          e.stopPropagation();
          toggleWishlist(product);
        }}
        aria-label="Save to Wishlist"
        className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center text-neutral-700 hover:text-red-600 hover:bg-white shadow-xs transition-colors"
      >
        <Heart
          className={`w-4 h-4 transition-transform active:scale-125 ${
            inWishlist ? 'fill-red-600 text-red-600' : 'text-neutral-600'
          }`}
        />
      </button>

      {/* Product Image Area */}
      <a
        href={`/product/${encodeURIComponent(product.slug)}/`}
        className="relative aspect-4/3 w-full bg-white overflow-hidden cursor-pointer flex items-center justify-center p-2"
        onClick={(e) => {
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            navigateTo('product', { slug: product.slug, id: product.id });
          }
        }}
      >
        <img
          src={isHovered && secondaryImage ? secondaryImage : displayImage}
          alt={product.name}
          loading="lazy"
          decoding="async"
          width={360}
          height={270}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          onError={(e) => {
            (e.target as HTMLImageElement).src = fallbackImg;
          }}
          className="w-full h-full object-contain object-center transition-transform duration-500 group-hover:scale-105"
        />

        {/* Quick View Button overlay on hover */}
        <div className="absolute inset-x-0 bottom-3 z-10 px-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hidden sm:flex justify-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              navigateTo('product', { slug: product.slug, id: product.id });
            }}
            className="w-full bg-neutral-900/90 hover:bg-neutral-950 text-white text-xs font-semibold py-2 px-3 flex items-center justify-center gap-1.5 tracking-wider uppercase transition-colors shadow-md backdrop-blur-xs cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Quick View
          </button>
        </div>
      </a>

      {/* Product Details Area */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          {/* Shape and Category Tag */}
          <div className="flex items-center justify-between text-[11px] uppercase tracking-widest text-neutral-500 font-medium mb-1">
            <span>{product.specifications?.frameShape || 'Eyewear'} • {product.category || 'Collection'}</span>
            <span className="text-[10px] text-neutral-400">{product.specifications?.gender || 'Unisex'}</span>
          </div>

          {/* Product Title */}
          <h3 className="font-bold text-sm sm:text-base text-neutral-900 group-hover:text-red-600 transition-colors line-clamp-1">
            <a
              href={`/product/${encodeURIComponent(product.slug)}/`}
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('product', { slug: product.slug, id: product.id });
                }
              }}
              className="hover:underline"
            >
              {product.name}
            </a>
          </h3>

          {/* SKU & Short Specs */}
          <p className="text-xs text-neutral-500 line-clamp-1 mt-0.5">
            {product.shortDescription || product.specifications?.frameMaterial || ''}
          </p>
        </div>

        {/* Pricing & Add to Cart */}
        <div className="pt-2 border-t border-neutral-100 flex items-center justify-between mt-auto">
          <div className="flex flex-col">
            <div className="flex items-baseline gap-1.5">
              <span className="font-extrabold text-base sm:text-lg text-neutral-900 tracking-tight">
                ₹{product.salePrice.toLocaleString('en-IN')}
              </span>
              {product.price > product.salePrice && (
                <span className="text-xs text-neutral-400 line-through">
                  ₹{product.price.toLocaleString('en-IN')}
                </span>
              )}
            </div>
            {canPreBook ? (
              <span className="text-[10px] text-red-600 font-bold">
                Restock: {restockInfo.restockLabel} (in {restockInfo.restockDays} days)
              </span>
            ) : isSoldOut ? (
              <span className="text-[10px] text-neutral-500 font-semibold">Currently Sold Out</span>
            ) : (
              <span className="text-[10px] text-emerald-700 font-medium">Free Express Delivery</span>
            )}
          </div>

          {isSoldOut ? (
            <button
              id={`prebook-card-${product.id}`}
              onClick={(e) => {
                e.stopPropagation();
                navigateTo('product', { slug: product.slug, id: product.id });
              }}
              aria-label={canPreBook ? 'Pre-Book Now' : 'View Product'}
              className="bg-red-600 hover:bg-neutral-950 text-white px-2.5 h-9 sm:h-10 text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-colors shadow-xs cursor-pointer shrink-0"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{canPreBook ? 'Pre-Book' : 'Sold Out'}</span>
            </button>
          ) : (
            <button
              id={`add-to-cart-${product.id}`}
              onClick={(e) => {
                e.stopPropagation();
                addToCart(product);
              }}
              aria-label="Add to Bag"
              className="bg-neutral-900 hover:bg-red-600 text-white w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center transition-colors shadow-xs group/btn active:scale-95"
            >
              <ShoppingBag className="w-4 h-4 transition-transform group-hover/btn:scale-110" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
