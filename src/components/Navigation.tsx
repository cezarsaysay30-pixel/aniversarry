import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'story', label: 'Our Story' },
  { id: 'memories', label: 'Memories' },
  { id: 'movie', label: 'Our Movie' },
  { id: 'letter', label: 'A Letter' },
  { id: 'forever', label: 'Forever' },
];

export function Navigation() {
  const [activeId, setActiveId] = useState('home');
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 48);

      const scrollPos = window.scrollY + window.innerHeight * 0.35;
      for (let i = NAV_LINKS.length - 1; i >= 0; i--) {
        const el = document.getElementById(NAV_LINKS[i].id);
        if (el && el.offsetTop <= scrollPos) {
          setActiveId(NAV_LINKS[i].id);
          break;
        }
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ${
        scrolled
          ? 'bg-[#FFF8F5]/85 backdrop-blur-md border-b border-[#713B4B]/10 py-3 shadow-[0_6px_24px_-16px_rgba(73,42,53,0.18)]'
          : 'bg-gradient-to-b from-[#492A35]/45 to-transparent py-5'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 sm:px-8">
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className={`font-serif text-lg sm:text-xl tracking-wide transition-colors cursor-pointer ${
            scrolled ? 'text-[#492A35]' : 'text-[#FFF8F5]'
          }`}
        >
          One Year With Nazzy <span className="text-[#E8B9C4]">♡</span>
        </button>

        {/* Desktop nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLinkClick(link.id)}
                className={`relative text-xs uppercase tracking-[0.2em] transition-colors py-1 cursor-pointer ${
                  scrolled
                    ? isActive
                      ? 'text-[#713B4B] font-medium'
                      : 'text-[#49343A]/70 hover:text-[#713B4B]'
                    : isActive
                      ? 'text-[#FFF8F5] font-medium'
                      : 'text-[#FFF8F5]/75 hover:text-[#FFF8F5]'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-dot"
                    className={`absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${
                      scrolled ? 'bg-[#713B4B]' : 'bg-[#F4DDE2]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Mobile menu trigger */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
          className={`md:hidden rounded-full p-2 transition-colors cursor-pointer ${
            scrolled
              ? 'text-[#492A35] hover:bg-[#F4DDE2]/60'
              : 'text-[#FFF8F5] hover:bg-white/10'
          }`}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: 'easeInOut' }}
            aria-label="Mobile navigation"
            className="md:hidden overflow-hidden border-t border-[#713B4B]/10 bg-[#FFF8F5]/95 backdrop-blur-lg"
          >
            <div className="flex flex-col gap-1 px-6 py-4">
              {NAV_LINKS.map((link) => {
                const isActive = activeId === link.id;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => handleLinkClick(link.id)}
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs uppercase tracking-[0.2em] transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#F4DDE2]/60 text-[#713B4B] font-medium'
                        : 'text-[#49343A]/80 hover:bg-[#F9EAE8]/70'
                    }`}
                  >
                    <span>{link.label}</span>
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#713B4B]" />}
                  </button>
                );
              })}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
