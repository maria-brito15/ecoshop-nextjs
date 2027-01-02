// Dialogs that change the account: personal data, email and password (REQ-PERF-02, REQ-PERF-08).
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useMutation } from "@/lib/hooks/useMutation";
import type { UpdateUserBody, UpdateUserResponse, User } from "@/types/api";
import { t } from "../../../i18n";
import { ErrorNotice } from "../Notice";

export interface DialogProps {
  user: User;
  onSaved: (user: User) => void;
  onClose: () => void;
}

interface FormDialogProps extends DialogProps {
  title: string;
  /** The change to send, or the reason why it cannot be sent. */
  read: (form: FormData) => UpdateUserBody | string;
  children: ReactNode;
}

function FormDialog({ title, user, read, onSaved, onClose, children }: FormDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const update = useMutation<UpdateUserResponse, UpdateUserBody>({ method: "PUT" });
  // The native dialog keeps the focus inside and closes with Escape.
  useEffect(() => ref.current?.showModal(), []);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const change = read(new FormData(e.currentTarget));
    if (typeof change === "string") return setProblem(change);
    setProblem(null);
    const res = await update.execute(`/api/users/${user.id}`, change);
    if (res) onSaved(res.user);
  }

  const error = problem ?? update.error;
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="account-dialog"
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-[28px] bg-[var(--color-bg-surface)] p-6 text-[var(--color-text-primary)] backdrop:bg-[#0f3d26]/70 sm:p-8"
    >
      <form onSubmit={save} className="flex flex-col gap-5">
        <h2 id="account-dialog" className="text-3xl">
          {t(title)}
        </h2>
        {error && <ErrorNotice title="Your changes were not saved">{error}</ErrorNotice>}
        {children}
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={update.loading} className="btn-primary">
            {update.loading ? t("Saving") : t("Save changes")}
          </button>
          <button type="button" onClick={() => ref.current?.close()} disabled={update.loading} className="btn-secondary">
            {t("Cancel")}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function TextInput({ label, ...input }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="font-bold">
      {t(label)}
      <input {...input} className="field mt-1.5 font-normal" />
    </label>
  );
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const CurrentPassword = () => <TextInput label="Current password" name="current" type="password" autoComplete="current-password" required />;

export function PersonalDialog(props: DialogProps) {
  return (
    <FormDialog {...props} title="Name and phone" read={(f) => ({ name: text(f, "name"), phone: text(f, "phone") || undefined })}>
      <TextInput label="Full name" name="name" defaultValue={props.user.name} autoComplete="name" minLength={3} required />
      <TextInput label="Phone (optional)" name="phone" type="tel" defaultValue={props.user.phone ?? ""} autoComplete="tel-national" placeholder="(00) 00000-0000" />
    </FormDialog>
  );
}

export function EmailDialog(props: DialogProps) {
  return (
    <FormDialog {...props} title="Change email" read={(f) => ({ email: text(f, "email"), currentPassword: String(f.get("current")) })}>
      <p className="text-[var(--color-text-secondary)]">{t("You sign in with this email. Nothing is sent to it.")}</p>
      <TextInput label="New email" name="email" type="email" defaultValue={props.user.email} autoComplete="email" required />
      <CurrentPassword />
    </FormDialog>
  );
}

export function PasswordDialog(props: DialogProps) {
  return (
    <FormDialog
      {...props}
      title="Change password"
      read={(f) =>
        f.get("password") === f.get("repeat")
          ? { password: String(f.get("password")), currentPassword: String(f.get("current")) }
          : "Passwords do not match."
      }
    >
      <p className="text-[var(--color-text-secondary)]">{t("Your other devices are signed out. This one stays signed in.")}</p>
      <CurrentPassword />
      <TextInput label="New password (at least 8 characters)" name="password" type="password" autoComplete="new-password" minLength={8} required />
      <TextInput label="Repeat the password" name="repeat" type="password" autoComplete="new-password" minLength={8} required />
    </FormDialog>
  );
}
