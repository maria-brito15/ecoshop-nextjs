// Education page (specs 017 and 018). Route: "/education". What to do with each material after use,
// four short articles, a quiz and the basics. The figures of the earlier articles were
// removed because they had no source (Constitution, Art. XI).
import { useState } from "react";
import Link from "next/link";
import { useScrollReveal } from "./motion/useScrollReveal";
import Icon from "./parts/Icon";
import Quiz from "./parts/Quiz";
import { t } from "../i18n";

const MATERIALS = [
  {
    title: "Plastic",
    swatch: "plastic",
    bin: "Red bin",
    tips: ["Rinse the package", "Take off the paper label", "Crush it so it takes less space"],
  },
  {
    title: "Paper",
    swatch: "paper",
    bin: "Blue bin",
    tips: ["Keep it dry and free of grease", "Flatten the boxes", "Leave napkins and toilet paper out"],
  },
  {
    title: "Glass",
    swatch: "glass",
    bin: "Green bin",
    tips: ["Take off the metal lid and recycle it apart", "Wrap broken pieces and mark the package", "Don’t mix it with other materials"],
  },
  {
    title: "Metal",
    swatch: "metal",
    bin: "Yellow bin",
    tips: ["Clean off the food", "Crush the cans", "Empty aerosol cans before you recycle them"],
  },
  {
    title: "Organic",
    swatch: "coffee",
    bin: "Brown bin, where there is one",
    tips: ["Turn food scraps into compost", "Use peels and coffee grounds in the garden", "Keep plastic and paper out"],
  },
  {
    title: "Special",
    swatch: "blank",
    bin: "Never in the common bins",
    tips: [
      "Take batteries to a collection point",
      "Take old medicine to a pharmacy",
      "Return electronics to a shop or the maker",
      "Keep cooking oil in a bottle, never down the sink",
    ],
  },
] as const;

const ARTICLES = [
  {
    title: "Why sorting your waste matters",
    summary: "Sorted waste is worth something. Mixed waste goes to the landfill.",
    body: [
      "Recycling starts in the kitchen. When dry waste arrives clean and apart from food scraps, the waste picker cooperatives can sell it, and less of it ends up in a landfill.",
      "Landfills fill up, and the organic matter inside them releases methane, a strong greenhouse gas. Every bag that goes elsewhere helps with both.",
      "Start with two bins: dry (plastic, paper, metal and glass) and wet (food scraps). If your city collects each type on its own, split the dry bin further.",
    ],
  },
  {
    title: "Using less water at home",
    summary: "Small habits at the tap and in the shower add up over a month.",
    body: [
      "Turn the tap off while you brush your teeth or soap the dishes. Take two minutes off your shower.",
      "Then look at the fittings. An aerator lowers the flow of a tap and you barely notice it. A dual-flush toilet uses a full tank only when it has to.",
      "Water from the washing machine can clean the yard.",
    ],
  },
  {
    title: "Saving energy without the cold shower",
    summary: "LED bulbs, fewer devices on standby and a look at the label before you buy.",
    body: [
      "LED bulbs use much less energy than incandescent ones and last far longer.",
      "A television on standby still uses power. A power strip with a switch turns several devices off at once.",
      "In Brazil, the Procel seal shows how efficient an appliance is. Compare it before you buy a fridge or an air conditioner.",
    ],
  },
  {
    title: "Three questions before you buy",
    summary: "Do I need it? Will it last? Where does it go afterwards?",
    body: [
      "A product has a life before and after you own it: the raw material, the factory, the trip, the use and the disposal.",
      "Ask whether you need it now, whether there is one that lasts longer, and what happens when you are done with it.",
      "Repair first and buy second-hand when you can. When you buy new, read the material and the certificates on the label.",
    ],
  },
] as const;

const BASICS = [
  { term: "Producers", text: "Plants and algae. They make their own food from sunlight." },
  { term: "Consumers", text: "Animals. They feed on other living things." },
  { term: "Decomposers", text: "Fungi and bacteria. They return nutrients to the soil." },
  { term: "Sustainability", text: "Meeting today’s needs without taking away what future generations will need. It has an environmental, a social and an economic side." },
] as const;

