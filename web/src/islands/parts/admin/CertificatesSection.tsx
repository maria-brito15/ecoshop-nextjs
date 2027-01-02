// Certificates tab of the admin panel.
import {
  useCreateCertificate,
  useDeleteCertificate,
  useListCertificates,
  useUpdateCertificate,
} from "@/lib/hooks/useCertificates";
import type { Certificate } from "@/types/api";
import Icon from "../Icon";
import { CrudDialog, DataTable, DescriptionCell, ErrorMessage, Field, IdCell, RowActions, SectionHeader, Td } from "./ui";
import { useCrud } from "./useCrud";
import { t } from "../../../i18n";

const EMPTY = { name: "", description: "", issuingBody: "" };
const toBody = (form: typeof EMPTY) => ({
  name: form.name,
  description: form.description || undefined,
  issuingBody: form.issuingBody,
});

export default function CertificatesSection() {
  const { data, loading, error } = useListCertificates();
  const crud = useCrud({
    path: "/api/certificates",
    noun: "certificate",
    empty: EMPTY,
    toForm: (c: Certificate) => ({ name: c.name, description: c.description ?? "", issuingBody: c.issuingBody }),
    toCreate: toBody,
    toUpdate: toBody,
    create: useCreateCertificate(),
    update: useUpdateCertificate(),
    remove: useDeleteCertificate(),
  });

  return (
    <section>
      {crud.deleteError && <ErrorMessage message={crud.deleteError} />}
      <SectionHeader title={t("Certificate List")} onAdd={crud.openNew} addLabel={t("New Certificate")} />
      <DataTable
        head={["ID", "Name", "Issuing Body", "Description", "Actions"]}
        rows={data?.certificates ?? []}
        loading={loading}
        error={error}
        empty={t("No certificates registered yet.")}
      >
        {(c) => (
          <>
            <IdCell id={c.id} />
            <Td>
              <span className="flex items-center gap-2 font-medium">
                <Icon name="seal" size={20} className="text-[var(--color-link)]" /> {t(c.name)}
              </span>
            </Td>
            <Td>{c.issuingBody}</Td>
            <DescriptionCell text={c.description} />
            <RowActions crud={crud} item={c} />
          </>
        )}
      </DataTable>
      <CrudDialog crud={crud} noun="Certificate">
        <Field crud={crud} name="name" label={t("Name")} placeholder={t("Certificate name")} required />
        <Field crud={crud} name="issuingBody" label={t("Issuing Body")} placeholder={t("Ex: INMETRO, IBD...")} required />
        <Field crud={crud} name="description" label={t("Description")} placeholder={t("Optional description")} />
      </CrudDialog>
    </section>
  );
}
