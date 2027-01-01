// Ported from app/(admin)/dashboard/page.tsx (spec 017): React island rendered by Astro.
// app/(admin)/dashboard/page.tsx

/**
 * ADMIN PANEL
 *
 * Route: "/dashboard" (protected - ADMIN only)
 *
 * Complete panel for managing the EcoShop platform.
 * Requires authentication and the ADMIN user type.
 *
 * Features per tab:
 * - Products: full CRUD (create, edit, delete, manage photos)
 * - Categories: category CRUD
 * - Brands: brand CRUD (associated with users)
 * - Certificates: sustainability certificate CRUD
 *
 * Security:
 * - Only users of type "ADMIN" have access
 * - The requireAdmin middleware protects the route
 * - All API operations validate permissions again
 *
 * @see app/_middleware/auth.ts - requireAdmin
 * @see lib/hooks/* - Hooks for CRUD operations
 */


import { useState, useRef, useEffect } from "react";
import {
  useListPhotos,
  useUploadPhoto,
  useDeletePhoto,
} from "@/lib/hooks/usePhotos";


import {
  useListProducts,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
} from "@/lib/hooks/useProducts";
import {
  useListCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from "@/lib/hooks/useCategories";
import {
  useListBrands,
  useCreateBrand,
  useUpdateBrand,
  useDeleteBrand,
  useApproveBrand,
} from "@/lib/hooks/useBrands";
import {
  useListCertificates,
  useCreateCertificate,
  useUpdateCertificate,
  useDeleteCertificate,
} from "@/lib/hooks/useCertificates";

import type { Product, Category, Brand, Certificate } from "@/types/api";
import Icon, { type IconName } from "./parts/Icon";
import { ErrorNotice } from "./parts/Notice";
import AdminOrders from "./parts/store/AdminOrders";

type Tab = "orders" | "products" | "categories" | "brands" | "certificates";

const TAB_CONFIG: Record<Tab, { label: string; icon: IconName; desc: string }> = {
  orders: { label: "Orders", icon: "bag", desc: "Follow the simulated orders" },
  products: {
    label: "Products",
    icon: "box",
    desc: "Manage the product catalog",
  },
  categories: {
    label: "Categories",
    icon: "tag",
    desc: "Organize products into categories",
  },
  brands: { label: "Brands", icon: "store", desc: "Manage partner brands" },
  certificates: {
    label: "Certificates",
    icon: "seal",
    desc: "Manage sustainability certifications",
  },
};

// ============================================================================
// PANEL MAIN PAGE
// ============================================================================

function DashboardPage() {
  const [tab, setTab] = useState<Tab>("products");

  const tabs = Object.entries(TAB_CONFIG) as [Tab, (typeof TAB_CONFIG)[Tab]][];

  return (
    <main className="min-h-screen">
      <div className="band">
        <div className="container-eco pt-7">
          <h1 className="text-4xl font-black tracking-[-0.035em] md:text-5xl">{TAB_CONFIG[tab].label}</h1>
          <p className="mt-1 text-lg">{TAB_CONFIG[tab].desc}</p>
          <div role="group" aria-label="What to manage" className="mt-5 flex gap-1 overflow-x-auto">
            {tabs.map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                aria-pressed={tab === key}
                onClick={() => setTab(key)}
                className={`flex min-h-[48px] shrink-0 items-center gap-2 rounded-t-[10px] px-4 font-bold ${
                  tab === key ? "bg-[var(--color-bg-body)]" : "hover:bg-black/10"
                }`}
              >
                <Icon name={cfg.icon} size={18} />
                {cfg.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container-eco py-8">
        {tab === "orders" && <AdminOrders />}
        {tab === "products" && <ProductsSection />}
        {tab === "categories" && <CategoriesSection />}
        {tab === "brands" && <BrandsSection />}
        {tab === "certificates" && <CertificatesSection />}
      </div>
    </main>
  );
}

// ============================================================================
// REUSABLE COMPONENTS
// ============================================================================

const inputCls = "field";

/**
 * Modal to manage the photos of a specific product.
 * Allows uploading, viewing and deleting images.
 */
interface PhotosModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
  onPhotoAdded: () => void;
}

function PhotosModal({
  product,
  isOpen,
  onClose,
  onPhotoAdded,
}: PhotosModalProps) {
  const {
    data: photosData,
    loading,
    error,
  } = useListPhotos(isOpen ? product.id : (null as unknown as number));
  const uploadMutation = useUploadPhoto(product.id);
  const deleteMutation = useDeletePhoto(product.id);

  const photos = photosData?.photos ?? [];

  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clear the upload error when opening the modal
  useEffect(() => {
    if (isOpen) setUploadError(null);
  }, [isOpen]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    const formData = new FormData();
    formData.append("file", file);

    const result = await uploadMutation.execute(
      `/api/products/${product.id}/photos`,
      formData,
    );

    if (result) {
      onPhotoAdded();
      if (fileInputRef.current) fileInputRef.current.value = "";
    } else {
      setUploadError(uploadMutation.error ?? "Error uploading");
    }
  };

  const handleDeletePhoto = async (fileName: string) => {
    if (!confirm("Are you sure you want to delete this photo?")) return;

    setUploadError(null);
    const result = await deleteMutation.execute(
      `/api/products/${product.id}/photos?name=${encodeURIComponent(fileName)}`,
    );

    if (!result) {
      setUploadError(deleteMutation.error ?? "Error deleting photo");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-[#35102f]/70">
      <div className="bg-[var(--color-bg-surface)] rounded-[22px_22px_6px_6px] shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[var(--color-bg-surface)] border-b border-[var(--color-border)] px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[var(--color-text-primary)]">
              Product Photos
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {product.name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[6px] hover:bg-[var(--color-bg-surface-hover)]"
            aria-label="Close"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Upload area */}
          <div>
            <label className="block text-sm font-semibold text-[var(--color-text-primary)] mb-3">
              Add New Photo
            </label>
            <div className="relative">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                disabled={uploadMutation.loading}
                className="hidden"
                id="photo-input"
              />
              <label
                htmlFor="photo-input"
                className={`
                  flex items-center justify-center gap-3
                  p-8 rounded-xl border-2 border-dashed
                  cursor-pointer transition-all
                  ${
                    uploadMutation.loading
                      ? "border-[var(--color-border)] bg-[var(--color-bg-body)]"
                      : "border-[var(--color-primary)] bg-[var(--color-primary-light)] hover:bg-[var(--color-primary)]/10"
                  }
                `}
              >
                {uploadMutation.loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                      Uploading...
                    </span>
                  </>
                ) : (
                  <>
                    <Icon name="camera" size={32} />
                    <div>
                      <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                        Click to select an image
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        JPG, PNG, WebP or GIF (max. 5MB)
                      </p>
                    </div>
                  </>
                )}
              </label>
            </div>
            {uploadError && (
              <p role="alert" className="mt-2 text-[var(--color-error)]">{uploadError}</p>
            )}
            {error && <p role="alert" className="mt-2 text-[var(--color-error)]">{error}</p>}
          </div>

          {/* Gallery of existing photos */}
          <div>
            <label className="block text-sm font-semibold text-[var(--color-text-primary)] mb-3">
              Existing Photos ({photos.length})
            </label>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-5 h-5 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : photos.length === 0 ? (
              <p className="text-center py-8 text-[var(--color-text-secondary)]">
                No photos yet. Add one above!
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {photos.map((photo) => (
                  <div
                    key={photo.name}
                    className="relative group rounded-lg overflow-hidden bg-[var(--color-bg-body)]"
                  >
                    <img
                      src={photo.url}
                      alt={photo.name}
                      className="w-full h-40 object-cover"
                    />

                    {/* Always visible: touch screens have no hover */}
                    <div className="absolute right-2 top-2 flex gap-2">
                      <a
                        href={photo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="grid h-11 w-11 place-items-center rounded-[6px] bg-[#35102f] text-white hover:bg-[var(--color-primary)]"
                        title="Open in new tab"
                        aria-label="Open in new tab"
                      >
                        <Icon name="link" size={18} />
                      </a>
                      <button
                        onClick={() => handleDeletePhoto(photo.name)}
                        className="grid h-11 w-11 place-items-center rounded-[6px] bg-[#35102f] text-white hover:bg-[var(--color-primary)]"
                        title="Delete photo"
                        aria-label="Delete photo"
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    </div>

                    {/* File name */}
                    <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1">
                      <p className="text-xs text-white truncate">{photo.name}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--color-border)] px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="btn-secondary"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SECTION: PRODUCTS
// ============================================================================

function ProductsSection() {
  const [photosModalOpen, setPhotosModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(
    null,
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    stock: "0",
    categoryId: "",
    brandId: "",
  });
  const [certificateIds, setCertificateIds] = useState<number[]>([]);

  const { data: productsData, loading, error } = useListProducts(1, 100);
  const productList = productsData?.products ?? [];

  const { data: categoriesData } = useListCategories();
  const categories = categoriesData?.categories ?? [];

  const { data: brandsData } = useListBrands();
  const brands = brandsData?.brands ?? [];

  const { data: certificatesData } = useListCertificates();
  const certificates = certificatesData?.certificates ?? [];

  const create = useCreateProduct();
  const update = useUpdateProduct();
  const remove = useDeleteProduct();

  const handleOpenModal = (product?: Product) => {
    if (product) {
      setEditing(product);
      setForm({
        name: product.name,
        description: product.description || "",
        price: String(product.price),
        stock: String(product.stock),
        categoryId: String(product.categoryId),
        brandId: String(product.brandId),
      });
      setCertificateIds(
        (product.certificates ?? []).map((pc) => pc.certificate.id),
      );
    } else {
      setEditing(null);
      setForm({
        name: "",
        description: "",
        price: "",
        stock: "0",
        categoryId: "",
        brandId: "",
      });
      setCertificateIds([]);
    }
    setModalOpen(true);
  };

  function toggleCertificate(id: number) {
    setCertificateIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  }

  const handleSave = async () => {
    if (!form.name || !form.price || !form.categoryId || !form.brandId) {
      alert("Fill in all required fields");
      return;
    }

    if (editing) {
      await update.execute(`/api/products/${editing.id}`, {
        name: form.name,
        description: form.description || undefined,
        price: parseFloat(form.price),
        stock: parseInt(form.stock) || 0,
        categoryId: parseInt(form.categoryId),
        brandId: parseInt(form.brandId),
        certificateIds,
      });
    } else {
      await create.execute("/api/products", {
        name: form.name,
        description: form.description || undefined,
        price: parseFloat(form.price),
        stock: parseInt(form.stock) || 0,
        categoryId: parseInt(form.categoryId),
        brandId: parseInt(form.brandId),
      });
    }

    setModalOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure?")) return;
    await remove.execute(`/api/products/${id}`);
  };

  const handleOpenPhotos = (product: Product) => {
    setSelectedProduct(product);
    setPhotosModalOpen(true);
  };

  return (
    <>
      <SectionHeader
        title="Product List"
        onAdd={() => handleOpenModal()}
        addLabel="New Product"
      />

      {error && <ErrorMessage message={error} />}

      {loading ? (
        <TableContainer>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Price</Th>
              <Th>Category</Th>
              <Th>Brand</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            <LoadingRow cols={5} />
          </tbody>
        </TableContainer>
      ) : productList.length === 0 ? (
        <TableContainer>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Price</Th>
              <Th>Category</Th>
              <Th>Brand</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            <EmptyRow cols={5} message="No products registered" />
          </tbody>
        </TableContainer>
      ) : (
        <TableContainer>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Price</Th>
              <Th>Category</Th>
              <Th>Brand</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {productList.map((product) => (
              <tr key={product.id}>
                <Td>{product.name}</Td>
                <Td>
                  {new Intl.NumberFormat("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  }).format(Number(product.price))}
                </Td>
                <Td>{product.category?.name || "Category not set"}</Td>
                <Td>{product.brand?.name || "Brand not set"}</Td>
                <Td className="whitespace-nowrap">
                  <ActionButton
                    variant="edit"
                    onClick={() => handleOpenModal(product)}
                  >
                    Edit
                  </ActionButton>
                  <ActionButton
                    variant="edit"
                    onClick={() => handleOpenPhotos(product)}
                  >
                    Photos
                  </ActionButton>
                  <ActionButton
                    variant="delete"
                    onClick={() => handleDelete(product.id)}
                  >
                    Delete
                  </ActionButton>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableContainer>
      )}

      {/* Create/edit modal */}
      {modalOpen && (
        <Modal
          title={editing ? "Edit Product" : "New Product"}
          onClose={() => setModalOpen(false)}
        >
          <div className="space-y-4">
            <Field
              label="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Product name"
            />
            <Field
              label="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Description"
              type="textarea"
            />
            <Field
              label="Price"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="0.00"
              type="number"
            />
            <Field
              label="Stock (only the store brand sells)"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              placeholder="0"
              type="number"
            />
            <Field
              label="Category"
              value={form.categoryId}
              onChange={(e) =>
                setForm({ ...form, categoryId: e.target.value })
              }
              type="select"
              options={categories.map((c) => ({ id: c.id, name: c.name }))}
            />
            <Field
              label="Brand"
              value={form.brandId}
              onChange={(e) => setForm({ ...form, brandId: e.target.value })}
              type="select"
              options={brands.map((m) => ({ id: m.id, name: m.name }))}
            />
            {editing && (
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-2">
                  Certificates
                </label>
                {certificates.length === 0 ? (
                  <p className="text-sm text-[var(--color-text-tertiary)]">
                    No certificates registered yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
                    {certificates.map((c) => (
                      <label
                        key={c.id}
                        className="flex items-center gap-2 text-sm text-[var(--color-text-primary)] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={certificateIds.includes(c.id)}
                          onChange={() => toggleCertificate(c.id)}
                        />
                        {c.name}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="flex gap-2 pt-4">
              <button
                onClick={handleSave}
                disabled={create.loading || update.loading}
                className="flex-1 px-4 py-2 bg-[var(--color-primary)] text-white rounded-lg hover:bg-[var(--color-primary-hover)] disabled:opacity-50"
              >
                {" "}
                {editing ? "Update" : "Create"}{" "}
              </button>
              <button
                onClick={() => setModalOpen(false)}
                className="btn-secondary flex-1"
              >
                {" "}
                Cancel{" "}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Photo management modal */}
      {selectedProduct && (
        <PhotosModal
          product={selectedProduct}
          isOpen={photosModalOpen}
          onClose={() => {
            setPhotosModalOpen(false);
            setSelectedProduct(null);
          }}
          onPhotoAdded={() => {}}
        />
      )}
    </>
  );
}

// ============================================================================
// SECTION: CATEGORIES
// ============================================================================

function CategoriesSection() {
  const { data, loading, error } = useListCategories();
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const remove = useDeleteCategory();

  const categories = data?.categories ?? [];

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });

  function openCreate() {
    setEditing(null);
    setForm({ name: "", description: "" });
    setModalOpen(true);
  }

  function openEdit(c: Category) {
    setEditing(c);
    setForm({ name: c.name, description: c.description ?? "" });
    setModalOpen(true);
  }

  function close() {
    setModalOpen(false);
    setEditing(null);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = { name: form.name, description: form.description || undefined };

    if (editing) {
      const ok = await update.execute(
        `/api/categories/${editing.id}`,
        body,
      );
      if (ok) close();
    } else {
      const ok = await create.execute("/api/categories", body);
      if (ok) close();
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Are you sure you want to delete this category?")) return;
    await remove.execute(`/api/categories/${id}`);
  }

  const mutating = create.loading || update.loading;
  const mutationError = create.error || update.error || remove.error;

  return (
    <section className="animate-[fadeSlideUp_0.3s_ease]">
      {mutationError && <ErrorMessage message={mutationError} />}
      <SectionHeader
        title="Category List"
        onAdd={openCreate}
        addLabel="New Category"
      />
      <TableContainer>
        <thead>
          <tr>
            <Th>ID</Th>
            <Th>Name</Th>
            <Th>Description</Th>
            <Th>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <LoadingRow cols={4} />
          ) : error ? (
            <EmptyRow cols={4} message={`Error loading: ${error}`} />
          ) : categories.length === 0 ? (
            <EmptyRow cols={4} message="No categories registered yet." />
          ) : (
            categories.map((c) => (
              <tr
                key={c.id}
                className="hover:bg-[var(--color-bg-body)] transition-colors duration-150"
              >
                <Td>
                  <span className="font-mono text-xs text-[var(--color-text-secondary)]">
                    #{c.id}
                  </span>
                </Td>
                <Td>
                  <span className="font-medium">{c.name}</span>
                </Td>
                <Td className="text-[var(--color-text-secondary)] max-w-xs truncate">
                  {c.description ?? "—"}
                </Td>
                <Td>
                  <div className="flex gap-2">
                    <ActionButton variant="edit" onClick={() => openEdit(c)}>
                      Edit
                    </ActionButton>
                    <ActionButton
                      variant="delete"
                      onClick={() => handleDelete(c.id)}
                    >
                      Delete
                    </ActionButton>
                  </div>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </TableContainer>
      <Modal
        open={modalOpen}
        title={editing ? "Edit Category" : "New Category"}
        onClose={close}
        onSubmit={handleSubmit}
        loading={mutating}
        error={mutationError}
      >
        <Field label="Name">
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Category name"
            required
            className={inputCls}
          />
        </Field>
        <Field label="Description">
          <input
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Optional description"
            className={inputCls}
          />
        </Field>
      </Modal>
    </section>
  );
}

// ============================================================================
// SECTION: BRANDS
// ============================================================================

function BrandsSection() {
  const { data, loading, error } = useListBrands();
  const create = useCreateBrand();
  const update = useUpdateBrand();
  const remove = useDeleteBrand();
  const approve = useApproveBrand();

  const brands = data?.brands ?? [];

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [form, setForm] = useState({ name: "", description: "", userId: "" });

  function openCreate() {
    setEditing(null);
    setForm({ name: "", description: "", userId: "" });
    setModalOpen(true);
  }

  function openEdit(m: Brand) {
    setEditing(m);
    setForm({
      name: m.name,
      description: m.description ?? "",
      userId: String(m.userId),
    });
    setModalOpen(true);
  }

  function close() {
    setModalOpen(false);
    setEditing(null);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (editing) {
      const body = { name: form.name, description: form.description || undefined };
      const ok = await update.execute(`/api/brands/${editing.id}`, body);
      if (ok) close();
    } else {
      const body = {
        name: form.name,
        description: form.description || undefined,
        userId: Number(form.userId),
      };
      const ok = await create.execute("/api/brands", body);
      if (ok) close();
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Are you sure you want to delete this brand?")) return;
    await remove.execute(`/api/brands/${id}`);
  }

  async function handleApprove(id: number) {
    await approve.execute(`/api/brands/${id}/approve`);
  }

  const mutating = create.loading || update.loading;
  const mutationError =
    create.error || update.error || remove.error || approve.error;

  return (
    <section className="animate-[fadeSlideUp_0.3s_ease]">
      {mutationError && <ErrorMessage message={mutationError} />}
      <SectionHeader
        title="Brand List"
        onAdd={openCreate}
        addLabel="New Brand"
      />
      <TableContainer>
        <thead>
          <tr>
            <Th>ID</Th>
            <Th>Name</Th>
            <Th>Description</Th>
            <Th>Owner</Th>
            <Th>Status</Th>
            <Th>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <LoadingRow cols={6} />
          ) : error ? (
            <EmptyRow cols={6} message={`Error loading: ${error}`} />
          ) : brands.length === 0 ? (
            <EmptyRow cols={6} message="No brands registered yet." />
          ) : (
            brands.map((m) => (
              <tr
                key={m.id}
                className="hover:bg-[var(--color-bg-body)] transition-colors duration-150"
              >
                <Td>
                  <span className="font-mono text-xs text-[var(--color-text-secondary)]">
                    #{m.id}
                  </span>
                </Td>
                <Td>
                  <span className="font-medium">{m.name}</span>
                </Td>
                <Td className="text-[var(--color-text-secondary)] max-w-xs truncate">
                  {m.description ?? "—"}
                </Td>
                <Td>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[var(--color-primary-light)] flex items-center justify-center text-xs font-bold text-[var(--color-link)]">
                      {m.user?.name.charAt(0).toUpperCase() || "?"}
                    </div>
                    <span className="text-sm">
                      {m.user?.name || "User not set"}
                    </span>
                  </div>
                </Td>
                <Td>
                  <BrandStatusBadge status={m.status} />
                </Td>
                <Td>
                  <div className="flex gap-2">
                    {m.status === "PENDING" && (
                      <ActionButton
                        variant="approve"
                        onClick={() => handleApprove(m.id)}
                      >
                        Approve
                      </ActionButton>
                    )}
                    <ActionButton variant="edit" onClick={() => openEdit(m)}>
                      Edit
                    </ActionButton>
                    <ActionButton
                      variant="delete"
                      onClick={() => handleDelete(m.id)}
                    >
                      Delete
                    </ActionButton>
                  </div>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </TableContainer>
      <Modal
        open={modalOpen}
        title={editing ? "Edit Brand" : "New Brand"}
        onClose={close}
        onSubmit={handleSubmit}
        loading={mutating}
        error={mutationError}
      >
        <Field label="Name">
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Brand name"
            required
            className={inputCls}
          />
        </Field>
        <Field label="Description">
          <input
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Optional description"
            className={inputCls}
          />
        </Field>
        {!editing && (
          <Field label="Owner User ID">
            <input
              name="userId"
              type="number"
              value={form.userId}
              onChange={handleChange}
              placeholder="Ex: 1"
              required
              className={inputCls}
            />
          </Field>
        )}
      </Modal>
    </section>
  );
}

// ============================================================================
// SECTION: CERTIFICATES
// ============================================================================

function CertificatesSection() {
  const { data, loading, error } = useListCertificates();
  const create = useCreateCertificate();
  const update = useUpdateCertificate();
  const remove = useDeleteCertificate();

  const certificates = data?.certificates ?? [];

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Certificate | null>(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    issuingBody: "",
  });

  function openCreate() {
    setEditing(null);
    setForm({ name: "", description: "", issuingBody: "" });
    setModalOpen(true);
  }

  function openEdit(c: Certificate) {
    setEditing(c);
    setForm({
      name: c.name,
      description: c.description ?? "",
      issuingBody: c.issuingBody,
    });
    setModalOpen(true);
  }

  function close() {
    setModalOpen(false);
    setEditing(null);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = {
      name: form.name,
      description: form.description || undefined,
      issuingBody: form.issuingBody,
    };

    if (editing) {
      const ok = await update.execute(
        `/api/certificates/${editing.id}`,
        body,
      );
      if (ok) close();
    } else {
      const ok = await create.execute("/api/certificates", body);
      if (ok) close();
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Are you sure you want to delete this certificate?")) return;
    await remove.execute(`/api/certificates/${id}`);
  }

  const mutating = create.loading || update.loading;
  const mutationError = create.error || update.error || remove.error;

  return (
    <section className="animate-[fadeSlideUp_0.3s_ease]">
      {mutationError && <ErrorMessage message={mutationError} />}
      <SectionHeader
        title="Certificate List"
        onAdd={openCreate}
        addLabel="New Certificate"
      />
      <TableContainer>
        <thead>
          <tr>
            <Th>ID</Th>
            <Th>Name</Th>
            <Th>Issuing Body</Th>
            <Th>Description</Th>
            <Th>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <LoadingRow cols={5} />
          ) : error ? (
            <EmptyRow cols={5} message={`Error loading: ${error}`} />
          ) : certificates.length === 0 ? (
            <EmptyRow cols={5} message="No certificates registered yet." />
          ) : (
            certificates.map((c) => (
              <tr
                key={c.id}
                className="hover:bg-[var(--color-bg-body)] transition-colors duration-150"
              >
                <Td>
                  <span className="font-mono text-xs text-[var(--color-text-secondary)]">
                    #{c.id}
                  </span>
                </Td>
                <Td>
                  <div className="flex items-center gap-2">
                    <Icon name="seal" size={20} className="text-[var(--color-link)]" />
                    <span className="font-medium">{c.name}</span>
                  </div>
                </Td>
                <Td>
                  <span>
                    {c.issuingBody}
                  </span>
                </Td>
                <Td className="text-[var(--color-text-secondary)] max-w-xs truncate">
                  {c.description ?? "—"}
                </Td>
                <Td>
                  <div className="flex gap-2">
                    <ActionButton variant="edit" onClick={() => openEdit(c)}>
                      Edit
                    </ActionButton>
                    <ActionButton
                      variant="delete"
                      onClick={() => handleDelete(c.id)}
                    >
                      Delete
                    </ActionButton>
                  </div>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </TableContainer>
      <Modal
        open={modalOpen}
        title={editing ? "Edit Certificate" : "New Certificate"}
        onClose={close}
        onSubmit={handleSubmit}
        loading={mutating}
        error={mutationError}
      >
        <Field label="Name">
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Certificate name"
            required
            className={inputCls}
          />
        </Field>
        <Field label="Issuing Body">
          <input
            name="issuingBody"
            value={form.issuingBody}
            onChange={handleChange}
            placeholder="Ex: INMETRO, IBD..."
            required
            className={inputCls}
          />
        </Field>
        <Field label="Description">
          <input
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Optional description"
            className={inputCls}
          />
        </Field>
      </Modal>
    </section>
  );
}

// ============================================================================
// REUSABLE HELPER COMPONENTS
// ============================================================================

function SectionHeader({ title, onAdd, addLabel }: { title: string; onAdd: () => void; addLabel: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl">{title}</h2>
      <button type="button" onClick={onAdd} className="btn-primary">
        {addLabel}
      </button>
    </div>
  );
}

function TableContainer({ children }: { children: React.ReactNode }) {
  return (
    <div className="panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-base">{children}</table>
      </div>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="whitespace-nowrap border-b-2 border-dashed border-[var(--color-border-hover)] px-4 py-3 text-left font-extrabold">
      {children}
    </th>
  );
}

function Td({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <td
      className={`px-4 py-3 text-[var(--color-text-primary)] border-b border-[var(--color-border)] align-middle ${className}`}
    >
      {children}
    </td>
  );
}

const ACTION_STYLES = {
  edit: "hover:bg-[var(--color-text-primary)] hover:text-[var(--color-bg-surface)]",
  approve: "bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]",
  delete: "text-[var(--color-error)] hover:bg-[#b3261e] hover:text-white",
} as const;

function ActionButton({
  onClick,
  variant,
  children,
}: {
  onClick: () => void;
  variant: keyof typeof ACTION_STYLES;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-[44px] items-center rounded-[6px] px-3 font-bold ${ACTION_STYLES[variant]}`}
    >
      {children}
    </button>
  );
}

/** Visual label for a brand's approval status (ADR-0018). */
function BrandStatusBadge({ status }: { status: Brand["status"] }) {
  const styles: Record<Brand["status"], string> = {
    PENDING: "bg-[#ffe2a8] text-[#4d2c00]",
    APPROVED: "bg-[#35102f] text-white",
    REJECTED: "bg-[#ffd9d5] text-[#8a1610]",
  };
  const labels: Record<Brand["status"], string> = {
    PENDING: "Pending",
    APPROVED: "Approved",
    REJECTED: "Rejected",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

function LoadingRow({ cols }: { cols: number }) {
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-8 text-center">
        <div className="flex items-center justify-center gap-2 text-[var(--color-text-secondary)]">
          <div className="w-4 h-4 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
          <span className="text-sm">Loading...</span>
        </div>
      </td>
    </tr>
  );
}

function EmptyRow({ cols, message }: { cols: number; message: string }) {
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-12 text-center">
        <p className="text-[var(--color-text-secondary)]">{message}</p>
      </td>
    </tr>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="mb-6">
      <ErrorNotice>{message}</ErrorNotice>
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
  open,
  onSubmit,
  loading,
  error,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  open?: boolean;
  onSubmit?: (e: React.FormEvent) => void;
  loading?: boolean;
  error?: string | null;
}) {
  if (open === false) return null;

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-[#35102f]/70">
      <div className="bg-[var(--color-bg-surface)] rounded-[22px_22px_6px_6px] shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="border-b border-[var(--color-border)] px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[6px] hover:bg-[var(--color-bg-surface-hover)]"
            aria-label="Close"
          >
            <Icon name="close" />
          </button>
        </div>
        <form onSubmit={onSubmit} className="p-6">
          <div className="space-y-4">
            {error && <ErrorMessage message={error} />}
            {children}
            {onSubmit && (
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary flex-1"
                >
                  {loading ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  options = [],
  children,
}: {
  label: string;
  value?: string;
  onChange?: (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => void;
  placeholder?: string;
  type?: string;
  options?: { id: number; name: string }[];
  children?: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-bold">{label}</span>
      {children ? (
        children
      ) : type === "textarea" ? (
        <textarea
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="field"
          rows={3}
        />
      ) : type === "select" ? (
        <select
          value={value}
          onChange={onChange}
          className="field"
        >
          <option value="">Select...</option>
          {options.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.name}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="field"
        />
      )}
    </label>
  );
}

export default DashboardPage;
