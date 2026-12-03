import { FiArrowDown, FiArrowUpRight } from "react-icons/fi";
import { Link } from "react-router-dom";
import { useRef } from "react";
import { gsap, responsiveMotion, useGSAP } from "../../animation/motion";

export default function Hero() {
  const hero = useRef<HTMLElement>(null);
  const played = useRef(false);

  useGSAP(() => responsiveMotion((desktop) => {
    const root = hero.current;
    if (!root || played.current) return;
    const timeline = gsap.timeline({
      defaults: { ease: "power3.out", clearProps: "transform,opacity" },
      onStart: () => { played.current = true; },
    });
    timeline.fromTo(root.querySelectorAll("[data-hero-copy]"), { y: desktop ? 20 : 12, opacity: 0.68 }, {
      y: 0, opacity: 1, duration: 0.46, stagger: 0.075,
    });
    timeline.fromTo(root.querySelector("[data-hero-image]"), { scale: desktop ? 1.045 : 1.025, opacity: 0.75 }, {
      scale: 1, opacity: 1, duration: 0.66,
    }, 0);
  }), { scope: hero });

  return <section ref={hero} className="store-container pt-4 sm:pt-7" aria-labelledby="hero-heading">
    <div className="grid overflow-hidden rounded-panel bg-ink text-white md:grid-cols-[0.94fr_1.06fr]">
      <div className="self-center px-6 py-9 sm:px-10 sm:py-12 lg:px-12 xl:px-16 xl:py-14">
        <p className="text-xs font-bold tracking-[0.19em] text-[#e7cce8] uppercase">The Nexora electronics store</p>
        <h1 data-hero-copy id="hero-heading" className="mt-5 font-display text-[clamp(2.6rem,5.1vw,5rem)] leading-[1.01] tracking-[-0.05em]">Technology for<br />every day.</h1>
        <p data-hero-copy className="mt-5 max-w-[30ch] text-sm leading-relaxed text-white/80 sm:text-base">Explore phones, screens and the devices you’ll use every day.</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link to="/products" className="store-secondary border-paper focus-visible:outline-white">Explore the store <FiArrowUpRight aria-hidden="true" /></Link>
          <a href="#new-arrivals" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold underline-offset-4 hover:underline focus-visible:outline-white">New arrivals <FiArrowDown aria-hidden="true" /></a>
        </div>
      </div>
      <img data-hero-image src="/auth-tech-studio.webp" alt="Headphones, smartphone and watch arranged on a studio plinth"
        width={1120} height={1400} fetchPriority="high"
        className="h-[clamp(13rem,62vw,23rem)] w-full object-cover object-[center_64%] md:h-[clamp(24rem,38vw,34rem)] md:object-[center_65%]" />
    </div>
  </section>;
}
