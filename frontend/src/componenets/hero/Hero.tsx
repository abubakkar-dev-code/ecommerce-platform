import { FiArrowDown, FiArrowRight } from "react-icons/fi";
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

  return <section ref={hero} className="store-container pt-3 sm:pt-6" aria-labelledby="hero-heading">
    <div className="grid overflow-hidden rounded-panel bg-ink text-white md:grid-cols-[0.83fr_1.17fr]">
      <div className="self-center px-5 py-8 sm:px-10 sm:py-12 lg:px-12 xl:px-16">
        <h1 data-hero-copy id="hero-heading" className="max-w-[12ch] text-[clamp(2.65rem,5.15vw,5rem)] leading-[0.99] font-bold tracking-[-0.065em]">Tech for the everyday.</h1>
        <p data-hero-copy className="mt-4 max-w-[33ch] text-sm leading-relaxed text-nav-text sm:mt-5 sm:text-base">Explore phones, TVs and the devices you reach for every day.</p>
        <div data-hero-copy className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 sm:mt-7">
          <Link to="/products" className="store-secondary border-mint bg-mint hover:border-white hover:bg-white focus-visible:outline-mint">Shop electronics <FiArrowRight aria-hidden="true" /></Link>
          <a href="#new-arrivals" className="store-link text-white focus-visible:outline-mint">New arrivals <FiArrowDown aria-hidden="true" /></a>
        </div>
      </div>
      <div className="overflow-hidden">
        <img data-hero-image src="/homepage/electronics-studio.jpg" alt="Navy headphones and a smartphone on a steel-blue studio plinth"
          width={1536} height={1024} fetchPriority="high"
          className="h-[clamp(12rem,59vw,21rem)] w-full object-cover md:h-full md:min-h-[clamp(24rem,36vw,33rem)]" />
      </div>
    </div>
  </section>;
}
