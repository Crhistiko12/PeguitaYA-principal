import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { SplitText } from "gsap/SplitText";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { TextPlugin } from "gsap/TextPlugin";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { Flip } from "gsap/Flip";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { Observer } from "gsap/Observer";
import { CustomEase } from "gsap/CustomEase";

gsap.registerPlugin(
  ScrollTrigger,
  ScrollSmoother,
  ScrollToPlugin,
  SplitText,
  ScrambleTextPlugin,
  TextPlugin,
  DrawSVGPlugin,
  MotionPathPlugin,
  MorphSVGPlugin,
  Flip,
  Draggable,
  InertiaPlugin,
  Observer,
  CustomEase,
);

CustomEase.create("peguitaOut", "0.16, 1, 0.3, 1");
CustomEase.create("peguitaInOut", "0.65, 0, 0.35, 1");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;

const get = <T extends Element>(selector: string) =>
  document.querySelector<T>(selector);

const getAll = <T extends Element>(selector: string) =>
  gsap.utils.toArray<T>(selector);

function initSmoothScroll(): ScrollSmoother | null {
  if (reduceMotion || !finePointer) return null;
  if (!get("#smooth-wrapper") || !get("#smooth-content")) return null;

  return ScrollSmoother.create({
    wrapper: "#smooth-wrapper",
    content: "#smooth-content",
    smooth: 1.15,
    effects: true,
    smoothTouch: 0,
  });
}

function initAnchors(smoother: ScrollSmoother | null): void {
  getAll<HTMLAnchorElement>('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      if (!href) return;

      if (href === "#") {
        event.preventDefault();
        return;
      }

      const target = document.getElementById(decodeURIComponent(href.slice(1)));
      if (!target) return;

      event.preventDefault();

      if (reduceMotion) {
        const top =
          target.getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top, behavior: "auto" });
      } else if (smoother) {
        smoother.scrollTo(target, true, "top 96px");
      } else {
        gsap.to(window, {
          duration: 0.85,
          ease: "power3.inOut",
          scrollTo: { y: target, offsetY: 96 },
        });
      }

      if (window.location.hash !== href) {
        history.pushState(null, "", href);
      }
    });
  });
}

function initMobileMenu(): void {
  const toggle = document.getElementById("menu-toggle");
  const menu = document.getElementById("mobile-menu");
  const iconOpen = document.getElementById("icon-open");
  const iconClose = document.getElementById("icon-close");

  if (!toggle || !menu || !iconOpen || !iconClose) return;

  let open = false;
  let timeline: gsap.core.Timeline | null = null;

  const setState = (nextOpen: boolean) => {
    open = nextOpen;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute(
      "aria-label",
      open ? "Cerrar menú de navegación" : "Abrir menú de navegación",
    );
    iconOpen.classList.toggle("hidden", open);
    iconClose.classList.toggle("hidden", !open);

    timeline?.kill();

    if (open) {
      menu.classList.remove("hidden");

      if (reduceMotion) return;

      timeline = gsap
        .timeline()
        .fromTo(
          menu,
          { autoAlpha: 0, y: -10, scale: 0.98 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: "power3.out" },
        )
        .fromTo(
          menu.querySelectorAll("li"),
          { autoAlpha: 0, x: -12 },
          {
            autoAlpha: 1,
            x: 0,
            duration: 0.3,
            stagger: 0.04,
            ease: "power2.out",
          },
          0.05,
        );
      return;
    }

    if (reduceMotion) {
      menu.classList.add("hidden");
      gsap.set(menu, { clearProps: "all" });
      return;
    }

    timeline = gsap
      .timeline({
        onComplete: () => {
          menu.classList.add("hidden");
          gsap.set(menu, { clearProps: "all" });
        },
      })
      .to(menu, {
        autoAlpha: 0,
        y: -10,
        scale: 0.98,
        duration: 0.2,
        ease: "power2.in",
      });
  };

  toggle.addEventListener("click", () => setState(!open));
  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setState(false));
  });
}

function initNavProgress(): void {
  const bar = get<HTMLElement>("[data-scroll-progress]");
  if (!bar) return;

  gsap.set(bar, { scaleX: 0 });
  gsap.to(bar, {
    scaleX: 1,
    ease: "none",
    scrollTrigger: {
      start: 0,
      end: "max",
      scrub: 0.3,
    },
  });
}

