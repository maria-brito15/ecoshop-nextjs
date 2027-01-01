// Name and phone of the signed-in user.
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@/lib/hooks/useMutation";
import type { UpdateUserBody, UpdateUserResponse, User } from "@/types/api";
import { ErrorNotice } from "../Notice";

interface Props {
  user: User;
  onSaved: (user: User) => void;
  onClose: () => void;
}

export default function EditProfileDialog({ user, onSaved, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState({ name: user.name, phone: user.phone ?? "" });
  const update = useMutation<UpdateUserResponse, UpdateUserBody>({ method: "PUT" });
  // The native dialog keeps the focus inside and closes with Escape.
  useEffect(() => ref.current?.showModal(), []);

  function change(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await update.execute(`/api/users/${user.id}`, { name: form.name, phone: form.phone || undefined });
    if (res) onSaved(res.user);
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="edit-title"
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-[22px_22px_6px_6px] bg-[var(--color-bg-surface)] p-6 text-[var(--color-text-primary)] backdrop:bg-[#35102f]/70 sm:p-8"
    >
      <form onSubmit={save} className="flex flex-col gap-5">
        <h2 id="edit-title" className="text-3xl">
          Edit profile
        </h2>
        {update.error && <ErrorNotice title="Your changes were not saved">{update.error}</ErrorNotice>}
        <label className="font-bold">
          Full name
          <input name="name" value={form.name} onChange={change} required autoComplete="name" className="field mt-1.5 font-normal" />
        </label>
        <label className="font-bold">
          Phone <span className="font-normal text-[var(--color-text-secondary)]">(optional)</span>
          <input
            type="tel"
            name="phone"
            value={form.phone}
            onChange={change}
            placeholder="(00) 00000-0000"
            className="field mt-1.5 font-normal"
          />
        </label>
        <p className="text-[var(--color-text-secondary)]">Your email, {user.email}, can’t be changed here.</p>
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={update.loading} className="btn-primary">
            {update.loading ? "Saving" : "Save changes"}
          </button>
          <button type="button" onClick={() => ref.current?.close()} disabled={update.loading} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  );
}
