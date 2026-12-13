// Scroll-in animation for ".animate-on-scroll" elements, driven by motion (spec 017,
// REQ-CONT-07). Replaces the per-page IntersectionObserver hooks. Siblings get a
// small stagger. With "reduce motion" on, elements are shown without animation.
import "./config";
import { useEffect, type DependencyList } from "react";
import { animate, inView } from "motion";

const EASE = [0.22, 1, 0.36, 1] as const;

export function useScrollReveal(deps: DependencyList = []) {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const els = Array.from(document.querySelectorAll<HTMLElement>(".animate-on-scroll"));
    if (reduce) {
      els.forEach((el) => el.classList.add("visible"));
      return;
    }
    const stops = els.map((el) => {
      el.classList.remove("visible");
      const siblings = el.parentElement ? Array.from(el.parentElement.children) : [el];
      const delay = (siblings.indexOf(el) % 4) * 0.08;
      return inView(
        el,
        () => {
          animate(
            el,
            { opacity: [0, 1], transform: ["translateY(24px)", "translateY(0px)"] },
            { duration: 0.6, ease: EASE, delay },
          ).then(() => el.classList.add("visible"));
        },
        { amount: 0.1 },
      );
    });
    return () => stops.forEach((stop) => stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
