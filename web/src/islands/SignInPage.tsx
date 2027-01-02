// Sign-in and registration (specs 017 and 018). Route: "/sign-in". After signing in it returns to
// the `next` path. A brand registration stays pending until an administrator approves it.
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLogin, useRegistration } from "@/lib/hooks/useAuth";
import { localPathOrRoot } from "@/lib/http/next-url";
import { fetchSession } from "@/lib/hooks/session";
import type { LoginBody, RegistrationBody } from "@/types/api";
import { ErrorNotice } from "./parts/Notice";
import { t } from "../i18n";

type Mode = "login" | "register";

type Form = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  isLoja: boolean;
  brandName: string;
};

function TextField({ id, label, hint, ...input }: React.ComponentProps<"input"> & { id: string; label: string; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-bold">
        {label} {hint && <span className="font-normal text-[var(--color-text-secondary)]">({hint})</span>}
      </label>
      <input id={id} name={id} className="field" {...input} />
    </div>
  );
}

export default function AuthPage() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("login");
  const [form, setForm] = useState<Form>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    isLoja: false,
    brandName: "",
  });

  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [pendingBrandMessage, setPendingBrandMessage] = useState(false);

  const login = useLogin();
  const record = useRegistration();

  const hook = mode === "login" ? login : record;
  // The API answers the same to any sign-in it refuses; here it can only mean this.
  const error = passwordError || (hook.error === "Not authorized" ? t("Wrong email or password") : hook.error);
  const loading = hook.loading;

  // Redirect if the user is already signed in
  useEffect(() => {
    fetchSession().then((user) => {
      if (user) router.replace("/");
    });
  }, [router]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (name === "confirmPassword" || name === "password") setPasswordError(null);
  }

  /**
   * Applies the phone mask in the format (XX) XXXXX-XXXX
   */
  function maskPhone(value: string) {
    let v = value.replace(/\D/g, "").slice(0, 11);

    if (v.length > 2) v = `(${v.slice(0, 2)}) ${v.slice(2)}`;
    if (v.length > 9) v = `${v.slice(0, 9)}-${v.slice(9)}`;

    return v;
  }

  function handlePhoneChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, phone: maskPhone(e.target.value) }));
  }

  function toggleMode(fresh: Mode) {
    setMode(fresh);
    setForm({
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      phone: "",
      isLoja: false,
      brandName: "",
    });
    setPasswordError(null);
    setPendingBrandMessage(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);

    const nextUrl =
      typeof window !== "undefined"
        ? localPathOrRoot(
            new URLSearchParams(window.location.search).get("next"),
          )
        : "/";

    if (mode === "login") {
      const body: LoginBody = { email: form.email, password: form.password };
      const data = await login.execute("/api/auth", body);
      if (data) router.push(nextUrl);
    } else {
      // Registration validations
      if (form.password !== form.confirmPassword) {
        setPasswordError(t("Passwords do not match."));
        return;
      }
      if (form.password.length < 8) {
        setPasswordError(t("Password must have at least 8 characters."));
        return;
      }
      if (form.isLoja && !form.brandName.trim()) {
        setPasswordError(t("Enter the brand name."));
        return;
      }

      const body: RegistrationBody = {
        name: form.name,
        email: form.email,
        password: form.password,
        ...(form.phone ? { phone: form.phone } : {}),
        ...(form.isLoja
          ? { type: "BRAND" as const, brandName: form.brandName.trim() }
          : {}),
      };

      const data = await record.execute("/api/users", body);
      if (!data) return;
      if (data.pendingBrand) {
        setPendingBrandMessage(true);
        return;
      }
      router.push("/");
    }
  }

  return (
    <main className="band min-h-[calc(100vh-var(--spacing-header))]">
      <div className="container-eco grid items-start gap-x-16 gap-y-8 pb-16 pt-8 md:pt-14 lg:grid-cols-[1fr_30rem]">
        <div className="lg:pt-10">
          <h1 className="headline">{mode === "login" ? t("Welcome back") : t("Join EcoShop")}</h1>
          <p className="mt-5 max-w-[28em] text-xl">
            {t("With an account you can scan materials with EcoScan, ask the sustainability chat and keep your profile.")}
          </p>
        </div>

        <div className="rounded-[28px] bg-[var(--color-bg-surface)] p-6 sm:p-9">
          <div role="group" aria-label={t("Sign in or create an account")} className="mb-7 grid grid-cols-2 border-b-2 border-dashed border-[var(--color-border-hover)]">
            {(["login", "register"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => toggleMode(m)}
                className={`min-h-[48px] border-b-4 text-lg font-bold ${
                  mode === m
                    ? "border-[var(--color-primary)]"
                    : "border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {m === "login" ? t("Sign in") : t("Create account")}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-5">
              <ErrorNotice title={t("Check this and try again")}>{error}</ErrorNotice>
            </div>
          )}

          {pendingBrandMessage ? (
            <p role="status" className="text-lg">
              {t("Your brand is waiting for an administrator to approve it. Until then you have a customer account, and you are already signed in.")} <a href="/products" className="inline-link">{t("See the products")}</a>
            </p>
          ) : (
            <form onSubmit={handleSubmit} key={mode} className="flex flex-col gap-5">
              {mode === "register" && (
                <TextField id="name" label={t("Full name")} type="text" autoComplete="name" value={form.name} onChange={handleChange} required />
              )}
              <TextField id="email" label={t("Email")} type="email" autoComplete="email" value={form.email} onChange={handleChange} required />
              {mode === "register" && (
                <TextField
                  id="phone"
                  label={t("Phone")}
                  hint={t("optional")}
                  type="tel"
                  autoComplete="tel-national"
                  placeholder="(00) 00000-0000"
                  value={form.phone}
                  onChange={handlePhoneChange}
                />
              )}
              <TextField
                id="password"
                label={t("Password")}
                hint={mode === "register" ? t("at least 8 characters") : undefined}
                type="password"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                minLength={mode === "register" ? 8 : undefined}
                value={form.password}
                onChange={handleChange}
                required
              />
              {mode === "register" && (
                <>
                  <TextField
                    id="confirmPassword"
                    label={t("Repeat the password")}
                    type="password"
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                  <div className="stitch border-[var(--color-border-hover)] pt-4">
                    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 font-bold">
                      <input
                        type="checkbox"
                        name="isLoja"
                        checked={form.isLoja}
                        onChange={handleChange}
                        className="h-6 w-6 accent-[var(--color-primary)]"
                      />
                      {t("I represent a brand")}
                    </label>
                    <p className="text-[var(--color-text-secondary)]">
                      {t("An administrator has to approve the brand before you can manage its products.")}
                    </p>
                    {form.isLoja && (
                      <div className="mt-4">
                        <TextField id="brandName" label={t("Brand name")} type="text" autoComplete="organization" value={form.brandName} onChange={handleChange} required />
                      </div>
                    )}
                  </div>
                </>
              )}
              <button type="submit" disabled={loading} className="btn-primary mt-1 w-full text-lg">
                {loading ? t("Please wait") : mode === "login" ? t("Sign in") : t("Create account")}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
