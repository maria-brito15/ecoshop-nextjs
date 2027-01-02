// Landscape of the home page: one plant for each habit the visitor chose (REQ-CONT-10).
import type { ReactElement } from "react";
import type { HabitId } from "./habits";

const STEM = "#0f5f2e";
const LEAF = "#2f9e44";
const LIME = "#b8e986";

const Leaves = ({ y }: { y: number }) => (
  <>
    <path d={`M0 ${y}c-16-2-26-12-28-26 16 0 27 9 28 26z`} fill={LEAF} />
    <path d={`M0 ${y - 16}c15-2 24-11 26-24-15 0-25 8-26 24z`} fill={LEAF} />
  </>
);
const around = (count: number, draw: (angle: number) => ReactElement) => Array.from({ length: count }, (_, i) => draw((360 / count) * i));

/** Drawn with the root at 0,0. */
const PLANTS: Record<HabitId, ReactElement> = {
  // Sunflower
  bottle: (
    <>
      <path d="M0 0V-150" stroke={STEM} strokeWidth="8" strokeLinecap="round" />
      <Leaves y={-30} />
      <g transform="translate(0 -168)">
        {around(12, (a) => (
          <ellipse key={a} cy="-34" rx="10" ry="20" fill="#ffc83d" transform={`rotate(${a})`} />
        ))}
        <circle r="23" fill="#6b3e1d" />
        <circle r="13" fill="#8a5429" />
      </g>
    </>
  ),
  // Tulips
  label: (
    <>
      {[[-26, -84], [0, -112], [26, -90]].map(([x, y]) => (
        <g key={x}>
          <path d={`M0 0Q${x / 3} ${y / 2} ${x} ${y}`} stroke={STEM} strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d={`M${x - 15} ${y - 26}l8 10 7-15 7 15 8-10v18a15 15 0 0 1-30 0z`} fill="#ff8a66" />
        </g>
      ))}
      <path d="M0 0c-22-6-34-26-34-50 20 8 32 26 34 50zM0 0c20-6 32-24 34-46-20 6-32 22-34 46z" fill={LEAF} />
    </>
  ),
  // Round tree
  repair: (
    <>
      <path d="M0 0V-110M0-58l-26-26M0-74l24-22" stroke="#7a4a22" strokeWidth="13" strokeLinecap="round" />
      <circle cx="-34" cy="-122" r="42" fill={LEAF} />
      <circle cx="36" cy="-124" r="44" fill="#279140" />
      <circle cy="-162" r="52" fill="#46b457" />
      {[[-40, -128], [12, -176], [44, -116], [-10, -136]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="8" fill="#ff8a66" />
      ))}
    </>
  ),
  // Berry bush
  sort: (
    <>
      <ellipse cx="-30" cy="-26" rx="38" ry="34" fill="#279140" />
      <ellipse cx="32" cy="-28" rx="40" ry="36" fill={LEAF} />
      <ellipse cy="-46" rx="42" ry="42" fill="#46b457" />
      {[[-34, -32], [-8, -60], [20, -44], [40, -24], [2, -24]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="7" fill="#7b4bd1" />
      ))}
    </>
  ),
  // Daisies
  bag: (
    <>
      {[[-30, -70], [4, -104], [34, -76]].map(([x, y]) => (
        <g key={x}>
          <path d={`M0 0Q${x / 4} ${y / 2} ${x} ${y}`} stroke={STEM} strokeWidth="5" fill="none" strokeLinecap="round" />
          <g transform={`translate(${x} ${y})`}>
            {around(8, (a) => (
              <ellipse key={a} cy="-14" rx="6.500" ry="11" fill="#ffffff" transform={`rotate(${a})`} />
            ))}
            <circle r="8" fill="#ffc83d" />
          </g>
        </g>
      ))}
    </>
  ),
  // Pine
  used: (
    <>
      <path d="M0 0V-40" stroke="#7a4a22" strokeWidth="14" strokeLinecap="round" />
      <path d="M-58-32 0-112 58-32z" fill="#136a37" />
      <path d="M-46-80 0-152 46-80z" fill="#1b8043" />
      <path d="M-33-126 0-186 33-126z" fill="#279140" />
    </>
  ),
};

type Places = Record<HabitId, { x: number; y: number; scale: number }>;

const PLACES: Places = {
  repair: { x: 230, y: 262, scale: 0.95 },
  bottle: { x: 470, y: 292, scale: 1 },
  sort: { x: 660, y: 300, scale: 1.05 },
  label: { x: 850, y: 296, scale: 1.1 },
  used: { x: 1040, y: 250, scale: 1 },
  bag: { x: 1190, y: 280, scale: 1.15 },
};

/** Small screens only show the middle of the drawing, so the plants stand closer together. */
const CLOSE_PLACES: Places = {
  repair: { x: 510, y: 268, scale: 0.8 },
  bottle: { x: 600, y: 306, scale: 0.75 },
  sort: { x: 690, y: 322, scale: 0.75 },
  label: { x: 780, y: 308, scale: 0.85 },
  used: { x: 862, y: 272, scale: 0.8 },
  bag: { x: 940, y: 310, scale: 0.85 },
};

const GRASS = [90, 180, 350, 560, 760, 950, 1120, 1300, 1390];

export default function Garden({ planted, close = false, className = "" }: { planted: HabitId[]; close?: boolean; className?: string }) {
  const places = close ? CLOSE_PLACES : PLACES;
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice" className={`block w-full overflow-visible ${className}`}>
      <circle cx="1200" cy="92" r="62" fill="var(--color-sun)" />
      <path d="M0 210Q260 90 560 190T1080 160T1440 190V400H0z" fill="var(--color-hill-3)" />
      <path d="M0 270Q300 170 640 260T1180 205Q1330 196 1440 250V400H0z" fill="var(--color-hill-2)" />
      {/* Far plants stand behind the near hill. */}
      {(["repair", "used"] as const).map((id) => planted.includes(id) && <Plant key={id} id={id} place={places[id]} />)}
      <path d="M0 330Q360 250 760 300T1440 290V400H0z" fill="var(--color-hill-1)" />
      {GRASS.map((x, i) => (
        <path
          key={x}
          d={`M${x} ${352 + (i % 3) * 12}q-3-16-13-22M${x} ${352 + (i % 3) * 12}v-28M${x} ${352 + (i % 3) * 12}q3-16 13-22`}
          stroke={LIME}
          strokeOpacity="0.55"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      ))}
      {(["bottle", "sort", "label", "bag"] as const).map((id) => planted.includes(id) && <Plant key={id} id={id} place={places[id]} />)}
    </svg>
  );
}

function Plant({ id, place: { x, y, scale } }: { id: HabitId; place: Places[HabitId] }) {
  const near = id === "repair" || id === "used" ? 30 : 44;
  return (
    <g transform={`translate(${x} ${y + near}) scale(${scale})`}>
      <g className="plant">
        <g className="sway">{PLANTS[id]}</g>
      </g>
    </g>
  );
}
