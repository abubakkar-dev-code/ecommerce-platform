import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const motionQuery = "(prefers-reduced-motion: no-preference)";

export function allowsMotion() {
  return window.matchMedia(motionQuery).matches;
}

export function responsiveMotion(start: (desktop: boolean) => void | (() => void)) {
  const media = gsap.matchMedia();
  media.add({ motion: motionQuery, desktop: "(min-width: 768px)" }, (context) => {
    if (context.conditions?.motion) return start(Boolean(context.conditions.desktop));
  });
  return () => media.revert();
}

export { gsap, useGSAP };
