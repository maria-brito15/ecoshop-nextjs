// Made-up addresses (REQ-SHOP-05). Postal codes that start with 00000 do not exist in Brazil,
// and neither do the city and the state "EX", so nobody lives at a generated address.
import { randomInt } from "node:crypto";

const pick = <T,>(list: readonly T[]): T => list[randomInt(list.length)];

const FIRST = ["Alma", "Basil", "Clover", "Dune", "Fern", "Hazel", "Indigo", "Juniper", "Olive", "Sage"];
const LAST = ["Bamboo", "Cork", "Cotton", "Flax", "Hemp", "Jute", "Linen", "Sisal"];
const STREETS = ["Raw Cotton Street", "Care Label Road", "Linen Avenue", "Bamboo Lane", "Needle Street", "Cork Alley"];
const DISTRICTS = ["Offcut Village", "Fiber Gardens", "Loom Quarter", "Thimble Hill"];

export function fakeAddress() {
  return {
    recipient: `${pick(FIRST)} ${pick(LAST)}`,
    street: pick(STREETS),
    number: String(randomInt(1, 2000)),
    district: pick(DISTRICTS),
    city: "Sample City",
    state: "EX",
    zip: `00000-${String(randomInt(1000)).padStart(3, "0")}`,
  };
}