function MaterialGuide() {
  const [selected, setSelected] = useState<(typeof MATERIALS)[number]>(MATERIALS[0]);
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {MATERIALS.map((m) => {
          const active = m.title === selected.title;
          return (
            <button
              key={m.title}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(m)}
              className={`overflow-hidden rounded-[20px] border-[3px] text-left ${
                active ? "border-[var(--color-text-primary)]" : "border-transparent"
              }`}
            >
              <span className={`swatch-${m.swatch} block h-24 md:h-32`} />
              <span
                className={`flex min-h-[48px] items-center justify-between px-3 text-lg font-extrabold ${
                  active ? "bg-[#0f3d26] text-white" : "bg-[var(--color-bg-surface-hover)]"
                }`}
              >
                {t(m.title)}
                {active && <Icon name="check" size={18} />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="tag !h-auto border-2 border-[var(--color-border)] [--tag-ring:#0f3d26]" aria-live="polite">
        <div className={`tag-top swatch-${selected.swatch} !h-24`} />
        <div className="tag-body !p-6">
          <h3 className="text-4xl">{t(selected.title)}</h3>
          <p className="text-lg text-[var(--color-text-secondary)]">{t(selected.bin)}</p>
          <ul className="stitch mt-4 flex flex-col gap-3 pt-5">
            {selected.tips.map((tip) => (
              <li key={tip} className="flex gap-3">
                <Icon name="check" className="mt-0.5 text-[var(--color-link)]" />
                {t(tip)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function EducationPage() {
  useScrollReveal();

  return (
    <main>
      <section className="band">
        <div className="container-eco pb-16 pt-10 md:pb-20 md:pt-16">
          <h1 className="headline">{t("Know where it goes.")}</h1>
          <p className="mt-6 max-w-[34em] text-xl">
            {t("Understand how your choices impact the planet, starting with what happens to a material after you use it.")}
          </p>
        </div>
      </section>

      <section className="container-eco py-16 md:py-20">
        <h2 className="section-title mb-8">{t("What are you holding?")}</h2>
        <MaterialGuide />
      </section>

      <section className="container-eco pb-16 md:pb-20">
        <h2 className="section-title mb-6">{t("Short reads")}</h2>
        {ARTICLES.map((article) => (
          <details key={article.title} className="group stitch border-[var(--color-border-hover)]">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
              <span>
                <span className="block text-2xl font-extrabold tracking-[-0.02em] group-hover:text-[var(--color-link)]">
                  {t(article.title)}
                </span>
                <span className="text-[var(--color-text-secondary)]">{t(article.summary)}</span>
              </span>
              <Icon name="chevron" size={26} className="mt-1 transition-transform group-open:rotate-180" />
            </summary>
            <div className="max-w-[40em] space-y-4 pb-8 text-lg">
              {article.body.map((p) => (
                <p key={p}>{t(p)}</p>
              ))}
            </div>
          </details>
        ))}
      </section>

      <section className="deep on-deep">
        <div className="container-eco py-16 md:py-20">
          <h2 className="section-title mb-8">{t("Five questions")}</h2>
          <Quiz />
        </div>
      </section>

      <section className="container-eco py-16 md:py-20">
        <div className="animate-on-scroll">
          <h2 className="section-title mb-6">{t("The words behind it")}</h2>
          <dl>
            {BASICS.map((b) => (
              <div
                key={b.term}
                className="stitch grid gap-x-8 border-[var(--color-border-hover)] py-4 md:grid-cols-[16rem_1fr]"
              >
                <dt className="text-xl font-extrabold">{t(b.term)}</dt>
                <dd className="max-w-[40em] text-lg text-[var(--color-text-secondary)]">{t(b.text)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Link href="/products" className="btn-primary mt-10">
          {t("See the products")}
        </Link>
      </section>
    </main>
  );
}
