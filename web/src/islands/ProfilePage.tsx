// Profile (specs 017 and 018). Route: "/profile", signed-in users only. Personal data, the products
// visited in this browser and the materials they are made of (REQ-PERF-05, REQ-PERF-06).
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchSession, endClientSession } from "@/lib/hooks/session";
import { formatPrice, materialOf } from "../lib/material";
import { readHistory, type HistoryItem } from "./parts/history";
import Icon from "./parts/Icon";
import { EmptyNotice, ErrorNotice } from "./parts/Notice";
import { AccountNav } from "./parts/store/ui";

type User = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  type: string;
  createdAt: string;
};

type EditForm = {
  name: string;
  phone: string;
};

const ACCOUNT_TYPES: Record<string, string> = {
  CUSTOMER: "Customer",
  BRAND: "Partner brand",
  ADMIN: "Administrator",
};

function EditDialog({
  user,
  form,
  onChange,
  onSave,
  onCancel,
  saving,
  error,
}: {
  user: User;
  form: EditForm;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: (e: React.FormEvent) => void;
  onCancel: () => void;
  saving: boolean;
  error: string | null;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // The native dialog keeps the focus inside and closes with Escape.
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog
      ref={ref}
      onClose={onCancel}
      aria-labelledby="edit-title"
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-[22px_22px_6px_6px] bg-[var(--color-bg-surface)] p-6 text-[var(--color-text-primary)] backdrop:bg-[#35102f]/70 sm:p-8"
    >
      <form onSubmit={onSave} className="flex flex-col gap-5">
        <h2 id="edit-title" className="text-3xl">
          Edit profile
        </h2>
        {error && <ErrorNotice title="Your changes were not saved">{error}</ErrorNotice>}
        <label className="font-bold">
          Full name
          <input name="name" value={form.name} onChange={onChange} required autoComplete="name" className="field mt-1.5 font-normal" />
        </label>
        <label className="font-bold">
          Phone <span className="font-normal text-[var(--color-text-secondary)]">(optional)</span>
          <input
            type="tel"
            name="phone"
            value={form.phone}
            onChange={onChange}
            placeholder="(00) 00000-0000"
            className="field mt-1.5 font-normal"
          />
        </label>
        <p className="text-[var(--color-text-secondary)]">Your email, {user.email}, can’t be changed here.</p>
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving" : "Save changes"}
          </button>
          <button type="button" onClick={() => ref.current?.close()} disabled={saving} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  );
}

function Visited({ history }: { history: HistoryItem[] }) {
  return (
    <ul>
      {history.map((item) => {
        const material = materialOf(item);
        return (
          <li key={item.productId} className="stitch border-[var(--color-border-hover)] first:border-t-0">
            <a href={`/products/${item.productId}`} className="group flex items-center gap-4 py-4">
              <span
                className={`block h-16 w-16 shrink-0 overflow-hidden rounded-[6px] swatch-${material?.swatch ?? "blank"}`}
              >
                {item.photoUrl && <img src={item.photoUrl} alt="" className="h-full w-full object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-extrabold leading-tight group-hover:underline">{item.name}</span>
                <span className="text-[var(--color-text-secondary)]">
                  Seen on {new Date(item.visitedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}
                </span>
              </span>
              <strong className="whitespace-nowrap">{formatPrice(item.price)}</strong>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** Counted from the user's own visits; nothing here is estimated (REQ-PERF-06). */
function Materials({ history }: { history: HistoryItem[] }) {
  const counts = new Map<string, { swatch: string; total: number }>();
  for (const item of history) {
    const material = materialOf(item);
    const label = material?.label ?? "Not listed";
    const current = counts.get(label);
    counts.set(label, { swatch: material?.swatch ?? "blank", total: (current?.total ?? 0) + 1 });
  }
  const rows = [...counts].sort((a, b) => b[1].total - a[1].total);
  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {rows.map(([label, { swatch, total }]) => (
        <li key={label} className="overflow-hidden rounded-[10px] border-2 border-[var(--color-border)] bg-[var(--color-bg-surface)]">
          <div className={`swatch-${swatch} h-24`} />
          <p className="flex items-start justify-between gap-3 p-4 text-lg font-extrabold leading-tight">
            {label} <span className="text-2xl leading-none text-[var(--color-link)]">{total}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"history" | "materials">("history");

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<EditForm>({ name: "", phone: "" });
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [notification, setNotification] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);

  // Read after mount: the history lives in this browser only (REQ-PERF-05).
  const [history, setHistory] = useState<HistoryItem[]>([]);
  useEffect(() => setHistory(readHistory()), []);

  // Fetch the authenticated user's data
  useEffect(() => {
    async function fetchProfile() {
      try {
        const session = await fetchSession();
        if (!session) {
          router.push("/sign-in");
          return;
        }
        const id = session.id;

        const res = await fetch(`/api/users/${id}`, {
          credentials: "include",
        });
        if (!res.ok) throw new Error("Error fetching profile");
        const data = await res.json();
        setUser(data.user);
        setForm({
          name: data.user.name,
          phone: data.user.phone ?? "",
        });
      } catch {
        setError("Could not load the profile.");
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, [router]);

  function showNotification(msg: string, type: "success" | "error") {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3500);
  }

  async function handleLogout() {
    if (!confirm("Do you really want to sign out?")) return;
    await endClientSession();
    router.push("/sign-in");
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setEditError(null);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          ...(form.phone ? { phone: form.phone } : {}),
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setEditError(data.error ?? "Error saving.");
        return;
      }
      const data = await res.json();
      setUser((prev) => (prev ? { ...prev, ...data.user } : prev));
      setEditing(false);
      showNotification("Profile updated successfully!", "success");
    } catch {
      setEditError("Connection error. Try again.");
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    if (!user) return;
    setForm({ name: user.name, phone: user.phone ?? "" });
    setEditError(null);
    setEditing(false);
  }

  if (loading) {
    return (
      <main className="container-eco min-h-[70vh] py-16" aria-busy="true">
        <p className="text-xl">Loading your profile</p>
      </main>
    );
  }

  if (error || !user) {
    return (
      <main className="container-eco min-h-[70vh] py-16">
        <h1 className="section-title">Your profile did not load</h1>
        <p className="mb-8 mt-3 text-xl text-[var(--color-text-secondary)]">{error ?? "Profile not found."}</p>
        <a href="/sign-in" className="btn-primary">
          Sign in
        </a>
      </main>
    );
  }

  const memberSince = new Date(user.createdAt).toLocaleDateString("en-GB", { year: "numeric", month: "long" });

  return (
    <main className="min-h-screen">
      {notification && (
        <p
          role="status"
          className={`fixed left-1/2 top-[calc(var(--spacing-header)+12px)] z-50 flex -translate-x-1/2 items-center gap-2 rounded-[6px] px-5 py-3 font-bold text-white ${
            notification.type === "success" ? "bg-[#35102f]" : "bg-[#b3261e]"
          }`}
        >
          <Icon name={notification.type === "success" ? "check" : "alert"} /> {notification.msg}
        </p>
      )}
      {editing && (
        <EditDialog
          user={user}
          form={form}
          onChange={handleChange}
          onSave={handleSave}
          onCancel={handleCancel}
          saving={saving}
          error={editError}
        />
      )}

      <section className="band">
        <div className="container-eco flex flex-wrap items-end justify-between gap-x-12 gap-y-6 pb-10 pt-8 md:pb-14 md:pt-12">
          <div className="min-w-0">
            <h1 className="headline break-words !text-[clamp(2.5rem,6vw,4.75rem)]">{user.name}</h1>
            <p className="mt-4 break-words text-lg">
              {user.email}
              {user.phone && <>, {user.phone}</>}
            </p>
            <p className="text-lg">
              {ACCOUNT_TYPES[user.type] ?? user.type}, member since {memberSince}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setEditing(true)} className="btn-primary">
              <Icon name="edit" size={18} /> Edit profile
            </button>
            <button type="button" onClick={handleLogout} className="btn-secondary">
              Sign out
            </button>
          </div>
        </div>
      </section>

      <div className="container-eco pt-4">
        <div className="-ml-3">
          <AccountNav />
        </div>
      </div>
      <div className="container-eco py-8 md:py-12">
        <div role="group" aria-label="What to show" className="mb-6 flex gap-6 border-b-2 border-dashed border-[var(--color-border-hover)]">
          {(
            [
              ["history", "Products you saw"],
              ["materials", "Their materials"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={`min-h-[48px] border-b-4 text-lg font-bold ${
                tab === key
                  ? "border-[var(--color-primary)]"
                  : "border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {history.length === 0 ? (
          <EmptyNotice title="You have not opened a product yet">
            <p>The ones you open in this browser show up here.</p>
            <a href="/products" className="btn-primary">
              See the products
            </a>
          </EmptyNotice>
        ) : tab === "history" ? (
          <Visited history={history} />
        ) : (
          <Materials history={history} />
        )}
      </div>
    </main>
  );
}