function initNavCompact(): void {
  const nav = get<HTMLElement>("[data-nav]");
  if (!nav) return;

  let compact = nav.classList.contains("is-compact");

  ScrollTrigger.create({
    start: 90,
    end: () => document.documentElement.scrollHeight - window.innerHeight + 1,
    onToggle: (self) => {
      if (self.isActive === compact) return;

      const state = Flip.getState(nav);
      compact = self.isActive;
      nav.classList.toggle("is-compact", compact);
      Flip.from(state, {
        duration: 0.45,
        ease: "power3.inOut",
        scale: false,
      });
    },
  });
}

function initNavObserver(): void {
  const header = get<HTMLElement>("[data-site-header]");
  if (!header) return;

  let hidden = false;

  const setHidden = (next: boolean) => {
    if (next === hidden) return;
    hidden = next;
    gsap.to(header, {
      yPercent: next ? -150 : 0,
      duration: 0.45,
      ease: "power3.out",
      overwrite: true,
    });
  };

  Observer.create({
    target: window,
    type: "wheel,touch",
    tolerance: 8,
    onChangeY: (self) => {
      const menu = document.getElementById("mobile-menu");
      const menuOpen = menu ? !menu.classList.contains("hidden") : false;

      if (menuOpen || window.scrollY < 140) {
        setHidden(false);
        return;
      }

      setHidden(self.deltaY > 0);
    },
  });
}

function initHeroIntro(): void {
  const title = get<HTMLElement>("[data-hero-title]");
  if (!title) return;

  const timeline = gsap.timeline({
    defaults: { ease: "peguitaOut" },
    delay: 0.1,
  });

  timeline
    .from("[data-site-header]", {
      yPercent: -150,
      autoAlpha: 0,
      duration: 0.9,
    })
    .from(
      "[data-hero-badge]",
      { y: 18, autoAlpha: 0, duration: 0.7 },
      0.15,
    )
    .from(
      title,
      { y: 34, autoAlpha: 0, duration: 1.05 },
      0.2,
    )
    .from(
      "[data-hero-copy]",
      { y: 22, autoAlpha: 0, duration: 0.8 },
      0.45,
    )
    .from(
      "[data-hero-actions] > *",
      { y: 22, autoAlpha: 0, duration: 0.7, stagger: 0.08 },
      0.55,
    )
    .from(
      "[data-hero-trust]",
      { y: 18, autoAlpha: 0, duration: 0.7 },
      0.65,
    )
    .from(
      "[data-hero-phone]",
      { y: 52, autoAlpha: 0, rotate: 2, duration: 1.15 },
      0.4,
    )
    .from(
      "[data-hero-float]",
      { autoAlpha: 0, duration: 0.6, stagger: 0.12 },
      0.95,
    )
    .from(
      "[data-hero-stat]",
      { y: 18, autoAlpha: 0, duration: 0.6, stagger: 0.06 },
      1,
    );
}

function initScrollReveals(): void {
  const elements = getAll<HTMLElement>("[data-reveal]");
  if (!elements.length) return;

  gsap.set(elements, { y: 38, autoAlpha: 0 });

  ScrollTrigger.batch(elements, {
    start: "top 88%",
    once: true,
    onEnter: (batch) => {
      gsap.to(batch, {
        y: 0,
        autoAlpha: 1,
        duration: 0.9,
        stagger: 0.09,
        ease: "power3.out",
        overwrite: true,
      });
    },
  });
}

function initSplitHeadings(): void {
  getAll<HTMLElement>("[data-split]").forEach((heading) => {
    const revealed = new WeakSet<Element>();

    SplitText.create(heading, {
      type: "lines",
      mask: "lines",
      autoSplit: true,
      onSplit: (self) => {
        if (revealed.has(heading)) {
          gsap.set(self.lines, { yPercent: 0, autoAlpha: 1 });
          return;
        }

        return gsap.from(self.lines, {
          yPercent: 120,
          autoAlpha: 0,
          duration: 1,
          stagger: 0.08,
          ease: "power4.out",
          scrollTrigger: {
            trigger: heading,
            start: "top 85%",
            once: true,
            onEnter: () => revealed.add(heading),
          },
        });
      },
    });
  });
}

