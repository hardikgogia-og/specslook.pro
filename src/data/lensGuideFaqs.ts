export interface LensGuideFaq {
  q: string;
  a: string;
}

export const LENS_GUIDE_FAQS: LensGuideFaq[] = [
  {
    q: 'SL BluPro UV vs. SL BluUltra UV: Which lens package is better for daily computer use?',
    a: 'Both packages feature medical-grade blue-light filtration, but SL BluUltra UV (+₹899) offers three key upgrades: (1) higher refractive index (1.61/1.67) resulting in 25–35% thinner and lighter lenses; (2) super-hydrophobic and oleophobic fluoropolymer nano-coatings that cause water, oil, and fingerprints to slide off effortlessly, requiring 70% less frequent cleaning; and (3) an active anti-static layer that repels airborne dust particles. If you wear your glasses for 8+ hours daily or have an eye power above ±2.00, SL BluUltra UV is Specslook’s highest-rated investment.'
  },
  {
    q: 'What is the difference between dual-coat anti-glare lenses and blue-cut lenses?',
    a: 'Standard anti-glare lenses (SL Anti Glare) use multi-layer metal oxide coatings to eliminate ambient light reflections and night-driving headlight halos, maximizing visible light transmission to 99%. However, standard AR does not specifically block high-energy blue-violet light (400–455nm). Blue-cut lenses (SL BluPro UV and SL BluUltra UV) incorporate specialized blue-filtering monomers or reflective dielectric stacks that selectively absorb or bounce back harmful artificial blue rays emitted by LED screens, relieving retinal stress and digital eye strain.'
  },
  {
    q: 'Are high-index lenses worth the extra cost for low prescriptions?',
    a: 'For prescriptions between Plano (0.00) and ±1.75 SPH, a standard 1.56 index lens is already thin and aesthetically pleasing in full-rim frames. However, high-index lenses (1.60 and 1.67) become essential when: (a) your prescription exceeds ±2.25 SPH or ±1.50 CYL to prevent thick, visible outer edges; (b) you choose rimless or semi-rimless wire frames requiring higher tensile strength to prevent chipping; or (c) you desire the lightest possible weight on your nose bridge for all-day comfort.'
  },
  {
    q: 'Do blue-light blocking lenses distort colors for designers and editors?',
    a: 'Older, low-grade blue-blocking lenses had an intense yellow or amber base tint that visibly skewed color perception. Specslook SL BluPro UV and SL BluUltra UV utilize modern clear-base monomer filtration. They target the narrow 400–455nm high-energy hazard band while permitting healthy blue-turquoise light (465–495nm) to pass through. This preserves accurate RGB color reproduction, making them fully suitable for digital artists, photographers, UI/UX designers, and video editors.'
  },
  {
    q: 'How fast do SL PhotoUV Gen 8 photochromic lenses turn dark in sunlight and clear indoors?',
    a: 'Specslook SL PhotoUV incorporates next-generation Gen 8 naphthopyran dye molecules. When exposed to outdoor ultraviolet (UV) radiation, the lenses begin darkening within 10 to 15 seconds, reaching full deep sunglass density (approx. 75–80% tint) in about 30 to 45 seconds. When returning indoors, they fade back to 70% clarity within 90 seconds and achieve 100% crystal-clear transparency in 2 to 3 minutes.'
  },
  {
    q: 'What makes a lens super-hydrophobic and oleophobic?',
    a: 'A super-hydrophobic lens has an ultra-slick fluorocarbon topcoat that raises the water contact angle above 115 degrees. When raindrops or mist hit the lens surface, they bead into spheres and roll off immediately rather than spreading into blurring water spots. The oleophobic property repels skin sebum, facial oils, and fingerprints, preventing stubborn smudges and making the lens easy to wipe clean with a single stroke of a microfiber cloth.'
  },
  {
    q: 'Which Specslook lens is best for night driving and oncoming LED headlights?',
    a: 'SL Anti Glare (+₹299) or SL BluUltra UV (+₹899) are optimal for nighttime driving. Modern automotive LED and xenon high beams emit sharp 450nm spikes that cause dangerous pupil constriction and starburst halos on untreated glasses. Our multi-layer vacuum anti-reflective coatings neutralize these surface reflections on both the front and back of the lens, maximizing contrast and helping you spot lane markings, pedestrians, and road hazards clearly.'
  },
  {
    q: 'Can I add these lens packages to zero-power computer glasses?',
    a: 'Yes, absolutely. Every Specslook lens package can be crafted with Plano (0.00 / zero prescription power). In fact, over 40% of Specslook computer glasses customers order zero-power SL BluPro UV or SL BluUltra UV lenses specifically for digital screen protection, blue-light filtering, and preventative eyecare during remote work and study.'
  },
  {
    q: 'How do I know my exact spherical and cylindrical power before ordering?',
    a: 'You can check your existing eye doctor prescription card or clinic slip for three key values: SPH (Spherical power for near/distance), CYL (Cylindrical power for astigmatism), and AXIS (orientation angle from 1 to 180). You can enter these values directly during checkout, upload a clear photo of your prescription, or verify them after checkout via WhatsApp concierge.'
  },
  {
    q: 'Does Specslook offer an at-home eye test if my prescription is outdated?',
    a: 'Yes. Specslook operates India’s leading certified doorstep optometry service. Our certified optometrist visits your home or office with computerized autorefractors, 14-point clinical refraction trial sets, digital pupillometers, and 100+ designer frames to try on. The service is available across Delhi, Gurugram, Noida, Ghaziabad, and Faridabad for just ₹49 (special 90% discount offer).'
  }
];

export const LENS_GUIDE_META = {
  title: 'Specslook Lens Guide (2026): Compare SL Anti Glare, BluPro UV, BluUltra UV & PhotoUV',
  description:
    "Complete guide to prescription eyewear lenses in India. Compare Specslook's SL Anti Glare, SL BluPro UV, SL BluUltra UV, and Gen 8 PhotoUV lenses by refractive index, blue-light filtration, hydrophobic coatings, and price.",
  canonicalUrl: 'https://www.specslook.com/lens-guide/'
};

export function buildLensGuideSchemas() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: LENS_GUIDE_META.title,
      description: LENS_GUIDE_META.description,
      url: LENS_GUIDE_META.canonicalUrl,
      datePublished: '2026-01-15',
      dateModified: '2026-12-22',
      author: {
        '@type': 'Organization',
        name: 'Specslook Optical Experts',
        url: 'https://www.specslook.com'
      },
      publisher: {
        '@type': 'Organization',
        name: 'Specslook',
        url: 'https://www.specslook.com',
        logo: {
          '@type': 'ImageObject',
          url: 'https://www.specslook.com/shop-logopng.png'
        }
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': LENS_GUIDE_META.canonicalUrl
      }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: LENS_GUIDE_FAQS.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a
        }
      }))
    }
  ];
}
