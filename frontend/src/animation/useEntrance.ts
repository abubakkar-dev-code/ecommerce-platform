import { useRef, type RefObject } from "react";
import { gsap, responsiveMotion, useGSAP } from "./motion";

type EntranceOptions = {
  ready?: boolean;
  sequence?: string;
  onScroll?: boolean;
};

export default function useEntrance(
  scope: RefObject<HTMLElement | null>,
  { ready = true, sequence = "initial", onScroll = false }: EntranceOptions = {},
) {
  const played = useRef<string | undefined>(undefined);

  useGSAP(() => {
    const root = scope.current;
    if (!ready || !root || played.current === sequence) return;

    return responsiveMotion((desktop) => {
      const reveal = gsap.context(() => {}, root);
      let active = true;
      const enter = () => reveal.add(() => {
        if (played.current === sequence) return;
        const elements = Array.from(root.querySelectorAll("[data-motion-enter]")).slice(0, desktop ? 9 : 4);
        if (!elements.length) return;
        gsap.fromTo(elements, { y: desktop ? 14 : 8, opacity: 0.72 }, {
          y: 0, opacity: 1, duration: 0.34, stagger: desktop ? 0.045 : 0.03,
          ease: "power2.out", clearProps: "transform,opacity",
          onStart: () => { played.current = sequence; },
        });
      });

      if (onScroll) {
        void import("gsap/ScrollTrigger").then(({ ScrollTrigger }) => {
          if (!active || !root.isConnected) return;
          gsap.registerPlugin(ScrollTrigger);
          reveal.add(() => {
            ScrollTrigger.create({ trigger: root, start: "top 94%", once: true, onEnter: enter });
          });
        }).catch(() => { if (active) enter(); });
      } else {
        enter();
      }
      return () => {
        active = false;
        reveal.revert();
      };
    });
  }, { scope, dependencies: [ready, sequence, onScroll], revertOnUpdate: true });
}
