'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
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

export default function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const isScrolled = useSyncExternalStore(
    subscribeToScroll,
    getScrolledSnapshot,
    getScrolledServerSnapshot,
  );
  const [open, setOpen] = useState(false); // desktop reveal-on-click menu
  const [sheetOpen, setSheetOpen] = useState(false); // mobile Sheet panel
  const [hidden, setHidden] = useState(false); // whole bar hidden on scroll-down
  const [activeHash, setActiveHash] = useState('');
  const lastY = useRef(0);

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
        setSheetOpen(false);
      } else if (diff < -SCROLL_DELTA_THRESHOLD) {
        setHidden(false);
        setOpen(false);
        setSheetOpen(false);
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Guarantee the hero header stays clear at the top of "/" and never leaks
  // section state onto other routes, regardless of observer timing.
  const visibleActiveHash = isHome && isScrolled ? activeHash : '';
  const bgClass = !isHome
    ? DEFAULT_SCROLLED_BG
    : !isScrolled
      ? 'border-transparent bg-transparent'
      : (SECTION_BACKGROUND[visibleActiveHash] ?? DEFAULT_SCROLLED_BG);

  return (
    <motion.header
      initial="visible"
      animate={hidden ? 'hidden' : 'visible'}
      variants={{
        // Hiding is quick and sharp; coming back is a touch slower and softer.
        visible: { y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
        hidden: { y: '-100%', transition: { duration: 0.15, ease: 'easeIn' as const } },
      }}
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${bgClass}`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        {/* Logo */}
        <Link href="/" aria-label="Home" className="group flex items-center gap-1">
          <Logo size={45} />

          <span className="text-foreground text-lg font-bold tracking-tight">Portfolio</span>
        </Link>

        {/* Right side: desktop reveal-on-click nav */}
        <div className="hidden items-center gap-8 md:flex">
          <motion.nav
            initial="closed"
            animate={open ? 'open' : 'closed'}
            variants={containerVariants}
            className="flex items-center gap-8"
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
                    onClick={() => setOpen(false)}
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

          <button
            onClick={() => {
              playNib();
              setOpen((v) => !v);
            }}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            className="relative flex h-9 w-9 shrink-0 flex-col items-center justify-center gap-1.5"
          >
            <motion.span
              animate={open ? { rotate: 45, y: 4 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' as const }}
              className="bg-primary h-0.5 w-6 origin-center rounded-full"
            />
            <motion.span
              animate={open ? { rotate: -45, y: -4 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' as const }}
              className="bg-primary h-0.5 w-6 origin-center rounded-full"
            />
          </button>
        </div>

        {/* Mobile: shadcn Sheet, triggered by the same two-line icon */}
        <div className="md:hidden">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <button
                onClick={playNib}
                aria-label="Open menu"
                className="relative flex h-9 w-9 shrink-0 flex-col items-center justify-center gap-1.5"
              >
                <span className="bg-primary h-0.5 w-6 rounded-full" />
                <span className="bg-primary h-0.5 w-6 rounded-full" />
              </button>
            </SheetTrigger>

            <SheetContent side="right" className="w-72">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <nav className="mt-10 flex flex-col gap-1">
                {navigationLinks.map((item, i) => (
                  <motion.div
                    key={item.name}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: i * 0.05, ease: 'easeOut' as const }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setSheetOpen(false)}
                      className={
                        visibleActiveHash === item.href
                          ? 'bg-muted text-foreground block rounded-xl px-4 py-3 text-sm font-semibold'
                          : 'text-muted-foreground hover:text-foreground block rounded-xl px-4 py-3 text-sm font-semibold transition-colors'
                      }
                    >
                      {item.name}
                    </Link>
                  </motion.div>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </motion.header>
  );
}
