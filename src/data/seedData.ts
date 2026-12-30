import type { Product, Category, StoreLocation, BlogPost, Banner, Coupon, Customer, Review, Order } from '../types.ts';

export const initialProducts: Product[] = [
  {
    "id": "prod-eye-men-01",
    "slug": "specslook-executive-titanium-browline",
    "name": "Specslook Executive Titanium Browline Eyeglasses",
    "sku": "SL-EG-BRW-MEN01",
    "brand": "SPECSLOOK",
    "price": 6990,
    "salePrice": 5490,
    "description": "Masterfully crafted from aerospace-grade Japanese titanium and hand-beveled Italian acetate. The Executive Titanium Browline delivers refined authority and featherlight comfort for long workdays in front of spreadsheets and boardroom presentations.",
    "shortDescription": "Aerospace-grade titanium browline with hand-beveled acetate and ergonomic nose-pads.",
    "category": "Eyeglasses",
    "subcategory": "Men",
    "featured": true,
    "bestSeller": true,
    "newArrival": true,
    "stock": 42,
    "images": [
      "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Aerospace Titanium & Italian Mazzucchelli Acetate",
      "lensMaterial": "Optical CR-39 Demo Lenses (Upgradable)",
      "lensWidthMm": 52,
      "bridgeMm": 18,
      "templeLengthMm": 145,
      "uvProtection": "100% UV400 Optical Filter",
      "isPolarized": false,
      "frameShape": "Clubmaster",
      "gender": "Men",
      "weightGrams": 19
    },
    "variants": [
      {
        "id": "var-egm1-1",
        "colorName": "Polished Black & Gunmetal",
        "colorHex": "#1C1C1C",
        "frameColor": "Gloss Black / Gunmetal",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-BRW-MEN01-BLK",
        "stock": 16,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-egm1-2",
        "colorName": "Vintage Tortoise & Gold",
        "colorHex": "#6D4C41",
        "frameColor": "Havana Tortoise / 18K Gold",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-BRW-MEN01-TRT",
        "stock": 12,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 84,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-eye-men-02",
    "slug": "specslook-matte-black-wayfarer-optical",
    "name": "Specslook Matte Black Square Optical Eyeglasses",
    "sku": "SL-EG-SQR-MEN02",
    "brand": "SPECSLOOK",
    "price": 5490,
    "salePrice": 3290,
    "description": "An understated modern square silhouette engineered in ultra-flexible Swiss TR90 memory polymer with velvet touch matte finish. Perfectly balances comfort, durability, and bold facial framing.",
    "shortDescription": "Velvet-touch matte black square frames with German 5-barrel spring hinges.",
    "category": "Eyeglasses",
    "subcategory": "Men",
    "featured": true,
    "bestSeller": false,
    "newArrival": true,
    "stock": 35,
    "images": [
      "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Swiss EMS TR90 Polymer",
      "lensMaterial": "Anti-Scratch Demo Optic",
      "lensWidthMm": 54,
      "bridgeMm": 17,
      "templeLengthMm": 142,
      "uvProtection": "100% UV400",
      "isPolarized": false,
      "frameShape": "Square",
      "gender": "Men",
      "weightGrams": 16
    },
    "variants": [
      {
        "id": "var-egm2-1",
        "colorName": "Velvet Matte Black",
        "colorHex": "#121212",
        "frameColor": "Matte Black",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-SQR-MEN02-VBLK",
        "stock": 20,
        "images": [
          "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-egm2-2",
        "colorName": "Slate Charcoal Grey",
        "colorHex": "#374151",
        "frameColor": "Charcoal Grey",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-SQR-MEN02-GRY",
        "stock": 15,
        "images": [
          "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.8,
    "reviewsCount": 62,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-eye-men-03",
    "slug": "specslook-gunmetal-titanium-rectangular",
    "name": "Specslook Gunmetal Titanium Rectangular Eyeglasses",
    "sku": "SL-EG-REC-MEN03",
    "brand": "SPECSLOOK",
    "price": 7490,
    "salePrice": 4890,
    "description": "Sleek, low-profile semi-rimless rectangular frame sculpted from ultra-thin pure titanium wire. Engineered for businessmen, coders, and scholars looking for zero-pressure nose bridges and clean minimalist aesthetics.",
    "shortDescription": "Featherlight pure titanium wire frame with silicone air-cushion nose pads.",
    "category": "Eyeglasses",
    "subcategory": "Men",
    "featured": false,
    "bestSeller": true,
    "newArrival": false,
    "stock": 22,
    "images": [
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Pure Beta Titanium",
      "lensMaterial": "Clear Optical Demo",
      "lensWidthMm": 53,
      "bridgeMm": 18,
      "templeLengthMm": 140,
      "uvProtection": "100% UV400",
      "isPolarized": false,
      "frameShape": "Rectangular",
      "gender": "Men",
      "weightGrams": 14
    },
    "variants": [
      {
        "id": "var-egm3-1",
        "colorName": "Brushed Gunmetal",
        "colorHex": "#4B5563",
        "frameColor": "Gunmetal",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-REC-MEN03-GNM",
        "stock": 22,
        "images": [
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 47,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-eye-wom-01",
    "slug": "specslook-rose-gold-cat-eye-optical",
    "name": "Specslook Rose Gold Cat-Eye Optical Eyeglasses",
    "sku": "SL-EG-CAT-WOM01",
    "brand": "SPECSLOOK",
    "price": 6490,
    "salePrice": 3990,
    "description": "An alluring feminine cat-eye frame featuring subtle geometric wing tips in 18K rose gold ion plating. Delivers an immediate face-lifting visual lift and effortless everyday glamour.",
    "shortDescription": "18K rose-gold plated cat-eye silhouette with subtle geometric temple tips.",
    "category": "Eyeglasses",
    "subcategory": "Women",
    "featured": true,
    "bestSeller": true,
    "newArrival": true,
    "stock": 32,
    "images": [
      "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Monel Metal & 18K Rose Gold Plating",
      "lensMaterial": "Clear Optical Filter",
      "lensWidthMm": 51,
      "bridgeMm": 17,
      "templeLengthMm": 140,
      "uvProtection": "100% UV400",
      "isPolarized": false,
      "frameShape": "Cat-Eye",
      "gender": "Women",
      "weightGrams": 18
    },
    "variants": [
      {
        "id": "var-egw1-1",
        "colorName": "18K Rose Gold",
        "colorHex": "#B76E79",
        "frameColor": "Polished Rose Gold",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-CAT-WOM01-RGD",
        "stock": 18,
        "images": [
          "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-egw1-2",
        "colorName": "Rose Gold with Gloss Black Rim",
        "colorHex": "#262626",
        "frameColor": "Rose Gold / Black Rim",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-CAT-WOM01-RGB",
        "stock": 14,
        "images": [
          "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 96,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-eye-wom-02",
    "slug": "specslook-champagne-crystal-round-optical",
    "name": "Specslook Champagne Crystal Petite Round Eyeglasses",
    "sku": "SL-EG-RND-WOM02",
    "brand": "SPECSLOOK",
    "price": 5990,
    "salePrice": 3690,
    "description": "Translucent champagne crystal bio-acetate sculpted into a gentle rounded wire shape. Softens sharp facial lines while offering a luminous, youthful glow under daylight.",
    "shortDescription": "Luminous crystal champagne bio-acetate with custom metal temple filigree.",
    "category": "Eyeglasses",
    "subcategory": "Women",
    "featured": true,
    "bestSeller": false,
    "newArrival": true,
    "stock": 25,
    "images": [
      "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Crystal Bio-Acetate",
      "lensMaterial": "Clear Optical Filter",
      "lensWidthMm": 49,
      "bridgeMm": 19,
      "templeLengthMm": 138,
      "uvProtection": "100% UV400",
      "isPolarized": false,
      "frameShape": "Round",
      "gender": "Women",
      "weightGrams": 17
    },
    "variants": [
      {
        "id": "var-egw2-1",
        "colorName": "Champagne Crystal",
        "colorHex": "#F7E7CE",
        "frameColor": "Transparent Champagne",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-RND-WOM02-CHM",
        "stock": 15,
        "images": [
          "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-egw2-2",
        "colorName": "Smoky Lavender Crystal",
        "colorHex": "#E6E6FA",
        "frameColor": "Lavender Crystal",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-RND-WOM02-LAV",
        "stock": 10,
        "images": [
          "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.8,
    "reviewsCount": 51,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-eye-wom-03",
    "slug": "specslook-havana-geometric-optical",
    "name": "Specslook Havana Tortoise Geometric Eyeglasses",
    "sku": "SL-EG-GEO-WOM03",
    "brand": "SPECSLOOK",
    "price": 6290,
    "salePrice": 3890,
    "description": "Italian Mazzucchelli tortoise acetate with architectural octagonal beveling. A distinctive statement silhouette loved by stylists, writers, and designers.",
    "shortDescription": "Octagonal beveled Italian tortoise acetate with comfortable keyhole bridge.",
    "category": "Eyeglasses",
    "subcategory": "Women",
    "featured": false,
    "bestSeller": true,
    "newArrival": false,
    "stock": 20,
    "images": [
      "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Italian Mazzucchelli Acetate",
      "lensMaterial": "Clear Optical Demo",
      "lensWidthMm": 50,
      "bridgeMm": 18,
      "templeLengthMm": 140,
      "uvProtection": "100% UV400",
      "isPolarized": false,
      "frameShape": "Hexagonal",
      "gender": "Women",
      "weightGrams": 21
    },
    "variants": [
      {
        "id": "var-egw3-1",
        "colorName": "Rich Amber Havana Tortoise",
        "colorHex": "#8B4513",
        "frameColor": "Amber Tortoise",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-GEO-WOM03-AMB",
        "stock": 20,
        "images": [
          "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 39,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-eye-kid-01",
    "slug": "specslook-junior-flex-tr90-kids-glasses",
    "name": "Specslook Junior Flex-TR90 Unbreakable Kids Eyeglasses",
    "sku": "SL-EG-KID-FLX01",
    "brand": "SPECSLOOK JUNIOR",
    "price": 3990,
    "salePrice": 2490,
    "description": "Specially engineered for kids aged 5 to 14. Molded from 180-degree flexible Swiss TR90 medical-grade polymer with zero metal screws to eliminate injury risk during sports or playground activity.",
    "shortDescription": "180-degree bendable medical polymer with drop-safe magnetic hinge protection.",
    "category": "Eyeglasses",
    "subcategory": "Kids",
    "featured": true,
    "bestSeller": true,
    "newArrival": true,
    "stock": 40,
    "images": [
      "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Medical Swiss TR90 (Hypoallergenic & BPA Free)",
      "lensMaterial": "Polycarbonate Shatterproof Demo",
      "lensWidthMm": 45,
      "bridgeMm": 15,
      "templeLengthMm": 128,
      "uvProtection": "100% UV400 Child Protection",
      "isPolarized": false,
      "frameShape": "Round",
      "gender": "Kids",
      "weightGrams": 12
    },
    "variants": [
      {
        "id": "var-egk1-1",
        "colorName": "Royal Navy & Cyan Blue",
        "colorHex": "#0077B6",
        "frameColor": "Navy Blue / Cyan",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-KID-FLX01-BLU",
        "stock": 22,
        "images": [
          "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-egk1-2",
        "colorName": "Candy Pink & Purple",
        "colorHex": "#E056FD",
        "frameColor": "Pink / Violet",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-KID-FLX01-PNK",
        "stock": 18,
        "images": [
          "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 78,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-eye-kid-02",
    "slug": "specslook-junior-study-blue-block-kids",
    "name": "Specslook Junior Active Study Eyeglasses",
    "sku": "SL-EG-KID-STD02",
    "brand": "SPECSLOOK JUNIOR",
    "price": 3490,
    "salePrice": 1990,
    "description": "Lightweight ergonomic study eyeglasses fitted with anti-slip silicone ear-grips to prevent slipping while writing or reading. Pair with SL BluPro or SL Anti Glare for optimum digital screen learning comfort.",
    "shortDescription": "Anti-slip ear hooks with featherlight build designed for classroom concentration.",
    "category": "Eyeglasses",
    "subcategory": "Kids",
    "featured": false,
    "bestSeller": true,
    "newArrival": false,
    "stock": 35,
    "images": [
      "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Eco-Flex TR90",
      "lensMaterial": "Optical Clear Demo",
      "lensWidthMm": 46,
      "bridgeMm": 16,
      "templeLengthMm": 130,
      "uvProtection": "100% UV400",
      "isPolarized": false,
      "frameShape": "Square",
      "gender": "Kids",
      "weightGrams": 11
    },
    "variants": [
      {
        "id": "var-egk2-1",
        "colorName": "Jet Black & Lime Green Grips",
        "colorHex": "#32CD32",
        "frameColor": "Black / Lime",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-KID-STD02-LME",
        "stock": 20,
        "images": [
          "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-egk2-2",
        "colorName": "Crystal Aqua Clear",
        "colorHex": "#48CAE4",
        "frameColor": "Transparent Aqua",
        "lensColor": "Clear Optical Demo",
        "sku": "SL-EG-KID-STD02-AQA",
        "stock": 15,
        "images": [
          "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.8,
    "reviewsCount": 42,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-sun-men-01",
    "slug": "specslook-aviator-pilot-polar-gold",
    "name": "Specslook Aviator Pilot Polarized Gold Sunglasses",
    "sku": "SL-SG-AV-MEN01",
    "brand": "SPECSLOOK",
    "price": 9990,
    "salePrice": 6990,
    "description": "The pinnacle of masculine aviator design. Features 18K gold-electroplated double bridge metal with authentic emerald green polarized crystal lenses for razor-sharp visual fidelity on road drives and bright sunny days.",
    "shortDescription": "18K gold plated pilot frame with emerald green crystal polarized glass.",
    "category": "Sunglasses",
    "subcategory": "Men",
    "featured": true,
    "bestSeller": true,
    "newArrival": false,
    "stock": 45,
    "images": [
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Monel Metal with 18K Gold Finish",
      "lensMaterial": "Mineral Crystal Glass G-15",
      "lensWidthMm": 58,
      "bridgeMm": 14,
      "templeLengthMm": 135,
      "uvProtection": "100% UV400 Polarization",
      "isPolarized": true,
      "frameShape": "Aviator",
      "gender": "Men",
      "weightGrams": 31
    },
    "variants": [
      {
        "id": "var-sgm1-1",
        "colorName": "Gold / Emerald Green Polarized",
        "colorHex": "#D4AF37",
        "frameColor": "18K Gold",
        "lensColor": "Crystal Green G-15",
        "sku": "SL-SG-AV-MEN01-GLD",
        "stock": 25,
        "images": [
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-sgm1-2",
        "colorName": "Gunmetal / Polarized Grey Mirror",
        "colorHex": "#4A4A4A",
        "frameColor": "Gunmetal",
        "lensColor": "Silver Flash Polarized",
        "sku": "SL-SG-AV-MEN01-GNM",
        "stock": 20,
        "images": [
          "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 165,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-sun-men-02",
    "slug": "specslook-justin-matte-black-wrap",
    "name": "Specslook Justin Matte Black Wrap Sunglasses",
    "sku": "SL-SG-JUS-MEN02",
    "brand": "SPECSLOOK",
    "price": 8490,
    "salePrice": 5490,
    "description": "Inspired by iconic street culture, the Justin delivers a slightly larger rectangular frame with a luxurious rubberized matte black touch and dark grey gradient UV400 lenses.",
    "shortDescription": "Rubberized matte black rectangular frame with dark gradient UV400 lenses.",
    "category": "Sunglasses",
    "subcategory": "Men",
    "featured": true,
    "bestSeller": false,
    "newArrival": true,
    "stock": 30,
    "images": [
      "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Rubberized Soft-Touch Nylon",
      "lensMaterial": "Polycarbonate UV400",
      "lensWidthMm": 55,
      "bridgeMm": 16,
      "templeLengthMm": 145,
      "uvProtection": "100% UV400",
      "isPolarized": true,
      "frameShape": "Square",
      "gender": "Men",
      "weightGrams": 28
    },
    "variants": [
      {
        "id": "var-sgm2-1",
        "colorName": "Rubberized Matte Black",
        "colorHex": "#141414",
        "frameColor": "Matte Black",
        "lensColor": "Grey Gradient Polarized",
        "sku": "SL-SG-JUS-MEN02-RBLK",
        "stock": 30,
        "images": [
          "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.8,
    "reviewsCount": 73,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-sun-wom-01",
    "slug": "specslook-glam-oversized-butterfly-sunglasses",
    "name": "Specslook Oversized Glam Butterfly Sunglasses",
    "sku": "SL-SG-BTF-WOM01",
    "brand": "SPECSLOOK",
    "price": 8990,
    "salePrice": 5990,
    "description": "Statement oversized silhouette with butterfly contours hand-polished in rich black and honey tortoiseshell. Designed to frame high cheekbones and provide complete wrap-around sun shielding.",
    "shortDescription": "Dramatically sculpted oversized butterfly frame with gradient bronze lenses.",
    "category": "Sunglasses",
    "subcategory": "Women",
    "featured": true,
    "bestSeller": true,
    "newArrival": true,
    "stock": 25,
    "images": [
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "High-Density Italian Acetate",
      "lensMaterial": "Nylon Gradient UV400",
      "lensWidthMm": 56,
      "bridgeMm": 17,
      "templeLengthMm": 140,
      "uvProtection": "100% UV400 Absorption",
      "isPolarized": true,
      "frameShape": "Cat-Eye",
      "gender": "Women",
      "weightGrams": 32
    },
    "variants": [
      {
        "id": "var-sgw1-1",
        "colorName": "Gloss Black / Smoked Gradient",
        "colorHex": "#0A0A0A",
        "frameColor": "Gloss Black",
        "lensColor": "Smoked Gradient",
        "sku": "SL-SG-BTF-WOM01-BLK",
        "stock": 15,
        "images": [
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-sgw1-2",
        "colorName": "Honey Tortoise / Warm Bronze",
        "colorHex": "#A0522D",
        "frameColor": "Honey Tortoise",
        "lensColor": "Warm Bronze Gradient",
        "sku": "SL-SG-BTF-WOM01-HNY",
        "stock": 10,
        "images": [
          "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 112,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-sun-wom-02",
    "slug": "specslook-rose-gold-hexagonal-sunglasses",
    "name": "Specslook Hexagonal Rose Gold Sunglasses",
    "sku": "SL-SG-HEX-WOM02",
    "brand": "SPECSLOOK",
    "price": 9490,
    "salePrice": 6290,
    "description": "Slender hexagonal metal geometry in radiant 18K rose gold. Fitted with flat crystal pink-champagne flash mirror lenses that offer stunning reflective warmth and full UV400 defense.",
    "shortDescription": "Slim hexagonal wireframe with pink-champagne flash crystal lenses.",
    "category": "Sunglasses",
    "subcategory": "Women",
    "featured": false,
    "bestSeller": true,
    "newArrival": false,
    "stock": 22,
    "images": [
      "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "18K Rose Gold Ion-Plated Metal",
      "lensMaterial": "Flat Crystal Glass",
      "lensWidthMm": 51,
      "bridgeMm": 21,
      "templeLengthMm": 145,
      "uvProtection": "100% UV400",
      "isPolarized": false,
      "frameShape": "Hexagonal",
      "gender": "Women",
      "weightGrams": 27
    },
    "variants": [
      {
        "id": "var-sgw2-1",
        "colorName": "Rose Gold & Pink Mirror",
        "colorHex": "#E0A96D",
        "frameColor": "Rose Gold",
        "lensColor": "Champagne Pink Mirror",
        "sku": "SL-SG-HEX-WOM02-PNK",
        "stock": 22,
        "images": [
          "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.8,
    "reviewsCount": 68,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-sun-kid-01",
    "slug": "specslook-junior-pilot-uv400-kids-aviator",
    "name": "Specslook Junior Pilot 100% UV400 Kids Aviator",
    "sku": "SL-SG-KID-AV01",
    "brand": "SPECSLOOK JUNIOR",
    "price": 3490,
    "salePrice": 1990,
    "description": "Iconic aviator silhouette scaled down specifically for growing children aged 4 to 12. Equipped with drop-safe impact-resistant TAC polarized lenses and flexible temple tips.",
    "shortDescription": "Child-safe mini aviator with 100% UV400 polarized glare control.",
    "category": "Sunglasses",
    "subcategory": "Kids",
    "featured": true,
    "bestSeller": true,
    "newArrival": true,
    "stock": 30,
    "images": [
      "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Flex-Alloy & Rubber Temple Tips",
      "lensMaterial": "Impact-Safe TAC Polarized",
      "lensWidthMm": 48,
      "bridgeMm": 13,
      "templeLengthMm": 125,
      "uvProtection": "100% UV400 Child Eye Protection",
      "isPolarized": true,
      "frameShape": "Aviator",
      "gender": "Kids",
      "weightGrams": 16
    },
    "variants": [
      {
        "id": "var-sgk1-1",
        "colorName": "Silver Frame / Sky Blue Mirror",
        "colorHex": "#00B4D8",
        "frameColor": "Silver / Cyan",
        "lensColor": "Sky Blue Flash",
        "sku": "SL-SG-KID-AV01-BLU",
        "stock": 18,
        "images": [
          "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-sgk1-2",
        "colorName": "Gold Frame / Green Polarized",
        "colorHex": "#D4AF37",
        "frameColor": "Gold",
        "lensColor": "G-15 Green Polarized",
        "sku": "SL-SG-KID-AV01-GLD",
        "stock": 12,
        "images": [
          "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 54,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-sun-kid-02",
    "slug": "specslook-junior-shatterproof-beach-wayfarer",
    "name": "Specslook Junior Shatterproof Polarized Wayfarer",
    "sku": "SL-SG-KID-WF02",
    "brand": "SPECSLOOK JUNIOR",
    "price": 3290,
    "salePrice": 1890,
    "description": "Vibrant, indestructible rubberized sunglasses made for beach vacations, family road trips, and sunny school sports days. Can bend, twist, and drop without shattering.",
    "shortDescription": "Flexible rubberized frames with anti-reflective polarized UV400 shield.",
    "category": "Sunglasses",
    "subcategory": "Kids",
    "featured": false,
    "bestSeller": false,
    "newArrival": true,
    "stock": 25,
    "images": [
      "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Rubberized Food-Grade TPEE",
      "lensMaterial": "Shatterproof TAC Polarized",
      "lensWidthMm": 47,
      "bridgeMm": 15,
      "templeLengthMm": 124,
      "uvProtection": "100% UV400 Polarized",
      "isPolarized": true,
      "frameShape": "Wayfarer",
      "gender": "Kids",
      "weightGrams": 14
    },
    "variants": [
      {
        "id": "var-sgk2-1",
        "colorName": "Neon Orange & Ocean Blue",
        "colorHex": "#FF7B00",
        "frameColor": "Orange / Blue",
        "lensColor": "Dark Smoke Polarized",
        "sku": "SL-SG-KID-WF02-ORG",
        "stock": 25,
        "images": [
          "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.8,
    "reviewsCount": 38,
    "createdAt": "2026-09-13T15:32:17.489Z"
  },
  {
    "id": "prod-001",
    "slug": "aviator-classic-gold-g15",
    "name": "Specslook Aviator Classic Gold",
    "sku": "SL-AV-3025-GLD",
    "brand": "SPECSLOOK",
    "price": 11990,
    "salePrice": 8990,
    "description": "Currently one of the most iconic sunglass models in the world, the Specslook Aviator Classic was originally designed for aviators in 1937. Aviator Classic sunglasses are a timeless model that combines great aviator styling with exceptional quality, performance and comfort. With a classic gold frame, you can see the world through the legendary crystal green G-15 lens that offers optimal visual clarity and 100% UV protection.",
    "shortDescription": "Legendary teardrop frame with polished 18K gold finish and crystal green G-15 lenses.",
    "category": "Sunglasses",
    "subcategory": "Aviator",
    "featured": true,
    "bestSeller": true,
    "newArrival": false,
    "stock": 43,
    "images": [
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Monel Metal with 18K Gold Ion Plating",
      "lensMaterial": "Mineral Crystal Glass G-15",
      "lensWidthMm": 58,
      "bridgeMm": 14,
      "templeLengthMm": 135,
      "uvProtection": "100% UV400 Absorption",
      "isPolarized": true,
      "frameShape": "Aviator",
      "gender": "Unisex",
      "weightGrams": 31
    },
    "variants": [
      {
        "id": "var-001-1",
        "colorName": "Gold / Crystal Green G-15",
        "colorHex": "#D4AF37",
        "frameColor": "Polished Gold",
        "lensColor": "Crystal Green G-15",
        "sku": "SL-AV-3025-GLD-58",
        "stock": 24,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-001-2",
        "colorName": "Matte Black / Polarized Grey",
        "colorHex": "#111111",
        "frameColor": "Matte Black",
        "lensColor": "Polarized Dark Grey",
        "sku": "SL-AV-3025-BLK-58",
        "stock": 20,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 142,
    "createdAt": "2026-08-13T07:27:29.981Z"
  },
  {
    "id": "prod-002",
    "slug": "original-wayfarer-classic-black",
    "name": "Specslook Original Wayfarer Classic",
    "sku": "SL-WF-2140-BLK",
    "brand": "SPECSLOOK",
    "price": 12990,
    "salePrice": 9490,
    "description": "The Specslook Original Wayfarer Classic is the most recognizable style in the history of sunglasses. Since its initial design in 1952, Wayfarer has gained popularity among celebrities, musicians, artists and those with an impeccable fashion sense. As an iconic style of sunglasses, Original Wayfarer Classic always makes a statement. Choose classic black acetate with green G-15 lenses.",
    "shortDescription": "The defining silhouette of modern counterculture in hand-polished glossy black Italian acetate.",
    "category": "Sunglasses",
    "subcategory": "Wayfarer",
    "featured": true,
    "bestSeller": true,
    "newArrival": false,
    "stock": 38,
    "images": [
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Hand-Polished Mazzucchelli Italian Acetate",
      "lensMaterial": "Mineral Crystal Glass B-15",
      "lensWidthMm": 50,
      "bridgeMm": 22,
      "templeLengthMm": 150,
      "uvProtection": "100% UV400 Filtering",
      "isPolarized": true,
      "frameShape": "Wayfarer",
      "gender": "Unisex",
      "weightGrams": 42
    },
    "variants": [
      {
        "id": "var-002-1",
        "colorName": "Polished Black / G-15 Green",
        "colorHex": "#000000",
        "frameColor": "Gloss Black",
        "lensColor": "Classic Green G-15",
        "sku": "SL-WF-2140-901",
        "stock": 22,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-002-2",
        "colorName": "Tortoise Havana / Brown Gradient",
        "colorHex": "#5C381E",
        "frameColor": "Havana Tortoise",
        "lensColor": "Brown Gradient B-15",
        "sku": "SL-WF-2140-902",
        "stock": 16,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.8,
    "reviewsCount": 118,
    "createdAt": "2026-08-18T07:27:29.981Z"
  },
  {
    "id": "prod-003",
    "slug": "clubmaster-classic-browline",
    "name": "Specslook Clubmaster Classic Browline",
    "sku": "SL-CM-3016-EBN",
    "brand": "SPECSLOOK",
    "price": 13490,
    "salePrice": 9990,
    "description": "Specslook Clubmaster Classic sunglasses are retro and timeless. Inspired by the 50s, the unmistakable design of the Clubmaster has been repeatedly selected by historical intellectuals and cultural leaders. While wearing the Specslook Clubmaster Classic design, you will always make a statement. Combining refined ebony acetate browline with polished gold accents.",
    "shortDescription": "Retro mid-century browline design combining ebony acetate and gold metal rims.",
    "category": "Sunglasses",
    "subcategory": "Clubmaster",
    "featured": true,
    "bestSeller": false,
    "newArrival": false,
    "stock": 28,
    "images": [
      "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Dual Acetate & Monel Metal Browline",
      "lensMaterial": "Anti-Reflective Mineral Crystal",
      "lensWidthMm": 51,
      "bridgeMm": 21,
      "templeLengthMm": 145,
      "uvProtection": "100% UV400 Block",
      "isPolarized": false,
      "frameShape": "Clubmaster",
      "gender": "Unisex",
      "weightGrams": 37
    },
    "variants": [
      {
        "id": "var-003-1",
        "colorName": "Ebony Gold / Crystal Green",
        "colorHex": "#1E1E1E",
        "frameColor": "Black & Gold",
        "lensColor": "Green Solid",
        "sku": "SL-CM-3016-W0365",
        "stock": 18,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-003-2",
        "colorName": "Spotted Havana / Gold",
        "colorHex": "#704214",
        "frameColor": "Mock Tortoise",
        "lensColor": "Brown Classic",
        "sku": "SL-CM-3016-W0366",
        "stock": 10,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.7,
    "reviewsCount": 89,
    "createdAt": "2026-08-23T07:27:29.981Z"
  },
  {
    "id": "prod-004",
    "slug": "round-metal-legend-gold",
    "name": "Specslook Round Metal Legend",
    "sku": "SL-RM-3447-GLD",
    "brand": "SPECSLOOK",
    "price": 11490,
    "salePrice": 8490,
    "description": "The Specslook Round Metal sunglasses are totally retro. This look has been worn by legendary musicians and inspired by the 1960s counter-culture when this style first originated. The unisex metal, iconic sunglasses are known for their defined round crystal lenses and distinct curved brow bar, adjustable nose pads, and thin metal temples with plastic end tips.",
    "shortDescription": "1960s counter-culture icon with circular wire frame and curved brow bar.",
    "category": "Sunglasses",
    "subcategory": "Round",
    "featured": true,
    "bestSeller": true,
    "newArrival": false,
    "stock": 32,
    "images": [
      "https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Fine Gauge Stainless Steel & Monel",
      "lensMaterial": "Precision Ground Optical Glass",
      "lensWidthMm": 50,
      "bridgeMm": 21,
      "templeLengthMm": 145,
      "uvProtection": "100% UV400 Protection",
      "isPolarized": true,
      "frameShape": "Round",
      "gender": "Unisex",
      "weightGrams": 28
    },
    "variants": [
      {
        "id": "var-004-1",
        "colorName": "Polished Gold / G-15 Green",
        "colorHex": "#E5C158",
        "frameColor": "Gold Wire",
        "lensColor": "Crystal Green",
        "sku": "SL-RM-3447-001",
        "stock": 20,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-004-2",
        "colorName": "Silver / Flash Blue Mirrored",
        "colorHex": "#C0C0C0",
        "frameColor": "Polished Silver",
        "lensColor": "Mirrored Blue Flash",
        "sku": "SL-RM-3447-112",
        "stock": 12,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 97,
    "createdAt": "2026-08-28T07:27:29.981Z"
  },
  {
    "id": "prod-005",
    "slug": "hexagonal-flat-lenses-copper",
    "name": "Specslook Hexagonal Flat Lenses",
    "sku": "SL-HX-3548-COP",
    "brand": "SPECSLOOK",
    "price": 12490,
    "salePrice": 8990,
    "description": "What do you get when you cross a circle with a square? You get the hexagonal Specslook Flat Lenses. An evolution of round sunglasses with flat crystal lenses. Hexagonal shape provides an ultra-contemporary edge to timeless metallic elegance.",
    "shortDescription": "Contemporary geometric geometric sunglasses with ultra-flat crystal lenses and coin-edge profile.",
    "category": "Sunglasses",
    "subcategory": "Hexagonal",
    "featured": false,
    "bestSeller": false,
    "newArrival": true,
    "stock": 24,
    "images": [
      "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Ultra-thin Metallic Alloy",
      "lensMaterial": "Flat Crystal Mineral Glass",
      "lensWidthMm": 51,
      "bridgeMm": 21,
      "templeLengthMm": 145,
      "uvProtection": "100% UV400",
      "isPolarized": false,
      "frameShape": "Hexagonal",
      "gender": "Unisex",
      "weightGrams": 27
    },
    "variants": [
      {
        "id": "var-005-1",
        "colorName": "Copper Gold / Classic Green",
        "colorHex": "#B87333",
        "frameColor": "Copper Gold",
        "lensColor": "Green",
        "sku": "SL-HX-3548-001",
        "stock": 14,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-005-2",
        "colorName": "Matte Gunmetal / Grey Gradient",
        "colorHex": "#43464B",
        "frameColor": "Gunmetal",
        "lensColor": "Grey Gradient",
        "sku": "SL-HX-3548-002",
        "stock": 10,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.6,
    "reviewsCount": 42,
    "createdAt": "2026-09-02T07:27:29.981Z"
  },
  {
    "id": "prod-006",
    "slug": "blue-light-blocker-pro-acetate",
    "name": "Specslook Blue-Cut Optics Elite",
    "sku": "SL-EG-7040-BLU",
    "brand": "SPECSLOOK",
    "price": 8990,
    "salePrice": 5990,
    "description": "Engineered for digital nomads, professionals and gamers. Specslook Blue-Cut lenses filter out harmful high-energy blue-violet light (HEV) emitted by digital screens, smartphones, and LEDs. Reduces digital eye strain, glare, headaches and improves sleep quality. Handcrafted lightweight acetate frame for all-day ergonomic comfort.",
    "shortDescription": "Ergonomic Japanese acetate eyeglasses with zero-glare blue-light filtering lenses.",
    "category": "Blue Light Blockers",
    "subcategory": "Eyeglasses",
    "featured": true,
    "bestSeller": true,
    "newArrival": false,
    "stock": 50,
    "images": [
      "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Ultra-light Italian Acetate & Beta Titanium",
      "lensMaterial": "Polycarbonate with Blue-Block AR Coating",
      "lensWidthMm": 52,
      "bridgeMm": 18,
      "templeLengthMm": 142,
      "uvProtection": "100% UV400 + 40% HEV Blue Light",
      "isPolarized": false,
      "frameShape": "Square",
      "gender": "Unisex",
      "weightGrams": 22
    },
    "variants": [
      {
        "id": "var-006-1",
        "colorName": "Crystal Clear / Anti-Blue",
        "colorHex": "#F0F4F8",
        "frameColor": "Transparent Crystal",
        "lensColor": "Clear with Subtle Blue Reflex",
        "sku": "SL-EG-7040-CLR",
        "stock": 30,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-006-2",
        "colorName": "Midnight Black / Anti-Blue",
        "colorHex": "#0A0A0A",
        "frameColor": "Midnight Black",
        "lensColor": "Clear with Subtle Blue Reflex",
        "sku": "SL-EG-7040-BLK",
        "stock": 20,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 164,
    "createdAt": "2026-08-31T07:27:29.981Z"
  },
  {
    "id": "prod-007",
    "slug": "titanium-aviator-polarized-polarvue",
    "name": "Specslook Titanium SpecPolar Polarized",
    "sku": "SL-TI-8090-CHR",
    "brand": "SPECSLOOK",
    "price": 18990,
    "salePrice": 14990,
    "description": "The pinnacle of luxury eyewear engineering. Crafted from aerospace-grade solid Japanese Beta-Titanium, weighing merely 18 grams while offering unbeatable tensile strength and zero corrosion. Equipped with patented SpecPolar polarized lenses that calibrate light spectrum for intensified color vibrancy, hyper-defined contrasts and eliminated reflection glare.",
    "shortDescription": "Aerospace-grade Japanese Titanium with SpecPolar color-enhancing polarized optics.",
    "category": "Polarized",
    "subcategory": "Aviator",
    "featured": true,
    "bestSeller": false,
    "newArrival": true,
    "stock": 15,
    "images": [
      "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "100% Pure Japanese Beta-Titanium",
      "lensMaterial": "High-Definition SpecPolar Polarized Glass",
      "lensWidthMm": 59,
      "bridgeMm": 15,
      "templeLengthMm": 140,
      "uvProtection": "100% UV400 + Polarized Cat 3",
      "isPolarized": true,
      "frameShape": "Aviator",
      "gender": "Unisex",
      "weightGrams": 18
    },
    "variants": [
      {
        "id": "var-007-1",
        "colorName": "Titanium Pewter / Silver SpecPolar",
        "colorHex": "#8A8D8F",
        "frameColor": "Brushed Titanium",
        "lensColor": "Silver Flash Polarized",
        "sku": "SL-TI-8090-PWT",
        "stock": 8,
        "size": "Large (54mm)",
        "images": [
          "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-007-2",
        "colorName": "Rose Gold / Bronze Polarized",
        "colorHex": "#B76E79",
        "frameColor": "Rose Gold Titanium",
        "lensColor": "Bronze Gradient Polarized",
        "sku": "SL-TI-8090-RSG",
        "stock": 7,
        "size": "Standard (50mm)",
        "images": [
          "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 5,
    "reviewsCount": 56,
    "createdAt": "2026-09-07T07:27:29.981Z"
  },
  {
    "id": "prod-008",
    "slug": "justin-matte-rubber-black",
    "name": "Specslook Justin Matte Rubberized",
    "sku": "SL-JU-4165-MAT",
    "brand": "SPECSLOOK",
    "price": 10490,
    "salePrice": 7990,
    "description": "Specslook Justin may just be one of the coolest looks in the Specslook collection. Inspired by the iconic Wayfarer sunglasses, this style has been redesigned with slightly larger rectangle lenses, fresh new frame colors, stunning colored lenses and a rubberized frame finish to really give it that extra edge.",
    "shortDescription": "Contemporary oversized Wayfarer silhouette with tactile rubberized soft-touch matte finish.",
    "category": "Sunglasses",
    "subcategory": "Wayfarer",
    "featured": false,
    "bestSeller": true,
    "newArrival": false,
    "stock": 40,
    "images": [
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Rubberized Injection Molded Nylon",
      "lensMaterial": "Polycarbonate Polarized Grey Gradient",
      "lensWidthMm": 54,
      "bridgeMm": 16,
      "templeLengthMm": 145,
      "uvProtection": "100% UV400",
      "isPolarized": true,
      "frameShape": "Square",
      "gender": "Men",
      "weightGrams": 30
    },
    "variants": [
      {
        "id": "var-008-1",
        "colorName": "Matte Black / Gradient Grey",
        "colorHex": "#1B1B1B",
        "frameColor": "Matte Rubber Black",
        "lensColor": "Grey Gradient",
        "sku": "SL-JU-4165-622",
        "stock": 25,
        "size": "Large (54mm)",
        "images": [
          "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-008-2",
        "colorName": "Matte Havana / Brown Gradient",
        "colorHex": "#4A2F1B",
        "frameColor": "Rubberized Havana",
        "lensColor": "Brown Gradient",
        "sku": "SL-JU-4165-865",
        "stock": 15,
        "size": "Large (54mm)",
        "images": [
          "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.8,
    "reviewsCount": 77,
    "createdAt": "2026-08-25T07:27:29.981Z"
  },
  {
    "id": "prod-009",
    "slug": "specslook-6in1-magnetic-clip-on-eyeglasses",
    "name": "Specslook 6-in-1 Magnetic Clip-On Eyeglasses XL",
    "sku": "SL-MAG-6IN1-BLK",
    "brand": "SPECSLOOK",
    "price": 4999,
    "salePrice": 1999,
    "description": "The ultimate all-in-one convertible eyewear system. Crafted around an ultra-lightweight Swiss TR90 optical base frame engineered for clear everyday prescription or computer lenses, this system includes 5 magnetic snap-on front clips: Polarized Dark Grey Sunglasses, Amber Night Driving (anti-glare & blue-blocking), Ice Blue Mirrored, Golden Yellow High-Contrast & Warm Havana Brown. Neodymium magnetic locks snap securely into place with zero wobble.",
    "shortDescription": "Optical base frame + 5 magnetic snap-on sunglasses & night driving clip lenses with premium carry pouch.",
    "category": "Attachments",
    "subcategory": "Clip-On Eyeglasses",
    "featured": true,
    "bestSeller": true,
    "newArrival": true,
    "stock": 0,
    "images": [
      "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "TR90 Swiss Memory Polymer",
      "lensMaterial": "TAC Polarized + Optical Demo Base",
      "lensWidthMm": 53,
      "bridgeMm": 18,
      "templeLengthMm": 142,
      "uvProtection": "100% UV400 on all clip-ons",
      "isPolarized": true,
      "frameShape": "Rectangular",
      "gender": "Unisex",
      "weightGrams": 21
    },
    "variants": [
      {
        "id": "var-009-1",
        "colorName": "Matte Black (with 5 Clips)",
        "colorHex": "#1B1B1B",
        "frameColor": "Matte Black",
        "lensColor": "Clear Base + 5 Sun/Driving Clips",
        "sku": "SL-MAG-6IN1-BLK",
        "stock": 0,
        "size": "Medium (53mm)",
        "images": [
          "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-009-2",
        "colorName": "Gloss Tortoise (with 5 Clips)",
        "colorHex": "#5C381E",
        "frameColor": "Dark Tortoise Shell",
        "lensColor": "Clear Base + 5 Sun/Driving Clips",
        "sku": "SL-MAG-6IN1-TOR",
        "stock": 0,
        "size": "Medium (53mm)",
        "images": [
          "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.9,
    "reviewsCount": 342897,
    "preBook": {
      "enabled": true,
      "restockLabel": "1/1/27 - New Year Fest"
    },
    "createdAt": "2026-09-01T08:00:00.000Z"
  },
  {
    "id": "prod-010",
    "slug": "specslook-2in1-magnetic-polarized-clip-on-eyeglasses",
    "name": "Specslook 2-in-1 Magnetic Polarized Clip-On Eyeglasses",
    "sku": "SL-MAG-2IN1-BLK",
    "brand": "SPECSLOOK",
    "price": 3499,
    "salePrice": 1999,
    "description": "Featherweight, minimalist optical eyeglasses with an integrated magnetic polarized sunglasses clip. Built with aerospace-grade Ultem polymer for incredible flexibility, extreme lightness, and seamless magnetic latching. Instant conversion from crisp optical eyeglasses to dark polarized sunglasses.",
    "shortDescription": "Ultra-flexible optical eyeglasses with seamless magnetic polarized sunglass clip-on.",
    "category": "Attachments",
    "subcategory": "Clip-On Eyeglasses",
    "featured": true,
    "bestSeller": true,
    "newArrival": true,
    "stock": 40,
    "images": [
      "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80"
    ],
    "specifications": {
      "frameMaterial": "Aerospace Ultem Resin",
      "lensMaterial": "Polarized TAC Film UV400",
      "lensWidthMm": 51,
      "bridgeMm": 19,
      "templeLengthMm": 140,
      "uvProtection": "100% UV400",
      "isPolarized": true,
      "frameShape": "Round",
      "gender": "Unisex",
      "weightGrams": 18
    },
    "variants": [
      {
        "id": "var-010-1",
        "colorName": "Midnight Black & Gunmetal",
        "colorHex": "#18181B",
        "frameColor": "Midnight Black",
        "lensColor": "Clear Base + Dark Grey Polarized Clip",
        "sku": "SL-MAG-2IN1-BLK",
        "stock": 25,
        "size": "Medium (51mm)",
        "images": [
          "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1000&q=80",
          "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80"
        ]
      },
      {
        "id": "var-010-2",
        "colorName": "Transparent Grey / Blue Polarized Clip",
        "colorHex": "#64748B",
        "frameColor": "Translucent Grey",
        "lensColor": "Clear Base + Deep Ocean Blue Polarized Clip",
        "sku": "SL-MAG-2IN1-GRY",
        "stock": 15,
        "size": "Medium (51mm)",
        "images": [
          "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1000&q=80"
        ]
      }
    ],
    "rating": 4.8,
    "reviewsCount": 42,
    "createdAt": "2026-09-02T08:00:00.000Z"
  }
];

export const initialCategories: Category[] = [
  {
    "id": "cat-eyeglasses",
    "slug": "eyeglasses",
    "name": "Eyeglasses",
    "description": "Precision optical frames tailored for prescription clarity, digital screen comfort, and bespoke styling.",
    "image": "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=800&q=80",
    "itemCount": 12,
    "featured": true
  },
  {
    "id": "cat-sunglasses",
    "slug": "sunglasses",
    "name": "Sunglasses",
    "description": "Iconic silhouettes, legendary crystal lenses, 100% UV400 shield and high-contrast polarization.",
    "image": "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80",
    "itemCount": 12,
    "featured": true
  },
  {
    "id": "cat-eye-men",
    "slug": "eyeglasses-men",
    "name": "Eyeglasses for Men",
    "description": "Executive titanium, matte black rectangulars, and bold acetate browlines built for professional sharpness.",
    "image": "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=800&q=80",
    "itemCount": 4,
    "featured": true
  },
  {
    "id": "cat-eye-women",
    "slug": "eyeglasses-women",
    "name": "Eyeglasses for Women",
    "description": "Sculpted cat-eyes, elegant champagne crystal rounds, and featherlight rose-gold geometric frames.",
    "image": "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=800&q=80",
    "itemCount": 4,
    "featured": true
  },
  {
    "id": "cat-eye-kids",
    "slug": "eyeglasses-kids",
    "name": "Eyeglasses for Kids",
    "description": "Shatterproof flex TR90, drop-safe memory hinges, and blue-light screen defense for active youngsters.",
    "image": "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=800&q=80",
    "itemCount": 4,
    "featured": true
  },
  {
    "id": "cat-sun-men",
    "slug": "sunglasses-men",
    "name": "Sunglasses for Men",
    "description": "Commanding Aviators, high-definition Polarized Wayfarers, and sports wraparounds with glare cancellation.",
    "image": "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=800&q=80",
    "itemCount": 4,
    "featured": true
  },
  {
    "id": "cat-sun-women",
    "slug": "sunglasses-women",
    "name": "Sunglasses for Women",
    "description": "High-fashion oversized butterflies, gradient cat-eyes, and metallic accents with 100% UV400 defense.",
    "image": "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80",
    "itemCount": 4,
    "featured": true
  },
  {
    "id": "cat-sun-kids",
    "slug": "sunglasses-kids",
    "name": "Sunglasses for Kids",
    "description": "Safe rubberized frames, polarized shatter-resistant optics, and vibrant UV400 shades for outdoor play.",
    "image": "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=800&q=80",
    "itemCount": 4,
    "featured": true
  },
  {
    "id": "cat-attachments",
    "slug": "attachments",
    "name": "Attachments",
    "description": "Convertible 6-in-1 and 2-in-1 magnetic clip-on frames that switch seamlessly from optical eyeglasses to sunglasses in 1 second.",
    "image": "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=800&q=80",
    "itemCount": 2,
    "featured": true
  },
  {
    "id": "cat-polarized",
    "slug": "polarized",
    "name": "Polarized",
    "description": "High-definition polarized optics that eliminate 99.9% of blinding road, water, and outdoor glare.",
    "image": "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=800&q=80",
    "itemCount": 8,
    "featured": true
  },
  {
    "id": "cat-blue-light-blockers",
    "slug": "blue-light-blockers",
    "name": "Blue Light Blockers",
    "description": "Zero eye strain anti-fatigue lenses engineered for computer screens, gaming, and digital devices.",
    "image": "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=800&q=80",
    "itemCount": 5,
    "featured": true
  }
];

export const initialStores: StoreLocation[] = [
  {
    "id": "store-sl1",
    "name": "SPECSLOOK SL1",
    "city": "Gurugram",
    "address": "Dreamz Mall, Sector 4 / 7, Gurugram, Haryana - 122001",
    "phone": "+91 83688 53448",
    "email": "sl1.dreamz@specslook.com",
    "timings": "Mon - Sun: 10:30 AM - 9:30 PM",
    "features": [
      "Mini Optical Studio",
      "Comprehensive Zeiss Eye Exam",
      "Custom Prescription Lens Lab",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": "/assets/stores/sl1_store.jpg"
  },
  {
    "id": "store-sl2",
    "name": "SPECSLOOK SL2",
    "city": "Gurugram",
    "address": "Sec 5 Circle, Railway Road, Gurugram, Haryana - 122006",
    "phone": "+91 83688 53448",
    "email": "sl2.sec5@specslook.com",
    "timings": "Mon - Sun: 10:30 AM - 9:30 PM",
    "features": [
      "Iconic Aviator & Wayfarer Vault",
      "3D Facial Scanning & Fitting",
      "Zero-Power Blue Cut Testing Bar",
      "Same-Day Lens Dispensing"
    ],
    "image": "/assets/stores/sl2_store.jpg"
  },
  {
    "id": "store-sl3",
    "name": "SPECSLOOK SL3",
    "city": "Gurugram",
    "address": "Sector 85, Multi-Brand Eyewear Boulevard, Gurugram, Haryana - 122004",
    "phone": "+91 83688 53448",
    "email": "sl3.sec85@specslook.com",
    "timings": "Mon - Sun: 10:30 AM - 9:30 PM",
    "features": [
      "Handcrafted Titanium & Acetate Gallery",
      "Certified Senior Optometrists",
      "Polarized Glare Simulator",
      "VIP Doorstep Trial Service"
    ],
    "image": "/assets/stores/sl3_store.jpg"
  },
  {
    "id": "store-sl4",
    "name": "SPECSLOOK SL4",
    "city": "Gurugram",
    "address": "Sector 103, Dwarka Expressway Corridor, Gurugram, Haryana - 122006",
    "phone": "+91 83688 53448",
    "email": "sl4.sec103@specslook.com",
    "timings": "Mon - Sun: 10:30 AM - 9:30 PM",
    "features": [
      "Express Precision Optical Lab",
      "Junior Eyewear & Flexible Frames",
      "High-Index Ultra-Thin Lenses",
      "Contact Lens Solutions Bar"
    ],
    "image": "/assets/stores/sl4_store.jpg"
  },
  {
    "id": "store-sl5",
    "name": "SPECSLOOK SL5",
    "city": "Gurugram",
    "address": "Sector 89, New Gurugram Commercial Hub, Gurugram, Haryana - 122505",
    "phone": "+91 83688 53448",
    "email": "sl5.sec89@specslook.com",
    "timings": "Mon - Sun: 10:30 AM - 9:30 PM",
    "features": [
      "Haute Eyewear & Solar Atelier",
      "Computer Vision Eye Strain Clinic",
      "Bespoke Laser Monogramming",
      "Valet Parking Available"
    ],
    "image": "/assets/stores/sl5_store.jpg"
  },
  {
    "id": "sl-06",
    "name": "Specslook SL6",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "New Delhi",
    "address": "Shop No. G-28, Pocket 2, Dwarka Sector 12, Delhi - 110078",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-07",
    "name": "Specslook SL7",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Mumbai",
    "address": "37, Pali Mala Rd, next to Bagel shop, Bandra West, Mumbai, Maharashtra 400050",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 9:00 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-08",
    "name": "Specslook SL8",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Bengaluru",
    "address": "G45, Orion Mall, Rajajinagar, Bengaluru, Karnataka 560055",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 9:00 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-09",
    "name": "Specslook SL9",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Kolkata",
    "address": "97A, Park Street, Kolkata, West Bengal 700016",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-10",
    "name": "Specslook SL10",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Kochi",
    "address": "A-4th Floor, MG Road, Kochi, Kerala 682016",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-11",
    "name": "Specslook SL11",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Hyderabad",
    "address": "G-34, GVK One Mall, Banjara Hills, Hyderabad, Telangana 500034",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 9:00 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-12",
    "name": "Specslook SL12",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Chennai",
    "address": "No 76-77, Gopathy Narayana Rd, opposite StarBucks, T. Nagar, Chennai, Tamil Nadu 600017",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 9:00 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-13",
    "name": "Specslook SL13",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Pune",
    "address": "760/36, Bhandarkar Rd, Deccan Gymkhana, Pune, Maharashtra 411004",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-14",
    "name": "Specslook SL14",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Pune",
    "address": "S No 37/1/1c, Panchvati, Pashan, Pune, Maharashtra 411008",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-15",
    "name": "Specslook SL15",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Lonavala",
    "address": "4, Nangargaon Industrial Estate, opp. State Bank of India, Nagargaon, Lonavala, Maharashtra 410401",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-16",
    "name": "Specslook SL16",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Chandigarh",
    "address": "SCO 10 B, Back Lane, Sector 7-C, Sector 7, Chandigarh, 160019",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-17",
    "name": "Specslook SL17",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Lucknow",
    "address": "2, Qaiser Bagh Circle, Nazirabad Rd, Aminabad, Lucknow, Uttar Pradesh 226018",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-18",
    "name": "Specslook SL18",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Noida",
    "address": "Shop No 6, Ground Floor, Unitech The Great India Place, Plot No A2, Sector 38, Noida, Uttar Pradesh 201303",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 9:00 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-19",
    "name": "Specslook SL19",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Surat",
    "address": "G-51, Shreeji Arcade, Anand Mahal Road, Adajan, Surat, Gujarat 395009",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-20",
    "name": "Specslook SL20",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Indore",
    "address": "22, Mahatma Gandhi Rd, opposite Gandhi Hall, Siyaganj, Indore, Madhya Pradesh 452007",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-21",
    "name": "Specslook SL21",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Coimbatore",
    "address": "Shop No 7-8, Brookefields Mall, Dr Krishnasamy Mudaliyar Rd, Brookefields, Sukrawar Pettai, R.S. Puram, Coimbatore, Tamil Nadu 641001",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-22",
    "name": "Specslook SL22",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Nagpur",
    "address": "Shop NO.G 44, SIR Bezonji Mehta Road, Near Gandhi Lake, behind Raman Science Centre, Empress City, Nagpur, Maharashtra 440018",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-23",
    "name": "Specslook SL23",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Bhopal",
    "address": "Shop No. 3 Ground floor, Arera Hill Rd, DB City Mall, Zone-I, Maharana Pratap Nagar, Bhopal, Madhya Pradesh 462011",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-24",
    "name": "Specslook SL24",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Ludhiana",
    "address": "Ground & 1st Floor, No 28A, Phase 1, Duggri, Fatehgarh Sahib, Punjab 141002",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-25",
    "name": "Specslook SL25",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Dehradun",
    "address": "41, New Market, opp. Clocktower, Ghanta Ghar, Race Course, Dehradun, Uttarakhand 248001",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-26",
    "name": "Specslook SL26",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Gorakhpur",
    "address": "First Floor, MP Building, Golghar, Gorakhpur, Uttar Pradesh 273001",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-27",
    "name": "Specslook SL27",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Vellore",
    "address": "Gopala krishna Nagar, Survey No 620/3, 9/ A, 4th Cross, Dr, Vellore - Chennai Rd, Katpadi, Vellore, Tamil Nadu 632007",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-28",
    "name": "Specslook SL28",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Amritsar",
    "address": "Shop No 17 A, Ground Floor, Lawrence Road, near DAV College for Women, Joshi Colony, Amritsar, Punjab 143001",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-29",
    "name": "Specslook SL29",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Vadodara",
    "address": "Ground floor, GJ Plaza, RC Dutt Rd, opp. Bank of Baroda, next to chimanlal vrajlal, Vishwas Colony, Vadiwadi, Vadodara, Gujarat 390007",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-30",
    "name": "Specslook SL30",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Visakhapatnam",
    "address": "Ground Floor, No. 74-86, Dwarakanagar Rd, beside Reliance Digital, Seetamma Peta, Dwaraka Nagar, Visakhapatnam, Andhra Pradesh 530016",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-31",
    "name": "Specslook SL31",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Bhubaneswar",
    "address": "Plot No D, 56, Janpath Rd, opposite Rama Devi Women's College, Saheed Nagar, Bhubaneswar, Odisha 751007",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-32",
    "name": "Specslook SL32",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Guwahati",
    "address": "GS Road, Guwahati, Assam 781005",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-33",
    "name": "Specslook SL33",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Thiruvananthapuram",
    "address": "C23, Mahatma Gandhi Rd, Puthenchanthai, Santhi Nagar, Pulimoodu, Thiruvananthapuram, Keralam 695001",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-34",
    "name": "Specslook SL34",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Mysuru",
    "address": "733 Devaraja Urs Road, Mysuru, Karnataka 570001",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-35",
    "name": "Specslook SL35",
    "type": "Boutique",
    "featured": true,
    "country": "India",
    "city": "Patna",
    "address": "2rd, Nutan Plaza, Sri Niwas Path, near Patna, Dak Bunglow, Fraser Road Area, Patna, Bihar 800001",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": [
      "Comprehensive Eye Exam",
      "Custom Prescription Lens Lab",
      "Blue-Light & UV400 Testing",
      "Complimentary Ultrasonic Cleaning"
    ],
    "image": ""
  },
  {
    "id": "sl-36",
    "name": "Specslook SL36",
    "type": "Boutique",
    "featured": true,
    "country": "United Arab Emirates",
    "city": "Dubai",
    "address": "Downtown Dubai, Dubai, UAE",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 10:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-37",
    "name": "Specslook SL37",
    "type": "Boutique",
    "featured": true,
    "country": "United Arab Emirates",
    "city": "Abu Dhabi",
    "address": "Corniche Road, Abu Dhabi, UAE",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 10:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-38",
    "name": "Specslook SL38",
    "type": "Boutique",
    "featured": true,
    "country": "Saudi Arabia",
    "city": "Riyadh",
    "address": "Olaya Street, Riyadh, Saudi Arabia",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 10:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-39",
    "name": "Specslook SL39",
    "type": "Boutique",
    "featured": true,
    "country": "Qatar",
    "city": "Doha",
    "address": "West Bay, Doha, Qatar",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 10:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-40",
    "name": "Specslook SL40",
    "type": "Boutique",
    "featured": true,
    "country": "United Kingdom",
    "city": "London",
    "address": "Oxford Street, London, UK",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 7:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-41",
    "name": "Specslook SL41",
    "type": "Boutique",
    "featured": true,
    "country": "United Kingdom",
    "city": "Manchester",
    "address": "Market Street, Manchester, UK",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 7:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-42",
    "name": "Specslook SL42",
    "type": "Boutique",
    "featured": true,
    "country": "United States",
    "city": "New York",
    "address": "5th Avenue, New York, NY 10022, USA",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 8:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-43",
    "name": "Specslook SL43",
    "type": "Boutique",
    "featured": true,
    "country": "United States",
    "city": "Los Angeles",
    "address": "Melrose Avenue, Los Angeles, CA 90069, USA",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 8:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-44",
    "name": "Specslook SL44",
    "type": "Boutique",
    "featured": true,
    "country": "United States",
    "city": "Chicago",
    "address": "Michigan Avenue, Chicago, IL 60611, USA",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 7:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-45",
    "name": "Specslook SL45",
    "type": "Boutique",
    "featured": true,
    "country": "Canada",
    "city": "Toronto",
    "address": "Queen Street West, Toronto, ON M5V 1Z4, Canada",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 7:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-46",
    "name": "Specslook SL46",
    "type": "Boutique",
    "featured": true,
    "country": "Canada",
    "city": "Vancouver",
    "address": "Robson Street, Vancouver, BC V6E 1A9, Canada",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 7:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-47",
    "name": "Specslook SL47",
    "type": "Boutique",
    "featured": true,
    "country": "Singapore",
    "city": "Singapore",
    "address": "Orchard Road, Singapore 238859",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 9:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-48",
    "name": "Specslook SL48",
    "type": "Boutique",
    "featured": true,
    "country": "Malaysia",
    "city": "Kuala Lumpur",
    "address": "Bukit Bintang, Kuala Lumpur 55100, Malaysia",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 9:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-49",
    "name": "Specslook SL49",
    "type": "Boutique",
    "featured": true,
    "country": "Thailand",
    "city": "Bangkok",
    "address": "Siam Square, Bangkok 10330, Thailand",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 9:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-50",
    "name": "Specslook SL50",
    "type": "Boutique",
    "featured": true,
    "country": "Indonesia",
    "city": "Jakarta",
    "address": "Thamrin, Jakarta 10310, Indonesia",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 9:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-51",
    "name": "Specslook SL51",
    "type": "Boutique",
    "featured": true,
    "country": "Vietnam",
    "city": "Ho Chi Minh City",
    "address": "District 1, Ho Chi Minh City, Vietnam",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 9:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-52",
    "name": "Specslook SL52",
    "type": "Boutique",
    "featured": true,
    "country": "Philippines",
    "city": "Manila",
    "address": "Makati, Metro Manila, Philippines",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 9:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-53",
    "name": "Specslook SL53",
    "type": "Boutique",
    "featured": true,
    "country": "Japan",
    "city": "Tokyo",
    "address": "Ginza, Chuo City, Tokyo 104-0061, Japan",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "11:00 AM – 8:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-54",
    "name": "Specslook SL54",
    "type": "Boutique",
    "featured": true,
    "country": "South Korea",
    "city": "Seoul",
    "address": "Myeongdong, Jung-gu, Seoul 04536, South Korea",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "11:00 AM – 9:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-55",
    "name": "Specslook SL55",
    "type": "Boutique",
    "featured": true,
    "country": "Australia",
    "city": "Sydney",
    "address": "Pitt Street, Sydney NSW 2000, Australia",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 7:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-56",
    "name": "Specslook SL56",
    "type": "Boutique",
    "featured": true,
    "country": "Australia",
    "city": "Melbourne",
    "address": "Collins Street, Melbourne VIC 3000, Australia",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 7:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-57",
    "name": "Specslook SL57",
    "type": "Boutique",
    "featured": true,
    "country": "New Zealand",
    "city": "Auckland",
    "address": "Queen Street, Auckland 1010, New Zealand",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 6:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-58",
    "name": "Specslook SL58",
    "type": "Boutique",
    "featured": true,
    "country": "France",
    "city": "Paris",
    "address": "Champs-Élysées, 75008 Paris, France",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-59",
    "name": "Specslook SL59",
    "type": "Boutique",
    "featured": true,
    "country": "Germany",
    "city": "Berlin",
    "address": "Friedrichstraße, 10117 Berlin, Germany",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 7:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-60",
    "name": "Specslook SL60",
    "type": "Boutique",
    "featured": true,
    "country": "Italy",
    "city": "Milan",
    "address": "Via Torino, 20123 Milano, Italy",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 8:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-61",
    "name": "Specslook SL61",
    "type": "Boutique",
    "featured": true,
    "country": "Spain",
    "city": "Madrid",
    "address": "Calle de Fuencarral, 28004 Madrid, Spain",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:30 AM – 8:30 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-62",
    "name": "Specslook SL62",
    "type": "Boutique",
    "featured": true,
    "country": "Netherlands",
    "city": "Amsterdam",
    "address": "Kalverstraat, 1012 PK Amsterdam, Netherlands",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 7:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-63",
    "name": "Specslook SL63",
    "type": "Boutique",
    "featured": true,
    "country": "Switzerland",
    "city": "Zurich",
    "address": "Bahnhofstrasse, 8001 Zürich, Switzerland",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "09:30 AM – 7:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-64",
    "name": "Specslook SL64",
    "type": "Boutique",
    "featured": true,
    "country": "South Africa",
    "city": "Cape Town",
    "address": "V&A Waterfront, Cape Town 8001, South Africa",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "09:30 AM – 8:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  },
  {
    "id": "sl-65",
    "name": "Specslook SL65",
    "type": "Boutique",
    "featured": true,
    "country": "Brazil",
    "city": "São Paulo",
    "address": "Rua Oscar Freire, Jardins, São Paulo, Brazil",
    "phone": "+91 83688 53448",
    "email": "info@specslook.com",
    "timings": "10:00 AM – 8:00 PM",
    "features": ["Comprehensive Eye Exam", "Custom Prescription Lens Lab", "Blue-Light & UV400 Testing", "Complimentary Ultrasonic Cleaning"],
    "image": ""
  }
];

export const initialBlogs: BlogPost[] = [
  {
    "id": "blog-01",
    "slug": "the-legendary-aviator-style-history",
    "title": "The Legendary Aviator: From 1937 Cockpits to Modern Haute Couture",
    "excerpt": "How military pilot requirements birthed the world’s most iconic eyewear silhouette that has transcended generations.",
    "content": "The story of the Aviator began above the clouds. In the 1930s, as military aviation reached higher altitudes, pilots reported debilitating headaches and optical blindness caused by intense sunlight glare above cloud decks.\n\nIn response, optical engineers developed a revolutionary tear-drop shape designed to mimic the human eye socket's natural field of vision, preventing harsh rays from leaking past the perimeter. Coupled with emerald-green anti-glare crystal glass, the Aviator was officially born.\n\nDecades later, from General MacArthur to Hollywood cinematic royalty, the Aviator remains the quintessential symbol of courage, precision, and effortless elegance. At Specslook, we preserve this authentic legacy with hand-plated Monel frames and precision-calibrated mineral glass.",
    "author": "Aarav Mehta",
    "authorRole": "Head of Optical Heritage",
    "publishedAt": "2026-08-28",
    "readTime": "4 min read",
    "image": "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1200&q=85",
    "imageUrl": "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1200&q=85",
    "category": "Heritage & Design",
    "tags": [
      "Aviator",
      "History",
      "Style Guide",
      "Ray-Ban Legacy"
    ]
  },
  {
    "id": "blog-02",
    "slug": "polarized-vs-non-polarized-eyewear-guide",
    "title": "Polarized vs. Standard Lenses: The Optical Science You Need to Know",
    "excerpt": "Discover why standard dark tints only reduce brightness while polarized lenses eliminate blinding horizontal glare completely.",
    "content": "Many assume that a darker sunglass lens automatically offers superior protection. In reality, standard dark lenses merely dim all incoming light uniformly—including the reflective glare bouncing off roads, water, snow, and windshields.\n\nPolarized lenses incorporate a microscopic chemical filter arranged vertically. Because glare is polarized horizontally when bouncing off flat surfaces, the vertical filter acts like a Venetian blind, blocking 99.9% of blinding reflections without diminishing sharpness or natural color tones.\n\nWhether you're navigating highway asphalt on bright afternoons or relaxing near coastal waters, polarized lenses reduce squinting, eradicate optical fatigue, and heighten contrast clarity.",
    "author": "Dr. Neha Sharma",
    "authorRole": "Lead Optometrist",
    "publishedAt": "2026-09-02",
    "readTime": "5 min read",
    "image": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1200&q=85",
    "imageUrl": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1200&q=85",
    "category": "Eye Health",
    "tags": [
      "Polarized",
      "UV Protection",
      "Driving Optics"
    ]
  },
  {
    "id": "blog-03",
    "slug": "how-to-choose-frames-for-your-face-shape",
    "title": "How to Choose the Perfect Eyewear Frame for Your Face Shape",
    "excerpt": "A comprehensive rulebook for pairing Aviators, Wayfarers, Clubmasters and Round frames to flatter your facial contours.",
    "content": "The golden rule of eyewear styling is contrast and proportion. The silhouette of your frames should counterbalance the natural contours of your face:\n\n1. Round Faces: Opt for angular frames with sharp geometry—such as Wayfarers, Square silhouettes, or Browline Clubmasters—which add definition and lengthen facial proportions.\n\n2. Square Jawlines: Soften strong angles with curved, circular, or teardrop Aviator profiles. Round Metal frames balance high cheekbones effortlessly.\n\n3. Oval Faces: Blessed with natural symmetry, oval faces look stunning in virtually any classic shape, especially Hexagonal flat lenses and classic Aviators.\n\n4. Heart Shapes: Frames that are slightly wider than your forehead, such as subtle Cat-Eye or light wire Aviators, draw harmonious balance downward.",
    "author": "Kavita Roy",
    "authorRole": "Fashion Director",
    "publishedAt": "2026-09-08",
    "readTime": "6 min read",
    "image": "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1200&q=85",
    "imageUrl": "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1200&q=85",
    "category": "Style & Trends",
    "tags": [
      "Face Shape",
      "Wayfarer",
      "Clubmaster",
      "Fitting"
    ]
  }
];

export const initialBanners: Banner[] = [
  {
    "id": "banner-01",
    "title": "THE ICONIC COLLECTION",
    "subtitle": "Legendary teardrop Aviators & handcrafted Wayfarers. Timeless Italian elegance reborn for the modern connoisseur.",
    "badge": "SPECSLOOK HERITAGE",
    "ctaText": "EXPLORE THE ICONS",
    "ctaLink": "/shop?category=Sunglasses",
    "image": "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1600&q=85",
    "alignment": "left",
    "isActive": true,
    "priority": 1
  },
  {
    "id": "banner-02",
    "title": "SPECPOLAR POLARIZED",
    "subtitle": "Eliminate glare. Elevate contrast. Experience hyper-vibrant color calibration engineered with aerospace Japanese Titanium.",
    "badge": "ADVANCED OPTICS",
    "ctaText": "DISCOVER POLARIZED",
    "ctaLink": "/shop?category=Polarized",
    "image": "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1600&q=85",
    "alignment": "center",
    "isActive": true,
    "priority": 2
  },
  {
    "id": "banner-03",
    "title": "BLUE-CUT SCREEN SHIELD",
    "subtitle": "Featherlight Japanese acetate frames with 40% HEV blue light filtration for modern coders, creators and leaders.",
    "badge": "ALL-DAY COMFORT",
    "ctaText": "SHOP EYEGLASSES",
    "ctaLink": "/shop?category=Blue%20Light%20Blockers",
    "image": "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1600&q=85",
    "alignment": "left",
    "isActive": true,
    "priority": 3
  }
];

export const initialCoupons: Coupon[] = [
  {
    "id": "coup-newyear",
    "code": "SPECS27",
    "discountType": "percentage",
    "discountValue": 10,
    "minOrderValue": 1999,
    "isActive": true,
    "expiryDate": "2027-12-31",
    "usageCount": 0
  },
  {
    "id": "coup-03",
    "code": "WELCOME500",
    "discountType": "flat",
    "discountValue": 500,
    "minOrderValue": 2499,
    "isActive": true,
    "expiryDate": "2026-12-31",
    "usageCount": 113
  }
];

export const initialCustomers: Customer[] = [
  {
    "id": "cust-01",
    "name": "Rohan Malhotra",
    "email": "rohan.malhotra@gmail.com",
    "phone": "+91 98112 34567",
    "city": "New Delhi",
    "ordersCount": 2,
    "totalSpent": 20980,
    "lastOrderDate": "2026-09-08",
    "createdAt": "2026-07-15"
  },
  {
    "id": "cust-02",
    "name": "Pooja Singhania",
    "email": "pooja.s@outlook.com",
    "phone": "+91 99201 88344",
    "city": "Mumbai",
    "ordersCount": 1,
    "totalSpent": 9490,
    "lastOrderDate": "2026-09-10",
    "createdAt": "2026-08-01"
  },
  {
    "id": "cust-03",
    "name": "Vikramaditya Rao",
    "email": "vikram.rao@techcorp.in",
    "phone": "+91 97405 66789",
    "city": "Bengaluru",
    "ordersCount": 1,
    "totalSpent": 14990,
    "lastOrderDate": "2026-09-11",
    "createdAt": "2026-08-20"
  },
  {
    "id": "cust-mty2cim5",
    "name": "Aryan Sharma",
    "email": "aryan@example.com",
    "phone": "9811223344",
    "city": "Gurugram",
    "ordersCount": 1,
    "totalSpent": 8990,
    "lastOrderDate": "2026-09-12",
    "createdAt": "2026-09-12"
  },
  {
    "id": "cust-mtzzf07z",
    "name": "Honey Gogia",
    "email": "info@specslook.com",
    "phone": "+918368853448",
    "city": "Gurugram",
    "ordersCount": 1,
    "totalSpent": 4089,
    "lastOrderDate": "2026-09-13",
    "createdAt": "2026-09-13"
  },
  {
    "id": "cust-mu473b22",
    "name": "Rahul Sharma",
    "email": "rahul.sharma@example.com",
    "phone": "9876543210",
    "city": "Gurugram",
    "ordersCount": 1,
    "totalSpent": 6291,
    "lastOrderDate": "2026-09-16",
    "createdAt": "2026-09-16"
  }
];

export const initialReviews: Review[] = [
  {
    "id": "rev-01",
    "productId": "prod-001",
    "customerName": "Siddharth Rao",
    "rating": 5,
    "title": "Unbelievable Ray-Ban feel and optical clarity",
    "comment": "The gold plating is flawless and the G-15 crystal lenses make the harsh sun soothing while maintaining razor-sharp contrast. Feels identical to my heirloom pair from Milan.",
    "verifiedPurchase": true,
    "createdAt": "2026-08-20"
  },
  {
    "id": "rev-02",
    "productId": "prod-001",
    "customerName": "Ananya Deshmukh",
    "rating": 5,
    "title": "Packaging is pure luxury",
    "comment": "Arrived within 48 hours via BlueDart in a heavy magnetic gift box, velvet case, and microfiber cloth. Fits perfectly without sliding.",
    "verifiedPurchase": true,
    "createdAt": "2026-08-25"
  },
  {
    "id": "rev-03",
    "productId": "prod-002",
    "customerName": "Kabir Varma",
    "rating": 5,
    "title": "The Italian acetate has serious heft",
    "comment": "You can immediately tell this is real Mazzucchelli acetate, not cheap injection plastic. The hinges are 7-barrel solid metal. 10/10.",
    "verifiedPurchase": true,
    "createdAt": "2026-09-01"
  }
];

export const initialOrders: Order[] = [
  {
    "id": "ord-mu473b22",
    "orderNumber": "SL-469282",
    "createdAt": "2026-09-16T14:27:36.506Z",
    "customer": {
      "fullName": "Rahul Sharma",
      "email": "rahul.sharma@example.com",
      "phone": "9876543210",
      "addressLine1": "Plot 42, Sector 14",
      "city": "Gurugram",
      "state": "Haryana",
      "pinCode": "122001"
    },
    "items": [
      {
        "productId": "prod-eye-men-01",
        "productName": "Specslook Executive Titanium Browline Eyeglasses",
        "price": 6990,
        "quantity": 1
      }
    ],
    "subtotal": 6990,
    "discount": 699,
    "couponCode": "SPECS10",
    "shippingFee": 0,
    "total": 6291,
    "paymentMethod": "cod",
    "paymentStatus": "Pending",
    "orderStatus": "Pending",
    "estimatedDeliveryDate": "2026-09-20",
    "timeline": [
      {
        "status": "Pending",
        "timestamp": "2026-09-16T14:27:36.506Z",
        "note": "Order placed via Cash on Delivery"
      }
    ]
  },
  {
    "id": "ord-mtzzf07z",
    "orderNumber": "SL-166703",
    "createdAt": "2026-09-13T15:41:40.703Z",
    "customer": {
      "fullName": "Honey Gogia",
      "phone": "+918368853448",
      "email": "info@specslook.com",
      "addressLine1": "Specslook , Shop No. 1 , Dreamz Mall UG Floor",
      "addressLine2": "Sector 4-7 Circle",
      "city": "Gurugram",
      "state": "Haryana",
      "pinCode": "122001",
      "country": "India"
    },
    "items": [
      {
        "productId": "prod-001",
        "productName": "Specslook Aviator Classic Gold",
        "sku": "SL-AV-3025-GLD-58",
        "variantName": "Gold / Crystal Green G-15",
        "selectedLensType": "Classic Mineral Crystal",
        "image": "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80",
        "price": 899,
        "quantity": 1,
        "total": 899
      },
      {
        "productId": "prod-eye-wom-02",
        "productName": "Specslook Champagne Crystal Petite Round Eyeglasses",
        "sku": "SL-EG-RND-WOM02-CHM",
        "variantName": "Champagne Crystal",
        "lensAddon": {
          "id": "none",
          "name": "Standard Frame / Demo Lenses",
          "price": 0,
          "description": "Complimentary high-clarity optical demo lenses pre-fitted into your frame.",
          "features": [
            "Zero power demo lenses"
          ]
        },
        "selectedLensType": "Standard Frame / Demo Lenses",
        "image": "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=1000&q=80",
        "price": 3690,
        "quantity": 1,
        "total": 3690
      }
    ],
    "subtotal": 4589,
    "discount": 500,
    "couponCode": "WELCOME500",
    "shippingFee": 0,
    "total": 4089,
    "paymentMethod": "cod",
    "paymentStatus": "Pending",
    "paymentTransactionId": "COD-MTZZEZX7",
    "orderStatus": "Pending",
    "estimatedDeliveryDate": "2026-09-17",
    "timeline": [
      {
        "status": "Pending",
        "timestamp": "2026-09-13T15:41:40.703Z",
        "note": "Order placed via Cash on Delivery"
      }
    ],
    "prescription": {
      "mode": "optometrist_exam",
      "submittedAt": "2026-09-13T15:45:00.000Z",
      "optometristAppointment": {
        "patientName": "Honey Gogia",
        "patientAge": 28,
        "storeId": "store-sl1",
        "storeName": "SPECSLOOK SL1 - DREAMZ MALL, GURUGRAM",
        "storeAddress": "Shop No. 1, Dreamz Mall UG Floor, Sector 4-7 Circle, Gurugram, Haryana 122001",
        "appointmentDate": "2026-09-15",
        "timeSlot": "04:30 PM - 05:30 PM",
        "contactNumber": "8368853448",
        "status": "Pending Confirmation",
        "specialInstructions": "Wants computerized eye test and high-index blue filter lens consultation."
      }
    }
  },
  {
    "id": "ord-mty2cim5",
    "orderNumber": "SL-780207",
    "createdAt": "2026-09-12T07:28:11.069Z",
    "customer": {
      "fullName": "Aryan Sharma",
      "phone": "9811223344",
      "email": "aryan@example.com",
      "addressLine1": "Tower 4, DLF Phase 5",
      "city": "Gurugram",
      "state": "Haryana",
      "pinCode": "122002",
      "country": "India"
    },
    "items": [
      {
        "productId": "prod-001",
        "productName": "Specslook Aviator Classic Gold",
        "sku": "SL-AV-3025-GLD",
        "price": 8990,
        "quantity": 1,
        "total": 8990
      }
    ],
    "subtotal": 8990,
    "discount": 0,
    "shippingFee": 0,
    "total": 8990,
    "paymentMethod": "cashfree",
    "paymentStatus": "Paid",
    "paymentTransactionId": "CF_TEST_99182",
    "orderStatus": "Confirmed",
    "estimatedDeliveryDate": "2026-09-16",
    "timeline": [
      {
        "status": "Pending",
        "timestamp": "2026-09-12T07:28:11.069Z",
        "note": "Order placed via Cashfree Gateway"
      },
      {
        "status": "Confirmed",
        "timestamp": "2026-09-12T07:28:11.069Z",
        "note": "Payment captured successfully and order verified."
      }
    ],
    "prescription": {
      "mode": "manual",
      "submittedAt": "2026-09-12T07:35:00.000Z",
      "manualPower": {
        "odSph": "-1.50",
        "odCyl": "-0.50",
        "odAxis": "90°",
        "odAdd": "None",
        "osSph": "-1.75",
        "osCyl": "-0.25",
        "osAxis": "85°",
        "osAdd": "None",
        "pd": "64 mm",
        "notes": "Anti-glare single vision for laptop usage"
      }
    }
  },
  {
    "id": "ord-892104",
    "orderNumber": "SL-892104",
    "createdAt": "2026-09-08T07:27:29.981Z",
    "customer": {
      "fullName": "Rohan Malhotra",
      "phone": "+91 98112 34567",
      "email": "rohan.malhotra@gmail.com",
      "addressLine1": "Villa 14, Golf Links Enclave",
      "addressLine2": "Near Lodhi Road",
      "city": "New Delhi",
      "state": "Delhi",
      "pinCode": "110003",
      "country": "India"
    },
    "items": [
      {
        "productId": "prod-001",
        "productName": "Specslook Aviator Classic Gold",
        "sku": "SL-AV-3025-GLD-58",
        "variantName": "Gold / Crystal Green G-15",
        "image": "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=400&q=80",
        "price": 8990,
        "quantity": 1,
        "total": 8990
      },
      {
        "productId": "prod-006",
        "productName": "Specslook Blue-Cut Optics Elite",
        "sku": "SL-EG-7040-CLR",
        "variantName": "Crystal Clear / Anti-Blue",
        "image": "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=400&q=80",
        "price": 5990,
        "quantity": 1,
        "total": 5990
      }
    ],
    "subtotal": 14980,
    "discount": 1498,
    "couponCode": "SPECS10",
    "shippingFee": 0,
    "total": 13482,
    "paymentMethod": "cashfree",
    "paymentStatus": "Paid",
    "paymentTransactionId": "cf_tx_9948210375",
    "orderStatus": "Delivered",
    "courierName": "BlueDart Express",
    "trackingNumber": "BD74829103IN",
    "trackingUrl": "https://www.bluedart.com",
    "estimatedDeliveryDate": "2026-09-10",
    "timeline": [
      {
        "status": "Pending",
        "timestamp": "2026-09-08T07:27:29.981Z",
        "note": "Order created via Cashfree Payment Gateway"
      },
      {
        "status": "Confirmed",
        "timestamp": "2026-09-08T08:27:29.981Z",
        "note": "Payment verified and inventory allocated"
      },
      {
        "status": "Processing",
        "timestamp": "2026-09-09T07:27:29.981Z",
        "note": "Lens calibrated and packed in signature velvet hard case"
      },
      {
        "status": "Shipped",
        "timestamp": "2026-09-10T07:27:29.981Z",
        "note": "Dispatched via BlueDart Express (Air Courier)"
      },
      {
        "status": "Delivered",
        "timestamp": "2026-09-11T07:27:29.981Z",
        "note": "Handed over to customer with signature confirmation"
      }
    ],
    "prescription": {
      "mode": "optometrist_exam",
      "submittedAt": "2026-09-08T07:35:00.000Z",
      "optometristAppointment": {
        "patientName": "Rohan Malhotra",
        "patientAge": 31,
        "storeId": "store-sl3",
        "storeName": "SPECSLOOK SL3 - SECTOR 85, GURUGRAM",
        "storeAddress": "Boulevard Galleria, New Gurugram, Sector 85, Gurugram, Haryana 122004",
        "appointmentDate": "2026-09-09",
        "timeSlot": "02:00 PM - 03:00 PM",
        "contactNumber": "9811234567",
        "status": "Completed - Exam Done in Store",
        "callNotes": "Called client at 11:00 AM. Exam completed at Sector 85 by Dr. Verma. Lens power OD: -2.00, OS: -1.75 configured.",
        "specialInstructions": "Requires progressive lens fitting and frame sizing check."
      }
    }
  },
  {
    "id": "ord-892305",
    "orderNumber": "SL-892305",
    "createdAt": "2026-09-10T07:27:29.981Z",
    "customer": {
      "fullName": "Pooja Singhania",
      "phone": "+91 99201 88344",
      "email": "pooja.s@outlook.com",
      "addressLine1": "B-702, Sea Green Towers, Carter Road",
      "addressLine2": "Bandra West",
      "city": "Mumbai",
      "state": "Maharashtra",
      "pinCode": "400050",
      "country": "India"
    },
    "items": [
      {
        "productId": "prod-002",
        "productName": "Specslook Original Wayfarer Classic",
        "sku": "SL-WF-2140-901",
        "variantName": "Polished Black / G-15 Green",
        "image": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=400&q=80",
        "price": 9490,
        "quantity": 1,
        "total": 9490
      }
    ],
    "subtotal": 9490,
    "discount": 500,
    "couponCode": "WELCOME500",
    "shippingFee": 0,
    "total": 8990,
    "paymentMethod": "cashfree",
    "paymentStatus": "Paid",
    "paymentTransactionId": "cf_tx_8830192384",
    "orderStatus": "Shipped",
    "courierName": "Delhivery Surface",
    "trackingNumber": "DEL773829104",
    "trackingUrl": "https://www.delhivery.com",
    "estimatedDeliveryDate": "2026-09-13",
    "timeline": [
      {
        "status": "Pending",
        "timestamp": "2026-09-10T07:27:29.981Z",
        "note": "Order placed by customer"
      },
      {
        "status": "Confirmed",
        "timestamp": "2026-09-10T07:57:29.981Z",
        "note": "Payment verified via Cashfree"
      },
      {
        "status": "Processing",
        "timestamp": "2026-09-11T07:27:29.981Z",
        "note": "Quality check passed and dispatched to hub"
      },
      {
        "status": "Shipped",
        "timestamp": "2026-09-11T19:27:29.981Z",
        "note": "In transit to Mumbai Distribution Hub"
      }
    ],
    "prescription": {
      "mode": "upload",
      "submittedAt": "2026-09-14T09:55:31.300Z",
      "fileName": "Pooja_Singhania_Prescription_Slip.jpg",
      "fileUrl": "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=800&q=80",
      "fileNotes": "Prescription card issued by Dr. Mehta Eye Clinic Bandra Mumbai on 10-Sep-2026."
    }
  },
  {
    "id": "ord-892711",
    "orderNumber": "SL-892711",
    "createdAt": "2026-09-11T13:27:29.981Z",
    "customer": {
      "fullName": "Vikramaditya Rao",
      "phone": "+91 97405 66789",
      "email": "vikram.rao@techcorp.in",
      "addressLine1": "Penthouse 4B, Palm Meadows",
      "addressLine2": "Airport Whitefield Road",
      "city": "Bengaluru",
      "state": "Karnataka",
      "pinCode": "560066",
      "country": "India"
    },
    "items": [
      {
        "productId": "prod-007",
        "productName": "Specslook Titanium SpecPolar Polarized",
        "sku": "SL-TI-8090-PWT",
        "variantName": "Titanium Pewter / Silver SpecPolar",
        "image": "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=400&q=80",
        "price": 14990,
        "quantity": 1,
        "total": 14990
      }
    ],
    "subtotal": 14990,
    "discount": 2500,
    "couponCode": "LOOK20",
    "shippingFee": 0,
    "total": 12490,
    "paymentMethod": "cashfree",
    "paymentStatus": "Paid",
    "paymentTransactionId": "cf_tx_7720918342",
    "orderStatus": "Processing",
    "courierName": "BlueDart Air",
    "trackingNumber": "BD99281033",
    "estimatedDeliveryDate": "2026-09-14",
    "timeline": [
      {
        "status": "Pending",
        "timestamp": "2026-09-11T13:27:29.981Z",
        "note": "Order created"
      },
      {
        "status": "Confirmed",
        "timestamp": "2026-09-11T14:27:29.981Z",
        "note": "Payment verified"
      },
      {
        "status": "Processing",
        "timestamp": "2026-09-12T01:27:29.981Z",
        "note": "Under precision optical calibration in lab"
      }
    ],
    "prescription": {
      "mode": "optometrist_exam",
      "submittedAt": "2026-09-15T15:50:31.300Z",
      "optometristAppointment": {
        "patientName": "Vikramaditya Rao",
        "patientAge": 34,
        "storeId": "store-sl1",
        "storeName": "SPECSLOOK SL1 - DREAMZ MALL, GURUGRAM",
        "storeAddress": "Shop No. 1, Dreamz Mall UG Floor, Sector 4-7 Circle, Gurugram, Haryana 122001",
        "appointmentDate": "2026-09-16",
        "timeSlot": "04:30 PM - 05:30 PM",
        "contactNumber": "+91 97405 66789",
        "status": "Confirmed - Client Called",
        "calledAt": "2026-09-15T21:40:31.301Z",
        "callNotes": "Spoke with Mr. Rao. Confirmed 4:30 PM slot. Senior optometrist assigned for computerized keratometry and progressive lens fitting.",
        "specialInstructions": "Requires titanium frame temple adjustment for wide fit."
      }
    }
  },
  {
    "id": "ord-893012",
    "orderNumber": "SL-893012",
    "createdAt": "2026-09-12T03:27:29.981Z",
    "customer": {
      "fullName": "Amitabh Sen",
      "phone": "+91 98300 12345",
      "email": "amitabh.sen@kolkata.org",
      "addressLine1": "Flat 3A, Alipore Park Road",
      "city": "Kolkata",
      "state": "West Bengal",
      "pinCode": "700027",
      "country": "India"
    },
    "items": [
      {
        "productId": "prod-003",
        "productName": "Specslook Clubmaster Classic Browline",
        "sku": "SL-CM-3016-W0365",
        "variantName": "Ebony Gold / Crystal Green",
        "image": "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=400&q=80",
        "price": 9990,
        "quantity": 1,
        "total": 9990
      }
    ],
    "subtotal": 9990,
    "discount": 999,
    "couponCode": "SPECS10",
    "shippingFee": 0,
    "total": 8991,
    "paymentMethod": "cod",
    "paymentStatus": "Pending",
    "orderStatus": "Confirmed",
    "estimatedDeliveryDate": "2026-09-16",
    "timeline": [
      {
        "status": "Pending",
        "timestamp": "2026-09-12T03:27:29.981Z",
        "note": "Order placed with Cash on Delivery"
      },
      {
        "status": "Confirmed",
        "timestamp": "2026-09-12T04:27:29.981Z",
        "note": "Customer contact verified via SMS"
      }
    ],
    "prescription": {
      "mode": "manual",
      "submittedAt": "2026-09-16T05:45:31.301Z",
      "manualPower": {
        "odSph": "+1.75",
        "odCyl": "0.00",
        "odAxis": "0°",
        "odAdd": "+1.50",
        "osSph": "+2.00",
        "osCyl": "0.00",
        "osAxis": "0°",
        "osAdd": "+1.50",
        "pd": "64 mm",
        "notes": "Reading and close-work bifocals with anti-fatigue tint."
      }
    }
  }
];
