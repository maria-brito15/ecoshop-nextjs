// Categories tab of the admin panel.
import { useCreateCategory, useDeleteCategory, useListCategories, useUpdateCategory } from "@/lib/hooks/useCategories";
import type { Category } from "@/types/api";
import { CrudDialog, DataTable, DescriptionCell, ErrorMessage, Field, IdCell, RowActions, SectionHeader, Td } from "./ui";
import { useCrud } from "./useCrud";
import { t } from "../../../i18n";

const EMPTY = { name: "", description: "" };
const toBody = (form: typeof EMPTY) => ({ name: form.name, description: form.description || undefined });

export default function CategoriesSection() {
  const { data, loading, error } = useListCategories();
  const crud = useCrud({
    path: "/api/categories",
    noun: "category",
    empty: EMPTY,
    toForm: (c: Category) => ({ name: c.name, description: c.description ?? "" }),
    toCreate: toBody,
    toUpdate: toBody,
    create: useCreateCategory(),
    update: useUpdateCategory(),
    remove: useDeleteCategory(),
  });

  return (
    <section>
      {crud.deleteError && <ErrorMessage message={crud.deleteError} />}
      <SectionHeader title={t("Category List")} onAdd={crud.openNew} addLabel={t("New Category")} />
      <DataTable
        head={["ID", "Name", "Description", "Actions"]}
        rows={data?.categories ?? []}
        loading={loading}
        error={error}
        empty={t("No categories registered yet.")}
      >
        {(c) => (
          <>
            <IdCell id={c.id} />
            <Td className="font-medium">{t(c.name)}</Td>
            <DescriptionCell text={c.description} />
            <RowActions crud={crud} item={c} />
          </>
        )}
      </DataTable>
      <CrudDialog crud={crud} noun="Category">
        <Field crud={crud} name="name" label={t("Name")} placeholder={t("Category name")} required />
        <Field crud={crud} name="description" label={t("Description")} placeholder={t("Optional description")} />
      </CrudDialog>
    </section>
  );
}
