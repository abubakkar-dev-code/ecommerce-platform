import { useEffect, useRef, type ReactNode } from "react";
import { FiX } from "react-icons/fi";
import { gsap, responsiveMotion, useGSAP } from "../../animation/motion";

type DrawerProps = {
  label: ReactNode;
  title: string;
  children: ReactNode;
  closeAt?: number;
  triggerText?: string;
  triggerLabel?: string;
  onOpenChange?: (open: boolean) => void;
};

export default function Drawer({ label, title, children, closeAt, triggerText, triggerLabel, onOpenChange }: DrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const slide = useRef<gsap.core.Timeline | null>(null);
  const closing = useRef(false);

  useGSAP(() => {
    const panel = dialog.current;
    if (!panel) return;
    return responsiveMotion(() => {
      const timeline = gsap.timeline({
        paused: true,
        onReverseComplete: () => panel.close(),
      });
      timeline.fromTo(panel, { xPercent: 100 }, {
        xPercent: 0, duration: 0.24, ease: "power2.out", immediateRender: false,
      });
      slide.current = timeline;
      if (panel.open) timeline.progress(1).pause();
      return () => {
        slide.current = null;
        if (closing.current && panel.open) panel.close();
      };
    });
  }, { scope: dialog });

  useEffect(() => {
    if (closeAt === undefined) return;
    const desktop = window.matchMedia("(min-width: " + closeAt + "px)");
    const close = () => { if (desktop.matches && dialog.current?.open) dialog.current.close(); };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [closeAt]);

  const show = () => {
    const panel = dialog.current;
    if (!panel || panel.open) return;
    panel.showModal();
    slide.current?.restart();
    onOpenChange?.(true);
  };

  const close = () => {
    const panel = dialog.current;
    if (!panel?.open || closing.current) return;
    if (!slide.current?.progress()) {
      panel.close();
      return;
    }
    closing.current = true;
    slide.current.timeScale(1.35).reverse();
  };

  return <>
    <button type="button" className={triggerText ? "store-secondary" : "store-icon"}
      aria-haspopup="dialog" aria-label={triggerLabel ?? title} onClick={show}>{label}{triggerText}</button>
    <dialog ref={dialog} aria-label={title}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(90vw,25rem)] max-w-none overflow-y-auto overscroll-contain border-l border-border bg-paper px-5 pb-5 text-text backdrop:bg-ink/50"
      onClose={() => {
        closing.current = false;
        slide.current?.pause(0, true).timeScale(1);
        onOpenChange?.(false);
      }}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) {
          event.currentTarget.close();
        } else if (event.target === event.currentTarget) {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right ||
              event.clientY < bounds.top || event.clientY > bounds.bottom) close();
        }
      }}>
      <div className="sticky top-0 z-10 mb-5 flex items-center justify-between gap-3 border-b border-border bg-paper py-4">
        <h2 className="store-section-title">{title}</h2>
        <form method="dialog" onSubmit={(event) => { event.preventDefault(); close(); }}>
          <button className="store-icon" type="submit" aria-label="Close"><FiX aria-hidden="true" /></button>
        </form>
      </div>
      {children}
    </dialog>
  </>;
}
