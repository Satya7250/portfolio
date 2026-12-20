'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import Logo from '@/components/layout/logo';
import nib from '@/components/sounds/nib';
import { playSound } from '@/components/sounds/react-bits-sound';

const SCROLL_TOP_THRESHOLD = 80;
const SCROLL_DELTA_THRESHOLD = 4;

const MENU_SOUND_TUNE = { volume: -6, length: 0.9 };
const playNib = () => {
  try {
    void playSound(nib, MENU_SOUND_TUNE).catch(() => {});
  } catch {
    // Ignore audio failures so the menu toggle always succeeds
  }
};

const getSectionHref = (id: string) => `/#${id}`;

const navigationLinks = [
  { name: 'About', href: getSectionHref('about'), id: 'about' },
  { name: 'Stack', href: getSectionHref('stack'), id: 'stack' },
  { name: 'Projects', href: getSectionHref('projects'), id: 'projects' },
  { name: 'Contact', href: getSectionHref('contact'), id: 'contact' },
];

const SCROLLED_HEADER_BASE = 'border-border/50 backdrop-blur-md';

// A different subtle background tint per section, so the bar visually
// echoes wherever the user currently is on the page once scrolled past the hero.
const SECTION_BACKGROUND: Record<string, string> = {
  [getSectionHref('about')]: `bg-muted/75 ${SCROLLED_HEADER_BASE}`,
  [getSectionHref('stack')]: `bg-accent/75 ${SCROLLED_HEADER_BASE}`,
  [getSectionHref('projects')]: `bg-secondary/75 ${SCROLLED_HEADER_BASE}`,
  [getSectionHref('contact')]: `bg-primary/10 ${SCROLLED_HEADER_BASE}`,
};

const DEFAULT_SCROLLED_BG = `bg-background/80 ${SCROLLED_HEADER_BASE}`;

const subscribeToScroll = (onStoreChange: () => void) => {
  window.addEventListener('scroll', onStoreChange, { passive: true });
  window.addEventListener('resize', onStoreChange, { passive: true });
  return () => {
    window.removeEventListener('scroll', onStoreChange);
    window.removeEventListener('resize', onStoreChange);
  };
};

const getScrolledSnapshot = () => window.scrollY >= SCROLL_TOP_THRESHOLD;
const getScrolledServerSnapshot = () => false;

