// State of a section of the admin panel: the create/edit dialog, its form and the deletion.
import { useState } from "react";
import { t } from "../../../i18n";

interface Mutation<B> {
  execute: (url: string, body?: B) => Promise<unknown>;
  loading: boolean;
  error: string | null;
}

export interface CrudOptions<T, F, C, U> {
  /** Collection address, e.g. "/api/brands". */
  path: string;
  /** Name in the confirmation, e.g. "brand". */
  noun: string;
  empty: F;
  toForm: (item: T) => F;
  toCreate: (form: F) => C;
  toUpdate: (form: F) => U;
  create: Mutation<C>;
  update: Mutation<U>;
  remove: Mutation<unknown>;
}

export type Crud<T extends { id: number }, F> = ReturnType<typeof useCrud<T, F, unknown, unknown>>;

export function useCrud<T extends { id: number }, F, C, U>(options: CrudOptions<T, F, C, U>) {
  const { path, noun, empty, toForm, toCreate, toUpdate, create, update, remove } = options;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [form, setForm] = useState<F>(empty);
  // The mutations keep their last error; a dialog just opened must not show it.
  const [refused, setRefused] = useState(false);

  function show(item: T | null) {
    setEditing(item);
    setForm(item ? toForm(item) : empty);
    setRefused(false);
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const saved = editing
      ? await update.execute(`${path}/${editing.id}`, toUpdate(form))
      : await create.execute(path, toCreate(form));
    setRefused(!saved);
    if (saved) setOpen(false);
  }

  async function destroy(item: T) {
    if (!confirm(t(`Are you sure you want to delete this ${noun}?`))) return;
    await remove.execute(`${path}/${item.id}`);
  }

  return {
    open,
    editing,
    form,
    change: (values: Partial<F>) => setForm((prev) => ({ ...prev, ...values })),
    openNew: () => show(null),
    openEdit: (item: T) => show(item),
    close: () => setOpen(false),
    submit,
    destroy,
    saving: create.loading || update.loading,
    saveError: refused ? (editing ? update.error : create.error) : null,
    deleteError: remove.error,
  };
}
