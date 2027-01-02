// Products tab of the admin panel: data, stock, certificates and photos.
import { useState } from "react";
import { useListBrands } from "@/lib/hooks/useBrands";
import { useListCategories } from "@/lib/hooks/useCategories";
import { useListCertificates } from "@/lib/hooks/useCertificates";
import { useCreateProduct, useDeleteProduct, useListProducts, useUpdateProduct } from "@/lib/hooks/useProducts";
import type { Product } from "@/types/api";
import { formatPrice } from "../../../lib/material";
import PhotosDialog from "./PhotosDialog";
import { ActionButton, CrudDialog, DataTable, ErrorMessage, Field, RowActions, SectionHeader, Td } from "./ui";
import { useCrud } from "./useCrud";
import { t } from "../../../i18n";

/** Largest page the API gives (REQ-CAT-05). */
const MAX_ROWS = 100;

const EMPTY = { name: "", description: "", price: "", stock: "0", categoryId: "", brandId: "", certificateIds: [] as number[] };

const toForm = (p: Product): typeof EMPTY => ({
  name: p.name,
  description: p.description || "",
  price: String(p.price),
  stock: String(p.stock),
  categoryId: String(p.categoryId),
  brandId: String(p.brandId),
  certificateIds: (p.certificates ?? []).map((link) => link.certificate.id),
});

const toCreate = (form: typeof EMPTY) => ({
  name: form.name,
  description: form.description || undefined,
  price: Number(form.price),
  stock: Number(form.stock),
  categoryId: Number(form.categoryId),
  brandId: Number(form.brandId),
});

function CertificatePicker({ selected, onChange }: { selected: number[]; onChange: (ids: number[]) => void }) {
  const certificates = useListCertificates().data?.certificates ?? [];
  const toggle = (id: number) => onChange(selected.includes(id) ? selected.filter((c) => c !== id) : [...selected, id]);
  return (
    <fieldset>
      <legend className="mb-1.5 font-bold">{t("Certificates")}</legend>
      {certificates.length === 0 && <p className="text-[var(--color-text-secondary)]">{t("No certificates registered yet.")}</p>}
      <div className="max-h-44 overflow-y-auto">
        {certificates.map((c) => (
          <label key={c.id} className="flex min-h-[44px] cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={selected.includes(c.id)}
              onChange={() => toggle(c.id)}
              className="h-5 w-5 accent-[var(--color-primary)]"
            />
            {t(c.name)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function ProductsSection() {
  const { data, loading, error } = useListProducts(1, MAX_ROWS);
  const categories = useListCategories().data?.categories ?? [];
  const brands = useListBrands().data?.brands ?? [];
  const [withPhotos, setWithPhotos] = useState<Product | null>(null);
  const crud = useCrud({
    path: "/api/products",
    noun: "product",
    empty: EMPTY,
    toForm,
    toCreate,
    toUpdate: (form) => ({ ...toCreate(form), certificateIds: form.certificateIds }),
    create: useCreateProduct(),
    update: useUpdateProduct(),
    remove: useDeleteProduct(),
  });

  return (
    <section>
      {crud.deleteError && <ErrorMessage message={crud.deleteError} />}
      <SectionHeader title={t("Product List")} onAdd={crud.openNew} addLabel={t("New Product")} />
      <DataTable
        head={["Name", "Price", "Category", "Brand", "Actions"]}
        rows={data?.products ?? []}
        loading={loading}
        error={error}
        empty={t("No products registered")}
      >
        {(p) => (
          <>
            <Td>{t(p.name)}</Td>
            <Td>{formatPrice(p.price)}</Td>
            <Td>{t(p.category?.name) || t("Category not set")}</Td>
            <Td>{t(p.brand?.name) || t("Brand not set")}</Td>
            <RowActions crud={crud} item={p}>
              <ActionButton variant="edit" onClick={() => setWithPhotos(p)}>
                {t("Photos")}
              </ActionButton>
            </RowActions>
          </>
        )}
      </DataTable>
      <CrudDialog crud={crud} noun="Product">
        <Field crud={crud} name="name" label={t("Name")} placeholder={t("Product name")} required />
        <Field crud={crud} name="description" label={t("Description")} placeholder={t("Description")} multiline />
        <Field crud={crud} name="price" label={t("Price")} type="number" step="0.01" placeholder="0.00" required />
        <Field crud={crud} name="stock" label={t("Stock (only the store brand sells)")} type="number" placeholder="0" required />
        <Field crud={crud} name="categoryId" label={t("Category")} options={categories} required />
        <Field crud={crud} name="brandId" label={t("Brand")} options={brands} required />
        {crud.editing && (
          <CertificatePicker selected={crud.form.certificateIds} onChange={(certificateIds) => crud.change({ certificateIds })} />
        )}
      </CrudDialog>
      {withPhotos && <PhotosDialog product={withPhotos} onClose={() => setWithPhotos(null)} />}
    </section>
  );
}
