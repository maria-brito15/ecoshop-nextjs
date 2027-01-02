// Account (spec 022). Route: "/profile", signed-in users only: personal data, access, notices,
// language, and the products and materials seen in this browser (REQ-PERF-05, REQ-PERF-06).
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { fetchSession, endClientSession } from "@/lib/hooks/session";
import type { GetUserResponse, User } from "@/types/api";
import { locale, t } from "../i18n";
import { readHistory, type HistoryItem } from "./parts/history";
import Icon, { type IconName } from "./parts/Icon";
import { EmptyNotice } from "./parts/Notice";
import { EmailDialog, PasswordDialog, PersonalDialog, type DialogProps } from "./parts/profile/dialogs";
import { Materials, Visited } from "./parts/profile/History";
import { LanguageChoice, NotificationChoices } from "./parts/profile/Settings";
import { Loading, StorePage } from "./parts/store/ui";

const ACCOUNT_TYPES: Record<string, string> = {
  CUSTOMER: "Customer",
  BRAND: "Partner brand",
  ADMIN: "Administrator",
};

function Card({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <section className="panel p-6 md:p-7">
      <h2 className="mb-3 flex items-center gap-3 text-2xl">
        <Icon name={icon} size={24} className="text-[var(--color-link)]" /> {t(title)}
      </h2>
      {children}
    </section>
  );
}

function Row({ label, value, onChange, action }: { label: string; value: string; onChange?: () => void; action?: string }) {
  return (
    <div className="stitch flex items-center gap-4 border-[var(--color-border)] py-3 first-of-type:border-t-0">
      <dl className="min-w-0 flex-1">
        <dt className="text-[var(--color-text-secondary)]">{t(label)}</dt>
        <dd className="break-words text-lg font-bold">{value}</dd>
      </dl>
      {onChange && (
        <button type="button" onClick={onChange} aria-label={t(action)} className="inline-link min-h-[44px]">
          {t("Change")}
        </button>
      )}
    </div>
  );
}

function Activity() {
  // Read after mount: the history lives in this browser only.
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [tab, setTab] = useState<"history" | "materials">("history");
  useEffect(() => setHistory(readHistory()), []);

  if (history.length === 0) {
    return (
      <EmptyNotice title="You have not opened a product yet">
        <p>{t("The ones you open in this browser show up here.")}</p>
        <a href="/products" className="btn-primary">
          {t("See the products")}
        </a>
      </EmptyNotice>
    );
  }
  return (
    <>
      <div role="group" aria-label={t("What to show")} className="mb-6 flex gap-6 border-b-2 border-dashed border-[var(--color-border-hover)]">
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
              tab === key ? "border-[var(--color-primary)]" : "border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>
      {tab === "history" ? <Visited history={history} /> : <Materials history={history} />}
    </>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [failed, setFailed] = useState(false);
  const [OpenDialog, setOpenDialog] = useState<ComponentType<DialogProps> | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void (async () => {
      const session = await fetchSession();
      if (!session) return router.push("/sign-in");
      const res = await fetch(`/api/users/${session.id}`, { credentials: "include" });
      if (!res.ok) throw new Error("profile");
      setUser(((await res.json()) as GetUserResponse).user);
    })().catch(() => setFailed(true));
  }, [router]);

  // The confirmation leaves the screen on its own.
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 3500);
    return () => clearTimeout(timer);
  }, [saved]);

  async function signOut() {
    if (!confirm(t("Do you really want to sign out?"))) return;
    await endClientSession();
    router.push("/sign-in");
  }

  if (failed || !user) {
    return (
      <StorePage title={t("My account")} account>
        {failed ? (
          <EmptyNotice title="Your account did not load">
            <button type="button" onClick={() => window.location.reload()} className="btn-primary">
              {t("Try again")}
            </button>
          </EmptyNotice>
        ) : (
          <Loading what={t("your account")} />
        )}
      </StorePage>
    );
  }

  const memberSince = new Date(user.createdAt).toLocaleDateString(locale(), { year: "numeric", month: "long" });
  const open = (dialog: ComponentType<DialogProps>) => () => setOpenDialog(() => dialog);

  return (
    <StorePage title={user.name} lead={t("{type}, here since {date}", { type: t(ACCOUNT_TYPES[user.type] ?? user.type), date: memberSince })} account>
      {saved && (
        <p
          role="status"
          className="fixed left-1/2 top-[calc(var(--spacing-header)+12px)] z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#0f3d26] px-5 py-3 font-bold text-white"
        >
          <Icon name="check" /> {t("Changes saved")}
        </p>
      )}
      {OpenDialog && (
        <OpenDialog
          user={user}
          onSaved={(updated) => {
            setUser(updated);
            setOpenDialog(null);
            setSaved(true);
          }}
          onClose={() => setOpenDialog(null)}
        />
      )}

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card icon="user" title="Personal data">
          <Row label="Full name" value={user.name} onChange={open(PersonalDialog)} action="Change name" />
          <Row label="Phone" value={user.phone || t("Not informed")} onChange={open(PersonalDialog)} action="Change phone" />
        </Card>
        <Card icon="lock" title="Access">
          <Row label="Email" value={user.email} onChange={open(EmailDialog)} action="Change email" />
          <Row label="Password" value="••••••••" onChange={open(PasswordDialog)} action="Change password" />
        </Card>
        <Card icon="bell" title="What to tell me">
          <NotificationChoices />
          <a href="/notifications" className="inline-link inline-flex min-h-[44px] items-center">
            {t("See my notifications")}
          </a>
        </Card>
        <Card icon="sprout" title="Language and session">
          <LanguageChoice />
          <button type="button" onClick={signOut} className="btn-secondary mt-6">
            <Icon name="exit" size={18} /> {t("Sign out")}
          </button>
        </Card>
      </div>

      <section className="pt-14">
        <h2 className="section-title mb-6">{t("What caught your eye")}</h2>
        <Activity />
      </section>
    </StorePage>
  );
}
