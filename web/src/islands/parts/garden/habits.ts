// Habits a visitor can plant on the home page (REQ-CONT-10). They stay in this browser only and
// make no claim about impact: the garden counts choices, not kilograms.
import { useEffect, useState } from "react";

export const HABITS = [
  { id: "bottle", text: "Carry my own bottle" },
  { id: "label", text: "Read the label before I buy" },
  { id: "repair", text: "Repair one thing" },
  { id: "sort", text: "Rinse and sort my recycling" },
  { id: "bag", text: "Take a bag to the shop" },
  { id: "used", text: "Buy one thing second-hand" },
] as const;

export type HabitId = (typeof HABITS)[number]["id"];

const KEY = "ecoshop_habits";

function read(): HabitId[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? HABITS.map((h) => h.id).filter((id) => saved.includes(id)) : [];
  } catch {
    return [];
  }
}

export function useHabits() {
  const [planted, setPlanted] = useState<HabitId[]>([]);
  useEffect(() => setPlanted(read()), []);

  function toggle(id: HabitId) {
    const next = planted.includes(id) ? planted.filter((p) => p !== id) : [...planted, id];
    setPlanted(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage blocked: the garden lasts until the page closes.
    }
  }
  return { planted, toggle };
}
