// Photos of a product: upload, view and delete.
import { useDeletePhoto, useListPhotos, useUploadPhoto } from "@/lib/hooks/usePhotos";
import type { Product } from "@/types/api";
import Icon from "../Icon";
import { Dialog } from "./ui";
import { t } from "../../../i18n";

export default function PhotosDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const url = `/api/products/${product.id}/photos`;
  const { data, loading, error } = useListPhotos(product.id);
  const upload = useUploadPhoto(product.id);
  const remove = useDeletePhoto(product.id);
  const photos = data?.photos ?? [];
  const problem = upload.error ?? remove.error ?? error;

  async function addPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    await upload.execute(url, form);
    input.value = ""; // the same file can be chosen again
  }

  async function deletePhoto(name: string) {
    if (!confirm(t("Are you sure you want to delete this photo?"))) return;
    await remove.execute(`${url}?name=${encodeURIComponent(name)}`);
  }

  return (
    <Dialog title={t("Product Photos")} subtitle={t(product.name)} wide onClose={onClose}>
      <div className="space-y-6">
          {/* Upload area */}
          <div>
            <h3 className="block text-sm font-semibold text-[var(--color-text-primary)] mb-3">{t("Add New Photo")}</h3>
            <div className="relative">
              <input
                type="file"
                accept="image/*"
                onChange={addPhoto}
                disabled={upload.loading}
                className="peer sr-only"
                id="photo-input"
              />
              <label
                htmlFor="photo-input"
                className={`
                  flex items-center justify-center gap-3
                  p-8 rounded-xl border-2 border-dashed
                  cursor-pointer transition-all
                  peer-focus-visible:outline peer-focus-visible:outline-4 peer-focus-visible:outline-offset-2
                  ${
                    upload.loading
                      ? "border-[var(--color-border)] bg-[var(--color-bg-body)]"
                      : "border-[var(--color-primary)] bg-[var(--color-primary-light)] hover:bg-[var(--color-primary)]/10"
                  }
                `}
              >
                {upload.loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                      {t("Uploading...")}
                    </span>
                  </>
                ) : (
                  <>
                    <Icon name="camera" size={32} />
                    <div>
                      <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                        {t("Click to select an image")}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {t("JPG, PNG, WebP or GIF (max. 5MB)")}
                      </p>
                    </div>
                  </>
                )}
              </label>
            </div>
            {problem && <p role="alert" className="mt-2 text-[var(--color-error)]">{t(problem)}</p>}
          </div>

          {/* Gallery of existing photos */}
          <div>
            <h3 className="block text-sm font-semibold text-[var(--color-text-primary)] mb-3">{t("Existing Photos (")}{photos.length})</h3>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-5 h-5 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : photos.length === 0 ? (
              <p className="text-center py-8 text-[var(--color-text-secondary)]">
                {t("No photos yet. Add one above!")}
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
                        className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#0f3d26] text-white hover:bg-[var(--color-primary)]"
                        title={t("Open in new tab")}
                        aria-label={t("Open in new tab")}
                      >
                        <Icon name="link" size={18} />
                      </a>
                      <button
                        type="button"
                        onClick={() => deletePhoto(photo.name)}
                        className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#0f3d26] text-white hover:bg-[var(--color-primary)]"
                        title={t("Delete photo")}
                        aria-label={t("Delete photo")}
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
    </Dialog>
  );
}
