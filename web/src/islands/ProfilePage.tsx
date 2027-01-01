// Profile (specs 017 and 018). Route: "/profile", signed-in users only. Personal data, the products
// visited in this browser and the materials they are made of (REQ-PERF-05, REQ-PERF-06).
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchSession, endClientSession } from "@/lib/hooks/session";
import type { GetUserResponse, User } from "@/types/api";
import { readHistory, type HistoryItem } from "./parts/history";
import Icon from "./parts/Icon";
import { EmptyNotice } from "./parts/Notice";
import EditProfileDialog from "./parts/profile/EditProfileDialog";
import { Materials, Visited } from "./parts/profile/History";
import { AccountNav } from "./parts/store/ui";

const ACCOUNT_TYPES: Record<string, string> = {
  CUSTOMER: "Customer",
  BRAND: "Partner brand",
  ADMIN: "Administrator",
};

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"history" | "materials">("history");

  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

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
        setUser(((await res.json()) as GetUserResponse).user);
      } catch {
        setError("Could not load the profile.");
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, [router]);

  function handleSaved(updated: User) {
    setUser(updated);
    setEditing(false);
    setSaved(true);
  }

  // The confirmation leaves the screen on its own.
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 3500);
    return () => clearTimeout(timer);
  }, [saved]);

  async function handleLogout() {
    if (!confirm("Do you really want to sign out?")) return;
    await endClientSession();
    router.push("/sign-in");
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
      {saved && (
        <p
          role="status"
          className="fixed left-1/2 top-[calc(var(--spacing-header)+12px)] z-50 flex -translate-x-1/2 items-center gap-2 rounded-[6px] bg-[#35102f] px-5 py-3 font-bold text-white"
        >
          <Icon name="check" /> Profile updated successfully!
        </p>
      )}
      {editing && <EditProfileDialog user={user} onSaved={handleSaved} onClose={() => setEditing(false)} />}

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
