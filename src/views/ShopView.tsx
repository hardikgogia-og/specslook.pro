import React, { useState, useMemo, useEffect } from 'react';
import { Filter, X, SlidersHorizontal, ArrowUpDown, Search, ShieldCheck, Check, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { FactoryDirectSection } from '../components/FactoryDirectSection.tsx';

export const ShopView: React.FC = () => {
  const { products, viewParams } = useStore();

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<string>(viewParams.category || 'All');
  const [selectedShape, setSelectedShape] = useState<string>(viewParams.shape || 'All');
  const [selectedGender, setSelectedGender] = useState<string>(viewParams.gender || 'All');
  const [onlyPolarized, setOnlyPolarized] = useState<boolean>(viewParams.polarized === true);
  const [priceRange, setPriceRange] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>(viewParams.search || '');
  const [sortBy, setSortBy] = useState<string>('featured');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState<boolean>(false);

  // Sync params if passed via navigation
  useEffect(() => {
    let cat = viewParams.category || 'All';
    const lower = cat.toLowerCase();
    if (lower === 'attachments' || lower.includes('attachment') || lower.includes('6-in-1') || lower.includes('6in1') || lower.includes('clip-on')) {
      cat = 'Attachments';
    } else if (lower === 'eyeglasses' || lower === 'optical') {
      cat = 'Eyeglasses';
    } else if (lower === 'sunglasses' || lower === 'solar') {
      cat = 'Sunglasses';
    }
    setSelectedCategory(cat);
    setSelectedGender(viewParams.gender || 'All');
    setSelectedShape(viewParams.shape || 'All');
    setOnlyPolarized(viewParams.polarized === true);
    setSearchQuery(viewParams.search || '');
  }, [viewParams]);

  const categories = ['All', 'Eyeglasses', 'Sunglasses', 'Attachments'];
  const shapes = ['All', 'Aviator', 'Wayfarer', 'Clubmaster', 'Round', 'Hexagonal', 'Square', 'Cat-Eye', 'Rectangular', 'Oval', 'Geometric'];
  const genders = ['All', 'Men', 'Women', 'Kids', 'Unisex'];
  const priceBrackets = [
    { label: 'All Prices', value: 'All' },
    { label: 'Under ₹3,500', value: '0-3500' },
    { label: '₹3,500 - ₹6,000', value: '3500-6000' },
    { label: '₹6,000 - ₹9,000', value: '6000-9000' },
    { label: 'Above ₹9,000', value: '9000-999999' }
  ];

  const clearAllFilters = () => {
    setSelectedCategory('All');
    setSelectedShape('All');
    setSelectedGender('All');
    setOnlyPolarized(false);
    setPriceRange('All');
    setSearchQuery('');
  };

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    selectedShape !== 'All' ||
    selectedGender !== 'All' ||
    onlyPolarized ||
    priceRange !== 'All' ||
    searchQuery !== '';

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Category
        if (selectedCategory !== 'All') {
          const sel = selectedCategory.toLowerCase().trim();
          const pCat = (p.category || '').toLowerCase().trim();
          const pSub = (p.subcategory || '').toLowerCase().trim();
          const pName = (p.name || '').toLowerCase().trim();

          if (sel === 'attachments' || sel.includes('attachment') || sel.includes('6-in-1') || sel.includes('clip-on')) {
            const isAtt = pCat.includes('attachment') || pSub.includes('attachment') || pSub.includes('clip-on') || pName.includes('clip-on') || pName.includes('6-in-1') || pName.includes('2-in-1');
            if (!isAtt) return false;
          } else if (sel === 'polarized') {
            if (!p.specifications?.isPolarized && pCat !== 'polarized') return false;
          } else {
            if (pCat !== sel && pSub !== sel) return false;
          }
        }

        // Shape
        if (selectedShape !== 'All' && p.specifications?.frameShape !== selectedShape) return false;

        // Gender
        if (selectedGender !== 'All') {
          const pGender = p.specifications?.gender;
          if (selectedGender === 'Kids') {
            if (pGender !== 'Kids') return false;
          } else if (selectedGender === 'Men') {
            if (pGender !== 'Men' && pGender !== 'Unisex') return false;
          } else if (selectedGender === 'Women') {
            if (pGender !== 'Women' && pGender !== 'Unisex') return false;
          } else if (selectedGender === 'Unisex') {
            if (pGender !== 'Unisex') return false;
          }
        }

        // Polarized
        if (onlyPolarized && !p.specifications?.isPolarized) return false;

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = (p.name || '').toLowerCase().includes(q);
          const matchDesc = (p.description || '').toLowerCase().includes(q);
          const matchShape = (p.specifications?.frameShape || '').toLowerCase().includes(q);
          const matchCat = (p.category || '').toLowerCase().includes(q);
          const matchGender = (p.specifications?.gender || '').toLowerCase().includes(q);
          if (!matchName && !matchDesc && !matchShape && !matchCat && !matchGender) return false;
        }

        // Price range
        if (priceRange !== 'All') {
          const [min, max] = priceRange.split('-').map(Number);
          const pPrice = Number(p.salePrice) || 0;
          if (pPrice < min || pPrice > max) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-low') return (Number(a.salePrice) || 0) - (Number(b.salePrice) || 0);
        if (sortBy === 'price-high') return (Number(b.salePrice) || 0) - (Number(a.salePrice) || 0);
        if (sortBy === 'rating') return (Number(b.rating) || 0) - (Number(a.rating) || 0);
        if (sortBy === 'newest') return (b.newArrival ? 1 : 0) - (a.newArrival ? 1 : 0);
        return 0; // default featured
      });
  }, [products, selectedCategory, selectedShape, selectedGender, onlyPolarized, priceRange, searchQuery, sortBy]);

  // Dynamic Header Title
  const getHeaderTitle = () => {
    if (selectedCategory === 'Eyeglasses') {
      if (selectedGender === 'Men') return 'Eyeglasses for Men';
      if (selectedGender === 'Women') return 'Eyeglasses for Women';
      if (selectedGender === 'Kids') return 'Eyeglasses for Kids';
      return 'Precision Eyeglasses';
    }
    if (selectedCategory === 'Sunglasses') {
      if (selectedGender === 'Men') return 'Sunglasses for Men';
      if (selectedGender === 'Women') return 'Sunglasses for Women';
      if (selectedGender === 'Kids') return 'Sunglasses for Kids';
      return 'Iconic Sunglasses';
    }
    if (selectedCategory === 'Attachments') {
      if (selectedGender === 'Men') return 'Magnetic Clip-On Glasses for Men';
      if (selectedGender === 'Women') return 'Magnetic Clip-On Glasses for Women';
      return 'Magnetic Clip-On Glasses';
    }
    if (selectedGender === 'Men') return 'Men\'s Eyewear Collection';
    if (selectedGender === 'Women') return 'Women\'s Eyewear Collection';
    if (selectedGender === 'Kids') return 'Kids\' Eyewear Collection';
    return 'All Luxury Eyewear';
  };

  return (
    <div className="bg-white min-h-screen pb-20">
      {/* Compact Category Header */}
      <div className="bg-neutral-950 text-white py-3 sm:py-4 px-3 sm:px-6 lg:px-8 border-b border-neutral-800">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-[#EA1D24] uppercase tracking-widest flex items-center gap-1.5">
                <span>SPECSLOOK</span>
                {selectedGender !== 'All' && <span>• {selectedGender.toUpperCase()}</span>}
              </div>
              <h1 className="text-lg sm:text-2xl font-black uppercase tracking-tight truncate">
                {getHeaderTitle()}
                {selectedShape !== 'All' && ` • ${selectedShape}`}
              </h1>
              {selectedCategory === 'Attachments' && (
                <p className="text-[11px] sm:text-xs font-medium text-neutral-300 mt-0.5 tracking-wide">
                  One Specs. Different Looks
                </p>
              )}
            </div>

            <div className="shrink-0 text-[11px] sm:text-xs text-neutral-300 font-semibold bg-neutral-900 border border-neutral-800 px-2.5 py-1 rounded-xs">
              <strong className="text-[#00DF1D]">{filteredProducts.length}</strong> styles
            </div>
          </div>

          {/* Single-Row Quick Category Jump Tabs (Horizontally scrollable on mobile) */}
          <div className="mt-2.5 pt-2.5 border-t border-neutral-800/80 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-0.5 text-[11px] sm:text-xs">
            <button
              onClick={() => { setSelectedCategory('All'); setSelectedGender('All'); }}
              className={`px-2.5 py-1 rounded-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'All' && selectedGender === 'All'
                  ? 'bg-[#EA1D24] text-white'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              All
            </button>
            <button
              onClick={() => { setSelectedCategory('Eyeglasses'); setSelectedGender('All'); }}
              className={`px-2.5 py-1 rounded-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'Eyeglasses' && selectedGender === 'All'
                  ? 'bg-[#EA1D24] text-white'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              All Eyeglasses
            </button>
            <button
              onClick={() => { setSelectedCategory('Eyeglasses'); setSelectedGender('Men'); }}
              className={`px-2.5 py-1 rounded-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'Eyeglasses' && selectedGender === 'Men'
                  ? 'bg-[#EA1D24] text-white'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              Men Eyeglasses
            </button>
            <button
              onClick={() => { setSelectedCategory('Eyeglasses'); setSelectedGender('Women'); }}
              className={`px-2.5 py-1 rounded-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'Eyeglasses' && selectedGender === 'Women'
                  ? 'bg-[#EA1D24] text-white'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              Women Eyeglasses
            </button>
            <button
              onClick={() => { setSelectedCategory('Eyeglasses'); setSelectedGender('Kids'); }}
              className={`px-2.5 py-1 rounded-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'Eyeglasses' && selectedGender === 'Kids'
                  ? 'bg-[#EA1D24] text-white'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              Kids Eyeglasses
            </button>

            <span className="text-neutral-700 shrink-0">|</span>

            <button
              onClick={() => { setSelectedCategory('Sunglasses'); setSelectedGender('All'); }}
              className={`px-2.5 py-1 rounded-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'Sunglasses' && selectedGender === 'All'
                  ? 'bg-[#EA1D24] text-white'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              All Sunglasses
            </button>
            <button
              onClick={() => { setSelectedCategory('Sunglasses'); setSelectedGender('Men'); }}
              className={`px-2.5 py-1 rounded-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'Sunglasses' && selectedGender === 'Men'
                  ? 'bg-[#EA1D24] text-white'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              Men Sunglasses
            </button>
            <button
              onClick={() => { setSelectedCategory('Sunglasses'); setSelectedGender('Women'); }}
              className={`px-2.5 py-1 rounded-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'Sunglasses' && selectedGender === 'Women'
                  ? 'bg-[#EA1D24] text-white'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              Women Sunglasses
            </button>
            <button
              onClick={() => { setSelectedCategory('Sunglasses'); setSelectedGender('Kids'); }}
              className={`px-2.5 py-1 rounded-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'Sunglasses' && selectedGender === 'Kids'
                  ? 'bg-[#EA1D24] text-white'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              Kids Sunglasses
            </button>
            <button
              onClick={() => { setSelectedCategory('Attachments'); setSelectedGender('All'); }}
              className={`px-2.5 py-1 rounded-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'Attachments'
                  ? 'bg-[#EA1D24] text-white'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              Magnetic Clip-On Glasses
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4">
        {/* Compact Search, Filter & Sort Controls Bar */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 pb-3 border-b border-neutral-200">
          {/* Search Field */}
          <div className="relative flex-1 min-w-[140px] sm:max-w-md">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search frames, shape..."
              className="w-full pl-8 pr-7 py-1.5 sm:py-2 bg-neutral-50 border border-neutral-300 rounded-xs text-xs font-medium focus:outline-none focus:border-neutral-950"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort and Mobile Filter Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Mobile Filter Trigger */}
            <button
              onClick={() => setIsMobileFilterOpen(true)}
              className="lg:hidden px-2.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-950 text-xs font-bold flex items-center gap-1.5 rounded-xs border border-neutral-300"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters{hasActiveFilters ? ' •' : ''}</span>
            </button>

            {/* Sort Select */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
              <span className="hidden sm:inline text-neutral-500 uppercase text-[11px]">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products by"
                className="bg-white border border-neutral-300 rounded-xs py-1.5 sm:py-2 px-2 sm:px-3 text-xs font-semibold text-neutral-950 focus:outline-none focus:border-neutral-950"
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="newest">New Arrivals</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Tags */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 py-3 border-b border-neutral-200">
            <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">Active:</span>
            {selectedCategory !== 'All' && (
              <span className="bg-neutral-100 text-neutral-800 text-xs px-2.5 py-1 rounded-xs flex items-center gap-1 font-medium">
                {selectedCategory}
                <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedCategory('All')} />
              </span>
            )}
            {selectedShape !== 'All' && (
              <span className="bg-neutral-100 text-neutral-800 text-xs px-2.5 py-1 rounded-xs flex items-center gap-1 font-medium">
                Shape: {selectedShape}
                <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedShape('All')} />
              </span>
            )}
            {selectedGender !== 'All' && (
              <span className="bg-neutral-100 text-neutral-800 text-xs px-2.5 py-1 rounded-xs flex items-center gap-1 font-medium">
                Gender: {selectedGender}
                <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedGender('All')} />
              </span>
            )}
            {onlyPolarized && (
              <span className="bg-neutral-950 text-white text-xs px-2.5 py-1 rounded-xs flex items-center gap-1 font-medium">
                Polarized Pro
                <X className="w-3 h-3 cursor-pointer" onClick={() => setOnlyPolarized(false)} />
              </span>
            )}
            {priceRange !== 'All' && (
              <span className="bg-neutral-100 text-neutral-800 text-xs px-2.5 py-1 rounded-xs flex items-center gap-1 font-medium">
                {priceBrackets.find((b) => b.value === priceRange)?.label}
                <X className="w-3 h-3 cursor-pointer" onClick={() => setPriceRange('All')} />
              </span>
            )}
            <button
              onClick={clearAllFilters}
              className="text-xs text-red-600 font-bold hover:underline ml-2"
            >
              Reset All
            </button>
          </div>
        )}

        {/* Layout: Sidebar Filters (Desktop) + Product Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8 pt-3 sm:pt-5">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block space-y-8 pr-4">
            {/* Category Filter */}
            <div>
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-neutral-900 mb-3 pb-1 border-b border-neutral-200">
                Product Category
              </h3>
              <div className="space-y-1.5 text-xs">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`w-full text-left py-1 px-2 rounded-xs flex items-center justify-between transition-colors ${
                      selectedCategory === cat
                        ? 'bg-neutral-900 text-white font-bold'
                        : 'text-neutral-700 hover:bg-neutral-100 font-medium'
                    }`}
                  >
                    <span>{cat === 'Attachments' ? 'Magnetic Clip-On Glasses' : cat}</span>
                    {selectedCategory === cat && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Shape Filter */}
            <div>
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-neutral-900 mb-3 pb-1 border-b border-neutral-200">
                Frame Shape
              </h3>
              <div className="space-y-1 text-xs">
                {shapes.map((shape) => (
                  <button
                    key={shape}
                    onClick={() => setSelectedShape(shape)}
                    className={`w-full text-left py-1 px-2 rounded-xs flex items-center justify-between transition-colors ${
                      selectedShape === shape
                        ? 'bg-neutral-900 text-white font-bold'
                        : 'text-neutral-700 hover:bg-neutral-100 font-medium'
                    }`}
                  >
                    <span>{shape}</span>
                    {selectedShape === shape && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Polarized Toggle */}
            <div className="bg-neutral-50 p-4 border border-neutral-200 rounded-xs">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyPolarized}
                  onChange={(e) => setOnlyPolarized(e.target.checked)}
                  className="w-4 h-4 accent-red-600 rounded-xs"
                />
                <div className="flex-1">
                  <div className="font-bold text-xs text-neutral-900 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-red-600" />
                    <span>SpecPolar Polarized</span>
                  </div>
                  <div className="text-[10px] text-neutral-500">Only show anti-glare crystal glass</div>
                </div>
              </label>
            </div>

            {/* Gender Filter */}
            <div>
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-neutral-900 mb-3 pb-1 border-b border-neutral-200">
                Gender Fit
              </h3>
              <div className="space-y-1 text-xs">
                {genders.map((gender) => (
                  <button
                    key={gender}
                    onClick={() => setSelectedGender(gender)}
                    className={`w-full text-left py-1 px-2 rounded-xs flex items-center justify-between transition-colors ${
                      selectedGender === gender
                        ? 'bg-neutral-900 text-white font-bold'
                        : 'text-neutral-700 hover:bg-neutral-100 font-medium'
                    }`}
                  >
                    <span>{gender}</span>
                    {selectedGender === gender && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range Filter */}
            <div>
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-neutral-900 mb-3 pb-1 border-b border-neutral-200">
                Price (INR)
              </h3>
              <div className="space-y-1 text-xs">
                {priceBrackets.map((bracket) => (
                  <button
                    key={bracket.value}
                    onClick={() => setPriceRange(bracket.value)}
                    className={`w-full text-left py-1 px-2 rounded-xs flex items-center justify-between transition-colors ${
                      priceRange === bracket.value
                        ? 'bg-neutral-900 text-white font-bold'
                        : 'text-neutral-700 hover:bg-neutral-100 font-medium'
                    }`}
                  >
                    <span>{bracket.label}</span>
                    {priceRange === bracket.value && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Main Product Grid */}
          <main className="lg:col-span-3">
            {filteredProducts.length === 0 ? (
              <div className="text-center py-20 bg-neutral-50 border border-neutral-200 rounded-xs p-8">
                <SlidersHorizontal className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-neutral-900">No frames match your filters</h3>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto mt-1 mb-6">
                  Try adjusting or clearing your active filters to view other iconic Specslook silhouettes.
                </p>
                <button
                  onClick={clearAllFilters}
                  className="bg-neutral-900 hover:bg-red-600 text-white text-xs font-bold py-2.5 px-6 uppercase tracking-wider transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-5 lg:gap-6">
                {filteredProducts.map((product, index) => (
                  <ProductCard key={product.id} product={product} priority={index < 4} />
                ))}
              </div>
            )}
          </main>
        </div>

        {/* Optical Glass Add-ons Reference Strip (placed below products so catalog converts immediately above the fold) */}
        <div className="mt-10 bg-neutral-50 border border-neutral-200 rounded-xs p-3.5 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 font-bold text-neutral-950">
              <Sparkles className="w-4 h-4 text-[#EA1D24] shrink-0" />
              <span>OPTICAL GLASS ADD-ONS:</span>
              <span className="font-normal text-neutral-600 hidden md:inline">
                Available during lens selection on all optical eyeglasses:
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-800">
              <span className="bg-white px-2 py-0.5 border border-neutral-200 rounded-xs">
                SL Anti Glare <strong className="text-[#EA1D24]">+₹299</strong>
              </span>
              <span className="bg-white px-2 py-0.5 border border-neutral-200 rounded-xs">
                SL BluPro UV <strong className="text-[#EA1D24]">+₹499</strong>
              </span>
              <span className="bg-white px-2 py-0.5 border border-neutral-200 rounded-xs">
                SL BluUltra UV <strong className="text-[#EA1D24]">+₹899</strong>
              </span>
              <span className="bg-white px-2 py-0.5 border border-neutral-200 rounded-xs">
                SL PhotoUV Gen 8 <strong className="text-[#008F12]">+₹1,299</strong>
              </span>
            </div>
          </div>
          <FactoryDirectSection variant="shop" className="mt-6" />
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden lg:hidden">
          <div className="absolute inset-0 bg-neutral-950/60 backdrop-blur-xs" onClick={() => setIsMobileFilterOpen(false)} />
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-xs bg-white shadow-2xl p-6 flex flex-col justify-between overflow-y-auto">
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
                  <h3 className="font-extrabold text-sm uppercase text-neutral-900">Filter Eyewear</h3>
                  <button onClick={() => setIsMobileFilterOpen(false)}>
                    <X className="w-5 h-5 text-neutral-600" />
                  </button>
                </div>

                {/* Mobile Categories */}
                <div>
                  <h4 className="font-bold text-xs uppercase text-neutral-900 mb-2">Category</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((c) => (
                      <button
                        key={c}
                        onClick={() => setSelectedCategory(c)}
                        className={`text-xs px-3 py-1.5 border rounded-xs font-medium ${
                          selectedCategory === c ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-neutral-50 border-neutral-200'
                        }`}
                      >
                        {c === 'Attachments' ? 'Magnetic Clip-On Glasses' : c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mobile Shapes */}
                <div>
                  <h4 className="font-bold text-xs uppercase text-neutral-900 mb-2">Shape</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {shapes.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSelectedShape(s)}
                        className={`text-xs px-3 py-1.5 border rounded-xs font-medium ${
                          selectedShape === s ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-neutral-50 border-neutral-200'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mobile Polarized */}
                <div className="pt-2">
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={onlyPolarized}
                      onChange={(e) => setOnlyPolarized(e.target.checked)}
                      className="w-4 h-4 accent-red-600"
                    />
                    <span className="text-xs font-bold text-neutral-900">Only Polarized Optics</span>
                  </label>
                </div>
              </div>

              <div className="pt-6 border-t border-neutral-200 flex gap-2">
                <button
                  onClick={clearAllFilters}
                  className="flex-1 py-3 text-xs font-bold border border-neutral-300 uppercase tracking-wider text-neutral-700"
                >
                  Reset
                </button>
                <button
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="flex-1 py-3 text-xs font-bold bg-neutral-900 text-white uppercase tracking-wider"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
