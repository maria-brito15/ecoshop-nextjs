// Brands tab of the admin panel, with the approval of requested brands (ADR-0018).
import { useApproveBrand, useCreateBrand, useDeleteBrand, useListBrands, useUpdateBrand } from "@/lib/hooks/useBrands";
import type { Brand } from "@/types/api";
import {
  ActionButton,
  CrudDialog,
  DataTable,
  DescriptionCell,
  ErrorMessage,
  Field,
  IdCell,
  RowActions,
  SectionHeader,
  Td,
} from "./ui";
import { useCrud } from "./useCrud";
import { t } from "../../../i18n";

const STATUS: Record<Brand["status"], { label: string; style: string }> = {
  PENDING: { label: "Pending", style: "bg-[#ffe2a8] text-[#4d2c00]" },
  APPROVED: { label: "Approved", style: "bg-[#0f3d26] text-white" },
  REJECTED: { label: "Rejected", style: "bg-[#ffd9d5] text-[#8a1610]" },
};

const EMPTY = { name: "", description: "", userId: "" };
const toUpdate = (form: typeof EMPTY) => ({ name: form.name, description: form.description || undefined });

function Owner({ name }: { name?: string }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="grid h-7 w-7 place-items-center rounded-full bg-[var(--color-primary-light)] text-xs font-bold text-[var(--color-link)]"
      >
        {name?.charAt(0).toUpperCase() || "?"}
      </span>
      <span className="text-sm">{name || t("User not set")}</span>
    </span>
  );
}

export default function BrandsSection() {
  const { data, loading, error } = useListBrands();
  const approve = useApproveBrand();
  const crud = useCrud({
    path: "/api/brands",
    noun: "brand",
    empty: EMPTY,
    toForm: (b: Brand) => ({ name: b.name, description: b.description ?? "", userId: String(b.userId) }),
    toCreate: (form) => ({ ...toUpdate(form), userId: Number(form.userId) }),
    toUpdate,
    create: useCreateBrand(),
    update: useUpdateBrand(),
    remove: useDeleteBrand(),
  });
  const problem = crud.deleteError ?? approve.error;

  return (
    <section>
      {problem && <ErrorMessage message={problem} />}
      <SectionHeader title={t("Brand List")} onAdd={crud.openNew} addLabel={t("New Brand")} />
      <DataTable
        head={["ID", "Name", "Description", "Owner", "Status", "Actions"]}
        rows={data?.brands ?? []}
        loading={loading}
        error={error}
        empty={t("No brands registered yet.")}
      >
        {(b) => (
          <>
            <IdCell id={b.id} />
            <Td className="font-medium">{t(b.name)}</Td>
            <DescriptionCell text={b.description} />
            <Td>
              <Owner name={b.user?.name} />
            </Td>
            <Td>
              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[b.status].style}`}>
                {t(STATUS[b.status].label)}
              </span>
            </Td>
            <RowActions crud={crud} item={b}>
              {b.status === "PENDING" && (
                <ActionButton variant="approve" onClick={() => approve.execute(`/api/brands/${b.id}/approve`)}>
                  {t("Approve")}
                </ActionButton>
              )}
            </RowActions>
          </>
        )}
      </DataTable>
      <CrudDialog crud={crud} noun="Brand">
        <Field crud={crud} name="name" label={t("Name")} placeholder={t("Brand name")} required />
        <Field crud={crud} name="description" label={t("Description")} placeholder={t("Optional description")} />
        {!crud.editing && <Field crud={crud} name="userId" label={t("Owner User ID")} type="number" placeholder={t("Ex: 1")} required />}
      </CrudDialog>
    </section>
  );
}
