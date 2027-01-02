// Product page (specs 017 and 018). Route: "/products/[id]". The label at full size: material,
// maker, certificates, price and the photo gallery. It shows only what the catalog
// has registered (REQ-CONT-05). Only the store brand can be bought (REQ-SHOP-01).
import { useEffect, useState } from "react";
import Link from "next/link";
import { useGetProduct } from "@/lib/hooks/useProducts";
import { useListPhotos } from "@/lib/hooks/usePhotos";
import type { Certificate, Product } from "@/types/api";
import { formatPrice, materialOf } from "../lib/material";
import { recordVisit } from "./parts/history";
import Icon from "./parts/Icon";
import { MaterialLine } from "./parts/ProductTag";
import BuyBox from "./parts/store/BuyBox";
import { locale, t } from "../i18n";

function Skeleton() {
  return (
    <main className="min-h-screen" aria-busy="true">
      <div className="container-eco grid animate-pulse gap-12 py-16 lg:grid-cols-[1.1fr_1fr]">
        <div className="swatch-blank aspect-square rounded-[22px] opacity-50" />
        <div className="flex flex-col gap-5 pt-4">
          <div className="h-16 w-4/5 rounded bg-[var(--color-bg-surface-hover)]" />
          <div className="h-8 w-2/5 rounded bg-[var(--color-bg-surface-hover)]" />
          <div className="h-32 rounded bg-[var(--color-bg-surface-hover)]" />
        </div>
      </div>
    </main>
  );
}

function CertificateRow({ certificate }: { certificate: Certificate }) {
  return (
    <li className="flex gap-4 py-4">
      <Icon name="seal" size={30} className="mt-0.5 text-[var(--color-link)]" />
      <div>
        <h3 className="text-xl">{t(certificate.name)}</h3>
        <p className="text-[var(--color-text-secondary)]">{t("Issued by")} {certificate.issuingBody}</p>
        {certificate.description && <p className="mt-1 max-w-[38em]">{t(certificate.description)}</p>}
      </div>
    </li>
  );
}

function Gallery({ product }: { product: Product }) {
  const { data } = useListPhotos(product.id);
  const [selected, setSelected] = useState<string | null>(null);
  const photos = data?.photos ?? [];
  const main = selected ?? product.photoUrl ?? photos[0]?.url ?? null;
  const material = materialOf(product);

  return (
    <div className="lg:sticky lg:top-[calc(var(--spacing-header)+24px)]">
      <div
        className={`relative aspect-square overflow-hidden rounded-[22px] ${main ? "border-2 border-[var(--color-border)] bg-white" : `swatch-${material?.swatch ?? "blank"}`}`}
      >
        {main ? (
          <img src={main} alt={t(product.name)} className="h-full w-full object-contain p-4" />
        ) : (
          <p className="absolute bottom-4 left-4 rounded-[14px] bg-white px-3 py-1.5 text-base font-semibold text-[#0f3d26]">
            {t("Material pattern. No photo yet.")}
          </p>
        )}
      </div>
      {photos.length > 1 && (
        <ul className="mt-4 flex gap-3 overflow-x-auto p-1" aria-label={t("Photos")}>
          {photos.map((photo, i) => (
            <li key={photo.name}>
              <button
                type="button"
                onClick={() => setSelected(photo.url)}
                aria-label={t("View photo {n}", { n: i + 1 })}
                aria-pressed={main === photo.url}
                className={`h-20 w-20 overflow-hidden rounded-[14px] border-[3px] ${
                  main === photo.url ? "border-[var(--color-primary)]" : "border-[var(--color-border)]"
                }`}
              >
                <img src={photo.url} alt="" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ProductPage({ id }: { id: string }) {
  const { data, loading, error } = useGetProduct(Number(id));
  const product = data?.product;

  // REQ-PERF-05: the profile reads this history.
  useEffect(() => {
    if (!product) return;
    document.title = `${t(product.name)} | EcoShop`;
    recordVisit({
      productId: product.id,
      name: product.name,
      description: product.description,
      photoUrl: product.photoUrl,
      price: Number(product.price),
      visitedAt: new Date().toISOString(),
    });
  }, [product]);

  if (loading) return <Skeleton />;

  if (error || !product) {
    return (
      <main className="container-eco min-h-[70vh] py-20">
        <h1 className="section-title">{t("Product not found")}</h1>
        <p className="mb-8 mt-3 text-xl text-[var(--color-text-secondary)]">{error ?? t("It may have been removed.")}</p>
        <Link href="/products" className="btn-primary">
          {t("Back to products")}
        </Link>
      </main>
    );
  }

  const certificates = product.certificates ?? [];
  const facts: [string, string | undefined][] = [
    ["Category", product.category?.name],
    ["About the category", product.category?.description],
    ["Brand", product.brand?.name],
    ["About the brand", product.brand?.description],
    [
      "In the catalog since",
      new Date(product.createdAt).toLocaleDateString(locale(), { year: "numeric", month: "long", day: "numeric" }),
    ],
  ];

  return (
    <main className="container-eco min-h-screen pb-20 pt-5">
      <Link href="/products" className="inline-flex min-h-[44px] items-center gap-1 font-semibold hover:underline">
        <Icon name="left" size={18} /> {t("Back to products")}
      </Link>

      <div className="mt-3 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[1.1fr_1fr]">
        <Gallery product={product} />

        <div>
          <MaterialLine product={product} className="text-[clamp(2.6rem,5.4vw,4.4rem)] !leading-[0.96] !tracking-[-0.045em]" />

          <div className="stitch mt-7 flex flex-wrap items-start justify-between gap-x-8 gap-y-3 pt-6">
            <div>
              <h1 className="text-3xl">{t(product.name)}</h1>
              <p className="mt-1 text-lg text-[var(--color-text-secondary)]">{t("by")} {t(product.brand?.name)}</p>
            </div>
            <strong className="whitespace-nowrap text-3xl font-black tracking-[-0.02em]">{formatPrice(product.price)}</strong>
          </div>
          {product.description && <p className="mt-5 text-xl">{t(product.description)}</p>}
          <BuyBox product={{ id: product.id, name: product.name, stock: product.stock, forSale: product.brand?.isStore ?? false }} />

          <section className="mt-10">
            <h2 className="text-2xl">{t("Certificates")}</h2>
            {certificates.length > 0 ? (
              <ul className="mt-2 divide-y-2 divide-dashed divide-[var(--color-border-hover)]">
                {certificates.map(({ certificate }) => (
                  <CertificateRow key={certificate.id} certificate={certificate} />
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[var(--color-text-secondary)]">{t("None registered for this product.")}</p>
            )}
          </section>

          <section className="mt-8">
            <h2 className="mb-2 text-2xl">{t("The rest of the label")}</h2>
            <dl>
              {facts
                .filter((f): f is [string, string] => Boolean(f[1]))
                .map(([key, value]) => (
                  <div key={key} className="stitch grid gap-x-6 border-[var(--color-border-hover)] py-3 sm:grid-cols-[11rem_1fr]">
                    <dt className="font-bold">{t(key)}</dt>
                    <dd className="text-[var(--color-text-secondary)]">{t(value)}</dd>
                  </div>
                ))}
            </dl>
          </section>
        </div>
      </div>
    </main>
  );
}
