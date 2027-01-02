// The product tag (spec 018, REQ-CAT-12): material first, then the product, the maker
// and the price. Used by the home page and the catalog.
import Link from "next/link";
import type { Product } from "@/types/api";
import { formatPrice, materialOf } from "../../lib/material";
import { t } from "../../i18n";

/** Top of a tag: the product photo, or the material swatch when there is none. */
export function TagTop({ product }: { product: Pick<Product, "name" | "description" | "photoUrl"> }) {
  const material = materialOf(product);
  if (product.photoUrl) {
    return (
      <div className="tag-top swatch">
        <img src={product.photoUrl} alt={t(product.name)} loading="lazy" decoding="async" />
      </div>
    );
  }
  return <div className={`tag-top swatch-${material?.swatch ?? "blank"}`} />;
}

export function MaterialLine({
  product,
  className = "text-[1.55rem]",
}: {
  product: Pick<Product, "name" | "description">;
  className?: string;
}) {
  const material = materialOf(product);
  return (
    <div>
      <p className="text-[0.95rem] text-[var(--color-text-secondary)]">{t(material?.lead ?? "Material")}</p>
      <p className={`font-extrabold leading-[1.1] tracking-[-0.02em] ${className}`}>{t(material?.label ?? "Not listed")}</p>
    </div>
  );
}

export default function ProductTag({ product, showCertificates }: { product: Product; showCertificates?: boolean }) {
  const certificates = product.certificates ?? [];
  return (
    <Link href={`/products/${product.id}`} className="tag">
      <TagTop product={product} />
      <div className="tag-body">
        <div className="min-h-[5rem]">
          <MaterialLine product={product} />
        </div>
        {showCertificates && certificates.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 py-1" aria-label={t("Certificates")}>
            {certificates.map(({ certificate }) => (
              <li key={certificate.id} className="chip">
                {t(certificate.name)}
              </li>
            ))}
          </ul>
        )}
        <div className="stitch mt-auto flex items-start justify-between gap-3 pt-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold leading-snug tracking-normal">{t(product.name)}</h3>
            <p className="text-[0.95rem] text-[var(--color-text-secondary)]">{t(product.brand?.name)}</p>
            {product.brand?.isStore && (
              <p className="text-[0.95rem] font-bold text-[var(--color-link)]">{product.stock > 0 ? t("For sale here") : t("Sold out")}</p>
            )}
          </div>
          <strong className="whitespace-nowrap font-extrabold">{formatPrice(product.price)}</strong>
        </div>
      </div>
    </Link>
  );
}

export function TagSkeleton() {
  return (
    <div className="tag animate-pulse" aria-hidden="true">
      <div className="tag-top swatch-blank opacity-50" />
      <div className="tag-body">
        <div className="h-4 w-1/4 rounded bg-[var(--color-bg-surface-hover)]" />
        <div className="h-7 w-4/5 rounded bg-[var(--color-bg-surface-hover)]" />
        <div className="stitch mt-10 pt-4">
          <div className="h-4 w-3/5 rounded bg-[var(--color-bg-surface-hover)]" />
        </div>
      </div>
    </div>
  );
}
