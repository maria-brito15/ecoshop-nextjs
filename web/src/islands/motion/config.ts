// Side-effect module (spec 017, REQ-CONT-07): with the OS "reduce motion" setting on,
// every motion animation in the islands jumps to its end state.
import { MotionGlobalConfig } from "motion/react";

if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  MotionGlobalConfig.skipAnimations = true;
}
