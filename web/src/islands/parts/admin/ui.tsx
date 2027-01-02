// Pieces shared by the sections of the admin panel.
import { useEffect, useId, useRef } from "react";
import Icon from "../Icon";
import { ErrorNotice } from "../Notice";
import type { Crud } from "./useCrud";
import { t } from "../../../i18n";

export function SectionHeader({ title, onAdd, addLabel }: { title: string; onAdd: () => void; addLabel: string }) {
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

export function Td({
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

export function ActionButton({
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
      className={`inline-flex min-h-[44px] items-center rounded-[14px] px-3 font-bold ${ACTION_STYLES[variant]}`}
    >
      {children}
    </button>
  );
}

function LoadingRow({ cols }: { cols: number }) {
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-8 text-center">
        <div className="flex items-center justify-center gap-2 text-[var(--color-text-secondary)]">
          <div className="w-4 h-4 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
          <span className="text-sm">{t("Loading...")}</span>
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

export function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="mb-6">
      <ErrorNotice>{message}</ErrorNotice>
    </div>
  );
}

/** Table with its loading, error and empty states. */
export function DataTable<T extends { id: number }>({
  head,
  rows,
  loading,
  error,
  empty,
  children,
}: {
  head: string[];
  rows: T[];
  loading: boolean;
  error: string | null;
  empty: string;
  children: (row: T) => React.ReactNode;
}) {
  function body() {
    if (loading) return <LoadingRow cols={head.length} />;
    if (error) return <EmptyRow cols={head.length} message={t("Error loading: {error}", { error: t(error) })} />;
    if (rows.length === 0) return <EmptyRow cols={head.length} message={empty} />;
    return rows.map((row) => (
      <tr key={row.id} className="transition-colors duration-150 hover:bg-[var(--color-bg-body)]">
        {children(row)}
      </tr>
    ));
  }
  return (
    <TableContainer>
      <thead>
        <tr>
          {head.map((title) => (
            <Th key={title}>{t(title)}</Th>
          ))}
        </tr>
      </thead>
      <tbody>{body()}</tbody>
    </TableContainer>
  );
}

export function IdCell({ id }: { id: number }) {
  return <Td className="font-mono text-xs !text-[var(--color-text-secondary)]">#{id}</Td>;
}

export function DescriptionCell({ text }: { text?: string | null }) {
  return <Td className="max-w-xs truncate !text-[var(--color-text-secondary)]">{text ?? "—"}</Td>;
}

/** Edit and delete, after the actions only one section has. */
export function RowActions<T extends { id: number }, F extends object>({
  crud,
  item,
  children,
}: {
  crud: Crud<T, F>;
  item: T;
  children?: React.ReactNode;
}) {
  return (
    <Td>
      <div className="flex gap-2">
        {children}
        <ActionButton variant="edit" onClick={() => crud.openEdit(item)}>
          {t("Edit")}
        </ActionButton>
        <ActionButton variant="delete" onClick={() => crud.destroy(item)}>
          {t("Delete")}
        </ActionButton>
      </div>
    </Td>
  );
}

/** The native dialog keeps the focus inside and closes with Escape. */
export function Dialog({ title, subtitle, wide, onClose, children }: {
  title: string;
  subtitle?: string;
  wide?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className={`m-auto max-h-[90vh] overflow-y-auto rounded-[28px] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] backdrop:bg-[#0f3d26]/70 ${
        wide ? "w-[min(42rem,calc(100vw-2rem))]" : "w-[min(32rem,calc(100vw-2rem))]"
      }`}
    >
      <div className="flex items-center justify-between gap-4 border-b border-[var(--color-border)] px-6 py-4">
        <div>
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          {subtitle && <p className="text-sm text-[var(--color-text-secondary)]">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] hover:bg-[var(--color-bg-surface-hover)]"
          aria-label={t("Close")}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}

/** Create/edit dialog of a section. A refused save stays open and shows why. */
export function CrudDialog<T extends { id: number }, F extends object>({
  crud,
  noun,
  children,
}: {
  crud: Crud<T, F>;
  noun: string;
  children: React.ReactNode;
}) {
  if (!crud.open) return null;
  return (
    <Dialog title={t(`${crud.editing ? "Edit" : "New"} ${noun}`)} onClose={crud.close}>
      <form onSubmit={crud.submit} className="space-y-4">
        {crud.saveError && <ErrorMessage message={crud.saveError} />}
        {children}
        <div className="flex gap-2 pt-2">
          <button type="submit" disabled={crud.saving} className="btn-primary flex-1">
            {crud.saving ? t("Saving...") : t("Save")}
          </button>
          <button type="button" onClick={crud.close} className="btn-secondary flex-1">
            {t("Cancel")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** Keys of the form that hold text: the ones an input can edit. */
type TextKey<F> = { [K in keyof F]: F[K] extends string ? K : never }[keyof F] & string;

/** Labeled input bound to one key of the form. */
export function Field<T extends { id: number }, F extends object>({
  crud,
  name,
  label,
  options,
  multiline,
  ...input
}: {
  crud: Crud<T, F>;
  name: TextKey<F>;
  label: string;
  options?: { id: number; name: string }[];
  multiline?: boolean;
  type?: string;
  step?: string;
  placeholder?: string;
  required?: boolean;
}) {
  const shared = {
    name,
    value: crud.form[name] as string,
    onChange: (e: { target: { value: string } }) => crud.change({ [name]: e.target.value } as Partial<F>),
    required: input.required,
    className: "field",
  };
  function control() {
    if (options) {
      return (
        <select {...shared}>
          <option value="">{t("Select...")}</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {t(o.name)}
            </option>
          ))}
        </select>
      );
    }
    if (multiline) return <textarea {...shared} placeholder={input.placeholder} rows={3} />;
    return <input {...input} {...shared} />;
  }
  return (
    <label className="block">
      <span className="mb-1.5 block font-bold">{label}</span>
      {control()}
    </label>
  );
}
