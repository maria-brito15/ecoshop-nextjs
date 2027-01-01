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

const STATUS: Record<Brand["status"], { label: string; style: string }> = {
  PENDING: { label: "Pending", style: "bg-[#ffe2a8] text-[#4d2c00]" },
  APPROVED: { label: "Approved", style: "bg-[#35102f] text-white" },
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
      <span className="text-sm">{name || "User not set"}</span>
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
      <SectionHeader title="Brand List" onAdd={crud.openNew} addLabel="New Brand" />
      <DataTable
        head={["ID", "Name", "Description", "Owner", "Status", "Actions"]}
        rows={data?.brands ?? []}
        loading={loading}
        error={error}
        empty="No brands registered yet."
      >
        {(b) => (
          <>
            <IdCell id={b.id} />
            <Td className="font-medium">{b.name}</Td>
            <DescriptionCell text={b.description} />
            <Td>
              <Owner name={b.user?.name} />
            </Td>
            <Td>
              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[b.status].style}`}>
                {STATUS[b.status].label}
              </span>
            </Td>
            <RowActions crud={crud} item={b}>
              {b.status === "PENDING" && (
                <ActionButton variant="approve" onClick={() => approve.execute(`/api/brands/${b.id}/approve`)}>
                  Approve
                </ActionButton>
              )}
            </RowActions>
          </>
        )}
      </DataTable>
      <CrudDialog crud={crud} noun="Brand">
        <Field crud={crud} name="name" label="Name" placeholder="Brand name" required />
        <Field crud={crud} name="description" label="Description" placeholder="Optional description" />
        {!crud.editing && <Field crud={crud} name="userId" label="Owner User ID" type="number" placeholder="Ex: 1" required />}
      </CrudDialog>
    </section>
  );
}