function initScrambleText(): void {
  getAll<HTMLElement>("[data-scramble]").forEach((element) => {
    const finalText = element.textContent?.trim();
    if (!finalText) return;

    ScrollTrigger.create({
      trigger: element,
      start: "top 88%",
      once: true,
      onEnter: () => {
        gsap.to(element, {
          duration: 1.25,
          ease: "none",
          scrambleText: {
            text: finalText,
            chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_/<>",
            speed: 0.4,
            revealDelay: 0.15,
          },
        });
      },
    });
  });
}

function initTypewriter(): void {
  const target = get<HTMLElement>("[data-typewriter]");
  if (!target) return;

  const words = (target.dataset.words ?? "diseño,delivery,mozo,desarrollo web")
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean);

  const timeline = gsap.timeline({ repeat: -1, delay: 1.8 });

  words.forEach((word) => {
    timeline
      .to(target, {
        duration: Math.max(0.6, word.length * 0.09),
        text: { value: word, delimiter: "" },
        ease: "none",
      })
      .to(target, {
        duration: 0.4,
        text: { value: "", delimiter: "" },
        ease: "none",
        delay: 1.3,
      });
  });
}

function initMarquee(): void {
  const track = get<HTMLElement>("[data-marquee-track]");
  if (!track) return;

  const tween = gsap.to(track, {
    xPercent: -50,
    repeat: -1,
    duration: 28,
    ease: "none",
  });

  let reset: gsap.core.Tween | null = null;

  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => {
      const boost = gsap.utils.clamp(
        0.6,
        3.5,
        1 + Math.abs(self.getVelocity()) / 2500,
      );
      tween.timeScale(boost);
      reset?.kill();
      reset = gsap.delayedCall(0.35, () => tween.timeScale(1));
    },
  });
}

function initTilt(): void {
  if (!finePointer) return;

  getAll<HTMLElement>("[data-tilt]").forEach((element) => {
    const strength = Number(element.dataset.tilt) || 6;
    const rotationX = gsap.quickTo(element, "rotationX", {
      duration: 0.6,
      ease: "power3.out",
    });
    const rotationY = gsap.quickTo(element, "rotationY", {
      duration: 0.6,
      ease: "power3.out",
    });

    gsap.set(element, {
      transformPerspective: 1000,
      transformStyle: "preserve-3d",
    });

    element.addEventListener("pointermove", (event) => {
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;

      rotationY(x * strength);
      rotationX(y * -strength);
      element.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
      element.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
    });

    element.addEventListener("pointerleave", () => {
      rotationX(0);
      rotationY(0);
    });
  });
}

function initMagnetic(): void {
  if (!finePointer) return;

  getAll<HTMLElement>("[data-magnetic]").forEach((element) => {
    const xTo = gsap.quickTo(element, "x", {
      duration: 0.5,
      ease: "power3.out",
    });
    const yTo = gsap.quickTo(element, "y", {
      duration: 0.5,
      ease: "power3.out",
    });

    element.addEventListener("pointermove", (event) => {
      const rect = element.getBoundingClientRect();
      xTo((event.clientX - rect.left - rect.width / 2) * 0.22);
      yTo((event.clientY - rect.top - rect.height / 2) * 0.28);
    });

    element.addEventListener("pointerleave", () => {
      xTo(0);
      yTo(0);
    });
  });
}

function initDraggableBadges(): void {
  if (!finePointer) return;

  const badges = getAll<HTMLElement>("[data-draggable]");
  if (!badges.length) return;

  Draggable.create(badges, {
    type: "x,y",
    bounds: { minX: -36, maxX: 36, minY: -28, maxY: 28 },
    inertia: true,
    zIndexBoost: true,
    cursor: "grab",
    activeCursor: "grabbing",
    edgeResistance: 0.8,
    onPress() {
      gsap.to(this.target, {
        scale: 1.06,
        duration: 0.25,
        ease: "power2.out",
      });
    },
    onRelease() {
      gsap.to(this.target, {
        scale: 1,
        duration: 0.45,
        ease: "elastic.out(1, 0.5)",
      });
    },
  });
}

