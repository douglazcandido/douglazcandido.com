import { useEffect, useRef, useState } from "react";
import { HomeIcon } from "./icons";
import ThemeToggle from "./ThemeToggle";
import LanguageSwitcher from "./LanguageSwitcher";
import PillGroup from "./PillGroup";
import MenuPreferences from "./MenuPreferences";
import { DARK_THEME_ENABLED } from "../config/theme";
import { useActiveSection } from "../hooks/useActiveSection";
import { PHONE_QUERY, useMediaQuery } from "../hooks/useMediaQuery";
import { useI18n } from "../i18n/context";
import { profile } from "../data/profile";

const sectionDefs = [
  { id: "sobre", key: "about" },
  { id: "carreira", key: "career" },
  { id: "projetos", key: "projects" },
  { id: "skills", key: "skills" },
  { id: "contato", key: "contact" },
] as const;

// "inicio" is tracked too so nothing stays highlighted once you are back at the top.
const sectionIds = ["inicio", ...sectionDefs.map((s) => s.id)];

const navName = Array.from(profile.name);
const firstNameLength = profile.name.indexOf(" ");

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // The page-opening animation of the tablet's MENU button (the capsules have theirs in PillGroup). It plays once: the
  // class goes away after it, or the button would play it again when a window is narrowed below lg.
  const [intro, setIntro] = useState(true);
  const active = useActiveSection(sectionIds);
  const atTop = active === "inicio";
  // The link just clicked: the pill heads straight for it while the page scrolls there, instead of hopping
  // through every section on the way. Dropped on arrival, when the visitor takes over, or after a while.
  const [goingTo, setGoingTo] = useState<string | null>(null);
  const lit = goingTo !== null && active !== goingTo ? goingTo : active;
  const { t } = useI18n();
  const phone = useMediaQuery(PHONE_QUERY);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const sections = sectionDefs.map((s) => ({ id: s.id, label: t.nav[s.key] }));

  useEffect(() => {
    const timer = window.setTimeout(() => setIntro(false), 2200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (goingTo === null) return;
    const stop = () => setGoingTo(null);
    // Arrived: let go right away. Otherwise, let go after a while in case the page never gets there.
    const timer = window.setTimeout(stop, active === goingTo ? 0 : 4000);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", stop);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [goingTo, active]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    // Lets the hero tower stop drawing while the menu covers it.
    document.documentElement.toggleAttribute("data-menu-open", open);
    return () => {
      document.body.style.overflow = "";
      document.documentElement.removeAttribute("data-menu-open");
    };
  }, [open]);

  // Phones only: the open menu behaves as a modal. Esc closes it, Tab stays inside it (the page behind
  // is inert), and focus goes back to the MENU button when it closes.
  useEffect(() => {
    if (!open || !phone) return;
    const button = menuButtonRef.current;
    const overlay = overlayRef.current;
    const main = document.querySelector("main");
    main?.setAttribute("inert", "");
    overlay?.querySelector<HTMLElement>("a[href]")?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !button || !overlay) return;
      const items = [button, ...overlay.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement as HTMLElement | null;
      if (e.shiftKey && current === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && current === last) {
        e.preventDefault();
        first.focus();
      } else if (!current || !items.includes(current)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      main?.removeAttribute("inert");
      button?.focus({ preventScroll: true });
    };
  }, [open, phone]);

  return (
    <>
      <header
        id="site-header"
        data-lenis-prevent={open && phone ? "" : undefined}
        className={`px-nav fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-500 ease-out ${
          scrolled || open
            ? "border-divider bg-bg/80 backdrop-blur-md"
            : "border-transparent"
        }`}
      >
        {/* From lg up the bar is a grid of three: the name (once you leave the hero) on the left, the menu centered, the
            language selector on the right. Below that the controls stay together on the right. */}
        <nav className="flex items-center justify-end py-[11px] max-md:justify-between max-md:py-2 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          {/* The hero already shows the name at the top; it only joins the menu once you leave it. */}
          <a
            href="#inicio"
            aria-label={profile.name}
            aria-hidden={atTop ? "true" : undefined}
            tabIndex={atTop || (open && phone) ? -1 : 0}
            className={`display relative shrink-0 text-[24px] lg:justify-self-start leading-none font-bold tracking-[-0.045em] whitespace-nowrap max-md:py-[10px] before:absolute before:-inset-x-2 before:-inset-y-[18px] sm:text-[28px] ${
              atTop ? "pointer-events-none" : ""
            }`}
          >
            {/* Letters fade in left to right and out right to left, a few ms apart. */}
            {navName.map((char, i) => (
              <span
                key={i}
                aria-hidden="true"
                className={`inline-block transition-[opacity,transform] ${
                  i >= firstNameLength + 1 ? "text-accent" : ""
                } ${
                  atTop
                    ? "-translate-x-1 opacity-0 duration-[600ms] ease-in-out"
                    : "translate-x-0 opacity-100 duration-[1200ms] ease-[cubic-bezier(0.25,0.1,0.25,1)]"
                }`}
                style={{
                  transitionDelay: atTop
                    ? `${(navName.length - 1 - i) * 30}ms`
                    : `${250 + i * 70}ms`,
                }}
              >
                {char === " " ? " " : char}
              </span>
            ))}
          </a>
          <div className="ml-auto flex items-center gap-4 sm:gap-6 md:gap-3 lg:contents">
            {/* Home and the sections: one capsule, with a pill that slides under the section in view. */}
            {/* At 1280px and up the page margins differ by 30px (left is wider): the shift puts it in the middle of the screen. */}
            <PillGroup activeKey={lit} introDelay={120} className="max-md:hidden lg:col-start-2 min-[1280px]:-translate-x-[15px]">
              <a
                href="#inicio"
                aria-label={t.nav.home}
                title={t.nav.home}
                aria-current={lit === "inicio" ? "true" : undefined}
                data-pill-active={lit === "inicio"}
                onClick={() => setGoingTo("inicio")}
                className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-300 motion-reduce:transition-none text-neutral-400 hover:bg-accent/10 hover:text-neutral-100 data-[under=true]:text-on-accent data-[under=true]:hover:bg-transparent data-[under=true]:hover:text-on-accent`}
              >
                <HomeIcon aria-hidden="true" className="h-[15px] w-[15px]" strokeWidth={1.5} />
              </a>
              <ul className="m-0 hidden list-none items-center gap-1 p-0 lg:contents">
                {sections.map((s) => {
                  const isActive = lit === s.id;
                  return (
                    <li key={s.id} className="flex">
                      <a
                        href={`#${s.id}`}
                        aria-current={isActive ? "true" : undefined}
                        data-pill-active={isActive}
                        onClick={() => setGoingTo(s.id)}
                        className={`relative inline-flex h-9 items-center rounded-full px-4 text-[13px] leading-none font-medium tracking-[0.01em] whitespace-nowrap capitalize transition-colors duration-300 motion-reduce:transition-none text-neutral-400 hover:bg-accent/10 hover:text-neutral-100 data-[under=true]:text-on-accent data-[under=true]:hover:bg-transparent data-[under=true]:hover:text-on-accent`}
                      >
                        {s.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </PillGroup>
            {/* On phones language and theme live inside the full-screen menu (MenuPreferences). */}
            <div className="flex items-center gap-3 max-md:hidden lg:col-start-3 lg:justify-self-end">
              <LanguageSwitcher />
              {/* DARK-THEME-DISABLED: no toggle while the dark theme is off (src/config/theme.ts). */}
              {DARK_THEME_ENABLED && <ThemeToggle />}
            </div>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="menu-overlay"
              className={`${intro ? "nav-menu-in " : ""}relative text-[13px] font-medium tracking-[0.08em] uppercase before:absolute before:-inset-x-2 before:-inset-y-6 max-md:before:hidden max-md:inline-flex max-md:min-h-11 max-md:min-w-11 max-md:items-center max-md:justify-center lg:hidden`}
            >
              {open ? t.nav.close : t.nav.menu}
            </button>
          </div>
        </nav>
        <div
          aria-hidden="true"
          data-scroll-progress="x"
          className="absolute inset-x-0 -bottom-px h-px origin-left bg-accent"
          style={{ transform: "scaleX(0)" }}
        />
      </header>

      <div
        id="menu-overlay"
        ref={overlayRef}
        inert={!open}
        data-lenis-prevent
        className={`fixed inset-0 z-40 flex flex-col justify-center bg-bg px-[var(--gutter)] max-md:overflow-y-auto max-md:overscroll-contain max-md:py-20 max-md:[justify-content:safe_center] transition-[clip-path] duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] lg:hidden ${
          open ? "[clip-path:inset(0_0_0_0)]" : "pointer-events-none [clip-path:inset(0_0_100%_0)]"
        }`}
      >
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {sections.map((s, i) => (
            <li key={s.id} className="overflow-hidden">
              <a
                href={`#${s.id}`}
                onClick={() => setOpen(false)}
                tabIndex={open ? 0 : -1}
                className="display flex items-baseline gap-4 lowercase text-[clamp(44px,14vw,88px)] leading-[1.02] transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)]"
                style={{
                  transform: open ? "translateY(0)" : "translateY(110%)",
                  transitionDelay: open ? `${150 + i * 60}ms` : "0ms",
                }}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <MenuPreferences interactive={open} />
      </div>
    </>
  );
}
