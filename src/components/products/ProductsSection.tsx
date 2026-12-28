import { useEffect, useRef, useState } from 'react';
import { BUSINESS_CONFIG } from '../../config/business';

export type ProductPackKey = 'pack1L' | 'pack500ml' | 'pack200ml';

interface ProductSpec {
  key: ProductPackKey;
  sizeLabel: string;
  bottlesPerPack: string;
  heightPctClass: string;
  img160: string;
  img300: string;
  width: number;
  height: number;
  alt: string;
}

const PRODUCTS: ReadonlyArray<ProductSpec> = [
  {
    key: 'pack1L',
    sizeLabel: '1 L',
    bottlesPerPack: BUSINESS_CONFIG.bottlesPerPack.pack1L || '12',
    heightPctClass: 'is-size-1l',
    img160: '/images/products/zenvia-1l-160.webp',
    img300: '/images/products/zenvia-1l-300.webp',
    width: 160,
    height: 515,
    alt: 'ZENVIA 1 Litre packaged drinking water bottle',
  },
  {
    key: 'pack500ml',
    sizeLabel: '500 ml',
    bottlesPerPack: BUSINESS_CONFIG.bottlesPerPack.pack500ml || '24',
    heightPctClass: 'is-size-500ml',
    img160: '/images/products/zenvia-500ml-160.webp',
    img300: '/images/products/zenvia-500ml-300.webp',
    width: 160,
    height: 488,
    alt: 'ZENVIA 500 ml packaged drinking water bottle',
  },
  {
    key: 'pack200ml',
    sizeLabel: '200 ml',
    bottlesPerPack: BUSINESS_CONFIG.bottlesPerPack.pack200ml || '36',
    heightPctClass: 'is-size-200ml',
    img160: '/images/products/zenvia-200ml-160.webp',
    img300: '/images/products/zenvia-200ml-300.webp',
    width: 160,
    height: 457,
    alt: 'ZENVIA 200 ml packaged drinking water bottle',
  },
];

interface ProductsSectionProps {
  onSelectPack: (packKey: ProductPackKey) => void;
}

export function ProductsSection({ onSelectPack }: ProductsSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    );
  });

  useEffect(() => {
    if (isVisible) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible]);

  return (
    <section
      ref={sectionRef}
      id="products"
      aria-labelledby="products-heading"
      className="products-section"
    >
      <div className="section-header-group">
        <h2 id="products-heading" className="section-heading">
          Our Products
        </h2>
        <p className="section-sub">
          Packaged drinking water available in 1 L, 500 ml, and 200 ml packs.
        </p>
      </div>

      {/* Lineup Banner on #041524 with faded edges so no box is visible */}
      <div className={`products-lineup-wrap reveal-up ${isVisible ? 'is-visible' : ''}`}>
        <img
          src="/images/products/zenvia-lineup-480.webp"
          srcSet="/images/products/zenvia-lineup-480.webp 480w, /images/products/zenvia-lineup-960.webp 960w"
          sizes="(max-width: 448px) 100vw, 448px"
          width={960}
          height={540}
          loading="lazy"
          decoding="async"
          alt="ZENVIA packaged drinking water bottle lineup featuring 500 ml, 1 Litre, and 200 ml sizes"
          className="products-lineup-img"
        />
      </div>

      {/* 3 Product Cards Side-by-Side (1 L, 500 ml, 200 ml) */}
      <div className="products-grid" role="list" aria-label="Available bottle sizes">
        {PRODUCTS.map((product, index) => (
          <article
            key={product.key}
            role="listitem"
            style={{ transitionDelay: `${index * 60}ms` }}
            className={`card-elevated product-card reveal-up ${isVisible ? 'is-visible' : ''}`}
          >
            <div className="product-bottle-stage">
              <img
                src={product.img160}
                srcSet={`${product.img160} 160w, ${product.img300} 300w`}
                sizes="(max-width: 389px) 52px, 64px"
                width={product.width}
                height={product.height}
                loading="lazy"
                decoding="async"
                alt={product.alt}
                className={`product-bottle-img ${product.heightPctClass}`}
              />
            </div>

            <div className="product-card-meta">
              <h3 className="product-card-size">{product.sizeLabel}</h3>
              <p className="product-card-pack">
                {product.bottlesPerPack} bottles/pack
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSelectPack(product.key)}
              aria-label={`Order ${product.sizeLabel} pack (${product.bottlesPerPack} bottles per pack)`}
              className="btn-primary product-order-btn"
            >
              Order
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