function initOrbit(): void {
  const orbit = get<SVGSVGElement>("[data-orbit]");
  if (!orbit) return;

  const drawables = orbit.querySelectorAll<SVGElement>("[data-orbit-draw]");

  if (drawables.length) {
    gsap.from(drawables, {
      drawSVG: "0%",
      duration: 2.2,
      stagger: 0.25,
      ease: "power2.inOut",
      delay: 0.7,
    });
  }

  const dots = orbit.querySelectorAll<SVGCircleElement>("[data-orbit-dot]");
  gsap.set(dots, { autoAlpha: 0 });
  gsap.to(dots, {
    autoAlpha: 1,
    duration: 0.6,
    stagger: 0.2,
    delay: 0.8,
  });

  dots.forEach((dot, index) => {
    gsap.to(dot, {
      duration: 16 + index * 7,
      repeat: -1,
      ease: "none",
      motionPath: {
        path: "#hero-orbit-path",
        align: "#hero-orbit-path",
        alignOrigin: [0.5, 0.5],
        autoRotate: false,
      },
    });
  });
}

function initMorphBlob(): void {
  const blob = get<SVGPathElement>("[data-morph-blob]");
  if (!blob) return;

  gsap.to(blob, {
    morphSVG: { shape: "#morph-target", shapeIndex: "auto" },
    duration: 9,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
}

function initHeartDraw(): void {
  const heart = get<SVGPathElement>("[data-draw-heart]");
  if (!heart) return;

  gsap.from(heart, {
    drawSVG: "0%",
    duration: 1.2,
    ease: "power2.inOut",
    scrollTrigger: {
      trigger: heart,
      start: "top 95%",
      once: true,
    },
  });
}

function initEasterEgg(smoother: ScrollSmoother | null): void {
  const trigger = get<HTMLButtonElement>("[data-easter-egg-trigger]");
  const modal = get<HTMLElement>("[data-easter-egg]");
  const card = get<HTMLElement>("[data-easter-card]");
  const close = get<HTMLButtonElement>("[data-easter-close]");
  if (!trigger || !modal || !card || !close) return;

  let open = false;
  let lastFocus: HTMLElement | null = null;

  const openModal = () => {
    if (open) return;
    open = true;
    lastFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("overflow-hidden");
    smoother?.paused(true);

    if (reduceMotion) {
      gsap.set(modal, { autoAlpha: 1 });
      gsap.set(card, { y: 0, scale: 1, autoAlpha: 1 });
      close.focus({ preventScroll: true });
    } else {
      gsap
        .timeline({
          onComplete: () => {
            if (open) close.focus({ preventScroll: true });
          },
        })
        .set(modal, { autoAlpha: 0 })
        .set(card, { y: 32, scale: 0.96, autoAlpha: 0 })
        .to(modal, { autoAlpha: 1, duration: 0.3, ease: "power2.out" })
        .to(
          card,
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.55, ease: "peguitaOut" },
          0.05,
        );
    }
  };

  const closeModal = () => {
    if (!open) return;
    open = false;
    lastFocus?.focus({ preventScroll: true });
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("overflow-hidden");
    smoother?.paused(false);

    if (reduceMotion) {
      modal.classList.remove("is-open");
      gsap.set(modal, { clearProps: "opacity,visibility" });
      gsap.set(card, { clearProps: "transform,opacity,visibility" });
      return;
    }

    gsap
      .timeline({
        onComplete: () => {
          modal.classList.remove("is-open");
          gsap.set(modal, { clearProps: "opacity,visibility" });
          gsap.set(card, { clearProps: "transform,opacity,visibility" });
        },
      })
      .to(card, {
        y: 24,
        scale: 0.97,
        autoAlpha: 0,
        duration: 0.25,
        ease: "power2.in",
      })
      .to(modal, { autoAlpha: 0, duration: 0.25, ease: "power2.in" }, 0.05);
  };

  trigger.addEventListener("click", openModal);

  close.addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) closeModal();
  });
}

function init(): void {
  const smoother = initSmoothScroll();

  initAnchors(smoother);
  initMobileMenu();
  initEasterEgg(smoother);

  if (reduceMotion) return;

  initNavProgress();
  initNavCompact();
  initNavObserver();
  initHeroIntro();
  initScrollReveals();
  initSplitHeadings();
  initScrambleText();
  initTypewriter();
  initMarquee();
  initTilt();
  initMagnetic();
  initDraggableBadges();
  initOrbit();
  initMorphBlob();
  initHeartDraw();

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener("load", () => ScrollTrigger.refresh());
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