const containerVariants = {
  open: {
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
  closed: {
    transition: { staggerChildren: 0.03, staggerDirection: -1 },
  },
};

const linkVariants = {
  open: { opacity: 1, x: 0, transition: { duration: 0.25, ease: 'easeOut' as const } },
  closed: { opacity: 0, x: 16, transition: { duration: 0.2, ease: 'easeOut' as const } },
};

/* ------------------------------------------------------------------ */
/* Mobile menu animation: the box changes shape                        */
/* A small rounded box (exactly the size of the hamburger button)      */
/* grows into a card: width, height and corner radius all change.      */
/* Links appear once the box is mostly open. Closing plays in reverse. */
/* Works at any phone size: the card's size is computed from the real  */
/* screen width, and it scrolls internally on short screens.           */
/* ------------------------------------------------------------------ */

type Geo = {
  // where the box starts / ends up (px)
  startTop: number;
  startRight: number;
  startSize: number;
  top: number;
  right: number;
  width: number;
};

const EMPTY_GEO: Geo = { startTop: 0, startRight: 0, startSize: 44, top: 8, right: 12, width: 320 };

const EASE = [0.32, 0.72, 0, 1] as const; // smooth, decelerating, no overshoot
const CARD_RADIUS = 28;
const CARD_MAX_WIDTH = 420;
const CARD_GUTTER = 12;

const makeCardVariants = (reduce: boolean): Variants => ({
  closed: (g: Geo) =>
    reduce
      ? {
          opacity: 0,
          top: g.top,
          right: g.right,
          width: g.width,
          height: 'auto',
          borderRadius: CARD_RADIUS,
          transition: { duration: 0.15 },
        }
      : {
          top: g.startTop,
          right: g.startRight,
          width: g.startSize,
          height: g.startSize,
          borderRadius: g.startSize / 2,
          opacity: 0,
          transition: {
            duration: 0.45,
            ease: EASE,
            delay: 0.08,
            opacity: { duration: 0.12, delay: 0.38 },
            staggerChildren: 0.02,
            staggerDirection: -1,
          },
        },
  open: (g: Geo) =>
    reduce
      ? {
          opacity: 1,
          top: g.top,
          right: g.right,
          width: g.width,
          height: 'auto',
          borderRadius: CARD_RADIUS,
          transition: { duration: 0.2 },
        }
      : {
          top: g.top,
          right: g.right,
          width: g.width,
          height: 'auto',
          borderRadius: CARD_RADIUS,
          opacity: 1,
          transition: {
            duration: 0.55,
            ease: EASE,
            opacity: { duration: 0.1 },
            delayChildren: 0.22,
            staggerChildren: 0.055,
          },
        },
});

const itemVariants: Variants = {
  closed: { opacity: 0, y: 10, transition: { duration: 0.12 } },
  open: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
};

export default function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const reduceMotion = useReducedMotion();
  const isScrolled = useSyncExternalStore(
    subscribeToScroll,
    getScrolledSnapshot,
    getScrolledServerSnapshot,
  );
  const [open, setOpen] = useState(false); // reveal-on-click menu (desktop inline, mobile card)
  const [hidden, setHidden] = useState(false); // whole bar hidden on scroll-down
  const [activeHash, setActiveHash] = useState('');
  const [geo, setGeo] = useState<Geo>(EMPTY_GEO);
  const lastY = useRef(0);

  const logoRef = useRef<HTMLAnchorElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const cardVariants = useMemo(() => makeCardVariants(!!reduceMotion), [reduceMotion]);

  // Release the scroll lock immediately so the anchor jump isn't blocked.
  const closeMenu = useCallback(() => {
    document.body.style.overflow = '';
    setOpen(false);
  }, []);

  // Measure the hamburger so the box starts exactly on top of it and shrinks back into it.
  const openMenu = useCallback(() => {
    const rect = toggleRef.current?.getBoundingClientRect();
    const vw = window.innerWidth;
    const startSize = rect?.width ?? 44;
    const startTop = rect?.top ?? 8;
    const startRight = rect ? vw - rect.right : 16;

    setGeo({
      startTop,
      startRight,
      startSize,
      top: Math.max(8, startTop - 12),
      right: CARD_GUTTER,
      width: Math.min(vw - CARD_GUTTER * 2, CARD_MAX_WIDTH),
    });
    setOpen(true);
  }, []);

  useEffect(() => {
    lastY.current = Math.max(0, window.scrollY);

    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      const diff = y - lastY.current;

      if (y < SCROLL_TOP_THRESHOLD) {
        setHidden(false);
      } else if (diff > SCROLL_DELTA_THRESHOLD) {
        setHidden(true);
        setOpen(false);
      } else if (diff < -SCROLL_DELTA_THRESHOLD) {
        setHidden(false);
        setOpen(false);
      }

      lastY.current = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isHome) return;

    const sections = navigationLinks
      .map((link) => document.getElementById(link.id))
      .filter(Boolean) as HTMLElement[];

    if (sections.length === 0) return;

    const visibleSections = new Set<string>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleSections.add(entry.target.id);
          } else {
            visibleSections.delete(entry.target.id);
          }
        });

        const current = navigationLinks.find((link) => visibleSections.has(link.id));
        setActiveHash(current ? current.href : '');
      },
      { rootMargin: '-40% 0px -50% 0px' },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [isHome]);

  // Escape closes the menu and hands focus back to the toggle.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Rotating the phone changes the card's measurements, so close instead of showing a stale size.
  // Only width is compared: mobile browsers fire resize when the address bar collapses.
  useEffect(() => {
    if (!open) return;
    const startWidth = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== startWidth) closeMenu();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open, closeMenu]);

  // Mobile only: lock page scroll, move focus into the card, and keep Tab inside it.
  useEffect(() => {
    if (!open) return;

    const mq = window.matchMedia('(max-width: 767px)');
    const syncScrollLock = () => {
      document.body.style.overflow = mq.matches ? 'hidden' : '';
    };

    syncScrollLock();
    mq.addEventListener('change', syncScrollLock);

    const focusTimer = mq.matches
      ? window.setTimeout(() => panelRef.current?.querySelector<HTMLElement>('a')?.focus(), 250)
      : undefined;

    const onTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !mq.matches) return;
      const stops = [
        logoRef.current,
        toggleRef.current,
        ...Array.from(panelRef.current?.querySelectorAll<HTMLElement>('a') ?? []),
      ].filter(Boolean) as HTMLElement[];
      if (stops.length === 0) return;

      const first = stops[0];
      const last = stops[stops.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onTab);

    return () => {
      if (focusTimer) window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onTab);
      mq.removeEventListener('change', syncScrollLock);
      document.body.style.overflow = '';
    };
  }, [open]);

  // Guarantee the hero header stays clear at the top of "/" and never leaks
  // section state onto other routes, regardless of observer timing.
  const visibleActiveHash = isHome && isScrolled ? activeHash : '';
  const baseBgClass = !isHome
    ? DEFAULT_SCROLLED_BG
    : !isScrolled
      ? 'border-transparent bg-transparent'
      : (SECTION_BACKGROUND[visibleActiveHash] ?? DEFAULT_SCROLLED_BG);
  const bgClass = open
    ? `${baseBgClass} max-md:border-transparent max-md:bg-transparent max-md:backdrop-blur-none`
    : baseBgClass;

  const hamburgerTransition = reduceMotion ? { duration: 0 } : { duration: 0.4, ease: EASE };

  return (
    <>
      <motion.header
        initial="visible"
        animate={hidden && !open ? 'hidden' : 'visible'}
        variants={{
          // Hiding is quick and sharp; coming back is a touch slower and softer.
          visible: { y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
          hidden: { y: '-100%', transition: { duration: 0.15, ease: 'easeIn' as const } },
        }}
        className={`fixed inset-x-0 top-0 z-50 border-b pt-[env(safe-area-inset-top)] transition-colors duration-300 ${bgClass}`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          {/* Logo */}
          <Link
            ref={logoRef}
            href="/"
            aria-label="Home"
            onClick={closeMenu}
            className="group flex items-center gap-1"
          >
            <Logo size={45} />

            <span className="text-foreground text-lg font-bold tracking-tight">Portfolio</span>
          </Link>

          {/* Right side: desktop inline reveal-on-click nav + shared hamburger toggle */}
          <div className="flex items-center gap-8">
            <motion.nav
              initial="closed"
              animate={open ? 'open' : 'closed'}
              variants={containerVariants}
              className="hidden items-center gap-8 md:flex"
              aria-hidden={!open}
            >
              {navigationLinks.map((item) => {
                const isActive = visibleActiveHash === item.href;
                return (
                  <motion.div
                    key={item.name}
                    variants={linkVariants}
                    style={{ pointerEvents: open ? 'auto' : 'none' }}
                  >
                    <Link
                      href={item.href}
                      onClick={closeMenu}
                      tabIndex={open ? 0 : -1}
                      className={
                        isActive
                          ? 'text-foreground text-sm font-semibold'
                          : 'text-muted-foreground hover:text-foreground text-sm font-semibold transition-colors'
                      }
                    >
                      {item.name}
                    </Link>
                  </motion.div>
                );
              })}
            </motion.nav>

            {/* 44px touch target */}
            <button
              ref={toggleRef}
              type="button"
              onClick={() => {
                playNib();
                if (open) closeMenu();
                else openMenu();
              }}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls={open ? 'mobile-nav' : undefined}
              className="focus-visible:ring-primary/60 relative -mr-2 flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-1.5 rounded-full outline-none focus-visible:ring-2"
            >
              <motion.span
                animate={open ? { rotate: 45, y: 4 } : { rotate: 0, y: 0 }}
                transition={hamburgerTransition}
                className="bg-primary h-0.5 w-6 origin-center rounded-full"
              />
              <motion.span
                animate={open ? { rotate: -45, y: -4 } : { rotate: 0, y: 0 }}
                transition={hamburgerTransition}
                className="bg-primary h-0.5 w-6 origin-center rounded-full"
              />
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence custom={geo}>
        {open && (
          <motion.div
            key="menu-scrim"
            aria-hidden="true"
            onClick={closeMenu}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            // Plain dim, no backdrop-blur: cheap to draw on low-end phones.
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
          />
        )}

        {open && (
          <motion.div
            key="menu-card"
            ref={panelRef}
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            custom={geo}
            variants={cardVariants}
            initial="closed"
            animate="open"
            exit="closed"
            // maxHeight keeps the card inside short screens (landscape, small phones).
            style={{ maxHeight: `calc(100dvh - ${geo.top + CARD_GUTTER}px)` }}
            className="border-border/60 bg-background fixed z-40 flex flex-col overflow-hidden border shadow-2xl shadow-black/25 will-change-[width,height] md:hidden"
          >
            {/* Emerald light in the corner the box grew from */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_100%_0%,rgba(0,199,138,0.14),transparent_60%)]"
            />

            {/* Fixed width = the final card width, so text never re-wraps while the box is growing.
                Scrolling still works, but the scrollbar line is hidden. */}
            <div
              style={{ width: geo.width - 2 }}
              className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-[4.75rem] pb-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
              <nav aria-label="Sections">
                <ul className="flex flex-col gap-1">
                  {navigationLinks.map((item) => {
                    const isActive = visibleActiveHash === item.href;
                    return (
                      <motion.li
                        key={item.name}
                        variants={reduceMotion ? undefined : itemVariants}
                      >
                        <Link
                          href={item.href}
                          onClick={closeMenu}
                          aria-current={isActive ? 'location' : undefined}
                          className={`group focus-visible:ring-primary/60 flex min-h-[3.75rem] items-center justify-between rounded-2xl px-4 py-3 outline-none transition-colors focus-visible:ring-2 ${
                            isActive
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : 'text-foreground active:bg-foreground/5'
                          }`}
                        >
                          <span className="text-3xl font-bold tracking-tight min-[380px]:text-4xl">
                            {item.name}
                          </span>
                          <ArrowUpRight
                            aria-hidden="true"
                            className={`h-6 w-6 shrink-0 transition-transform duration-300 group-active:translate-x-0.5 group-active:-translate-y-0.5 ${
                              isActive ? 'text-emerald-500' : 'text-muted-foreground/60'
                            }`}
                          />
                        </Link>
                      </motion.li>
                    );
                  })}
                </ul>
              </nav>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}