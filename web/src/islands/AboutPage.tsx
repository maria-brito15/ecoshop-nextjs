// About page (specs 017 and 018). Route: "/about". Where EcoShop came from, who made it and how
// it is built today.
import Link from "next/link";
import { useScrollReveal } from "./motion/useScrollReveal";
import { t } from "../i18n";

const TEAM = [
  {
    name: "Maria Eduarda Brito",
    linkedin: "https://www.linkedin.com/in/maria-eduarda-brito-a18064358/",
    github: "https://github.com/maria-brito15",
  },
  {
    name: "Fernando Mucci",
    linkedin: "https://www.linkedin.com/in/fernando-mucci-067a40384/",
    github: "https://github.com/fernandomucci",
  },
  {
    name: "Luisa Campanha",
    linkedin: "https://www.linkedin.com/in/luisa-campanha-b54700364/",
    github: "https://github.com/LuisaCampanhaH",
  },
  {
    name: "Julia Ceribeli",
    linkedin: "https://www.linkedin.com/in/juliaceribeli/",
    github: "https://github.com/juliaceribeli",
  },
] as const;

const SPRINTS = [
  { title: "Vision and database", text: "The problem, the audience and the PostgreSQL model." },
  { title: "Requirements and screens", text: "Thirteen functional requirements and a prototype of every screen." },
  { title: "Back end and AI", text: "A REST API in Java with Spark, Azure Custom Vision and Gemini." },
  { title: "Delivery", text: "Final documentation, deploy on Render and the finalist place." },
] as const;

const COMPARISON = [
  ["Made by", "A team of four", "One person"],
  ["Interface", "HTML, CSS and plain JavaScript", "Astro with React islands"],
  ["API", "Java with Spark Framework", "Next.js with TypeScript"],
  ["Data", "PostgreSQL with handwritten DAOs", "PostgreSQL with Prisma, plus Redis"],
  ["Session", "BCrypt passwords", "Short access token and a session that can be revoked"],
  ["AI", "Azure Custom Vision and Gemini", "The same two, with time limits and fallbacks"],
  ["Delivery", "Render", "Docker images built and checked by GitHub Actions"],
] as const;

const LINKEDIN =
  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";
const GITHUB =
  "M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z";

function Social({ href, label, path }: { href: string; label: string; path: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="grid h-11 w-11 place-items-center rounded-[14px] hover:bg-[var(--color-band)]"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
        <path d={path} />
      </svg>
    </a>
  );
}

export default function AboutPage() {
  useScrollReveal();

  return (
    <main>
      <section className="band">
        <div className="container-eco pb-16 pt-10 md:pb-20 md:pt-16">
          <h1 className="headline">{t("About EcoShop")}</h1>
          <p className="mt-6 max-w-[34em] text-xl">
            {t("Academic project, finalist among the best works of its semester at PUC Minas. A team built it in Java. Later one of them rebuilt it from scratch.")}
          </p>
        </div>
      </section>

      <section className="container-eco grid gap-x-16 gap-y-10 py-16 md:py-20 lg:grid-cols-2">
        <div className="animate-on-scroll">
          <h2 className="section-title">{t("Why it exists")}</h2>
          <p className="mt-5 max-w-[34em] text-xl">
            {t("People who want to buy better struggle to compare products. A package can say “eco” on the front and keep what it is made of in small type on the back.")}
          </p>
          <p className="mt-4 max-w-[36em] text-[var(--color-text-secondary)]">
            {t("EcoShop turns the label around. The material comes first, followed by the maker and the certificates, each with the body that issued it. The project relates to two UN goals: climate action (SDG 13) and life on land (SDG 15).")}
          </p>
        </div>
        <figure className="animate-on-scroll">
          <img
            src="/evento.png"
            alt={t("Stage of the PUC Minas awards for the best course projects")}
            className="w-full rounded-[28px]"
          />
          <figcaption className="mt-3 text-[var(--color-text-secondary)]">
            {t("Awards for the best course projects, PUC Minas, second semester of 2025. EcoShop was a finalist.")}
          </figcaption>
        </figure>
      </section>

      <section className="deep on-deep">
        <div className="container-eco py-16 md:py-20">
          <h2 className="section-title mb-8">{t("Four sprints")}</h2>
          <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {SPRINTS.map((sprint, i) => (
              <li key={sprint.title} className="stitch border-[#c8ee8f] pt-4">
                <h3 className="text-2xl">
                  {i + 1}. {t(sprint.title)}
                </h3>
                <p className="mt-2 text-[#d3ebc4]">{t(sprint.text)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-eco py-16 md:py-20">
        <h2 className="section-title mb-8">{t("Then and now")}</h2>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("Comparison of the two versions")}>
          <table className="w-full min-w-[40rem] border-collapse text-left">
            <thead>
              <tr className="text-xl">
                <td className="w-32" />
                <th scope="col" className="py-3 pr-6 font-extrabold">
                  {t("2025, original")}
                </th>
                <th scope="col" className="bg-[var(--color-band)] px-5 py-3 font-extrabold">
                  {t("Today")}
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map(([topic, before, after]) => (
                <tr key={topic} className="stitch border-[var(--color-border-hover)]">
                  <th scope="row" className="py-4 pr-5 align-top font-bold">
                    {t(topic)}
                  </th>
                  <td className="py-4 pr-6 align-top text-[var(--color-text-secondary)]">{t(before)}</td>
                  <td className="bg-[var(--color-band)] px-5 py-4 align-top font-semibold">{t(after)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="container-eco pb-16 md:pb-20">
        <h2 className="section-title mb-6">{t("The original team")}</h2>
        <ul className="grid gap-x-12 md:grid-cols-2">
          {TEAM.map((member) => (
            <li
              key={member.name}
              className="stitch flex items-center justify-between gap-4 border-[var(--color-border-hover)] py-3"
            >
              <span className="text-xl font-extrabold tracking-[-0.02em]">{member.name}</span>
              <span className="flex">
                <Social href={member.linkedin} label={t("{name} on LinkedIn", { name: member.name })} path={LINKEDIN} />
                <Social href={member.github} label={t("{name} on GitHub", { name: member.name })} path={GITHUB} />
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[var(--color-text-secondary)]">
          {t("Advisors: Prof. Amália Soares Vieira de Vasconcelos and Prof. Rommel Vieira Carneiro.")}
        </p>
      </section>

      <section className="band">
        <div className="container-eco flex flex-wrap items-center justify-between gap-x-12 gap-y-6 py-14">
          <h2 className="section-title">{t("See how a label reads")}</h2>
          <Link href="/products" className="btn-primary">
            {t("See the products")}
          </Link>
        </div>
      </section>
    </main>
  );
}
