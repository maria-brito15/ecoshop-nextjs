// Filters of the catalog: the same controls in the desktop column and the phone drawer.
import type { Brand, Category } from "@/types/api";
import { t } from "../../i18n";

export const MAX_PRICE = 1000;

function Options({
  title,
  items,
  selected,
  onSelect,
}: {
  title: string;
  items: { id: number; name: string }[];
  selected: number | undefined;
  onSelect: (id: number | undefined) => void;
}) {
  const options = [{ id: undefined, name: "All" }, ...items];
  return (
    <fieldset className="border-0">
      <legend className="mb-1 text-lg font-extrabold">{t(title)}</legend>
      <ul>
        {options.map((o) => {
          const active = selected === o.id;
          return (
            <li key={o.id ?? "all"}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(o.id)}
                className={`min-h-[44px] w-full rounded-[14px] px-3 text-left ${
                  active
                    ? "bg-[#0f3d26] font-bold text-white dark:bg-[#c8ee8f] dark:text-[#0f3d26]"
                    : "hover:bg-[var(--color-bg-surface-hover)]"
                }`}
              >
                {t(o.name)}
              </button>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

export interface CatalogFiltersProps {
  /** Keeps the field ids unique: the component is on the page twice. */
  idPrefix: string;
  categories: Category[];
  brands: Brand[];
  categoryId: number | undefined;
  brandId: number | undefined;
  price: number;
  onCategory: (id: number | undefined) => void;
  onBrand: (id: number | undefined) => void;
  onPrice: (value: number) => void;
  onClear: () => void;
}

export default function CatalogFilters(props: CatalogFiltersProps) {
  const { idPrefix, categories, brands, categoryId, brandId, price } = props;
  return (
    <div className="flex flex-col gap-7">
      <Options title={t("Category")} items={categories} selected={categoryId} onSelect={props.onCategory} />
      {brands.length > 0 && <Options title={t("Brand")} items={brands} selected={brandId} onSelect={props.onBrand} />}
      <div>
        <label htmlFor={`${idPrefix}-price`} className="flex items-baseline justify-between gap-3">
          <span className="text-lg font-extrabold">{t("Price up to")}</span>
          <strong>{price < MAX_PRICE ? `R$ ${price.toLocaleString("pt-BR")}` : t("Any")}</strong>
        </label>
        <input
          id={`${idPrefix}-price`}
          type="range"
          min={0}
          max={MAX_PRICE}
          step={10}
          value={price}
          onChange={(e) => props.onPrice(Number(e.target.value))}
          className="h-11 w-full cursor-pointer accent-[var(--color-primary)]"
        />
      </div>
      <button type="button" onClick={props.onClear} className="btn-secondary">
        {t("Clear filters")}
      </button>
    </div>
  );
}
