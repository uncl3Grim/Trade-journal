'use client';

import { useRouter, usePathname } from 'next/navigation';
import { JournalGlyph, TradesGlyph, BrokerGlyph, ProfileGlyph, PlaybookGlyph } from './AnimeIcons';
import { MenuIcon } from './nav/NavIcons';
import { DRAWER_W, PUSH_EASE, PUSH_MS } from './nav/drawer';

const NAV_ITEMS = [
  { key: 'journal', label: 'Journal', icon: JournalGlyph, path: '/journal' },
  { key: 'trades', label: 'Trades', icon: TradesGlyph, path: '/trades' },
  { key: 'strategies', label: 'Strategies', icon: PlaybookGlyph, path: '/strategies' },
  { key: 'broker', label: 'Broker', icon: BrokerGlyph, path: '/broker' },
  { key: 'profile', label: 'Profile', icon: ProfileGlyph, path: '/profile' },
];

// Bottom bar on phones. The Menu button opens the push drawer, and the bar
// slides over with the page so everything moves together.
export default function MobileNav({ pushed = false, onMenu }) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around overflow-x-auto border-t border-neutral-800/60 bg-black/40 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl md:hidden"
      style={{
        transform: pushed ? `translateX(${DRAWER_W})` : 'none',
        transition: `transform ${PUSH_MS}ms ${PUSH_EASE}`,
      }}
    >
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open menu"
        aria-expanded={pushed}
        aria-controls="mobile-drawer"
        className="relative flex flex-shrink-0 flex-col items-center gap-0.5 px-2.5 py-1 text-neutral-400 transition-all duration-200"
      >
        <MenuIcon size={20} />
        <span className="text-[9px] font-medium">Menu</span>
      </button>

      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = pathname?.startsWith(item.path);
        return (
          <button
            key={item.key}
            onClick={() => router.push(item.path)}
            className={`relative flex flex-shrink-0 flex-col items-center gap-0.5 px-2.5 py-1 transition-all duration-200 ${
              isActive ? 'text-neutral-100' : 'text-neutral-500'
            }`}
          >
            {isActive && <span className="absolute -top-2 h-1 w-1 animate-scale-in rounded-full bg-white/70" />}
            <Icon size={20} className={`transition-transform duration-200 ${isActive ? '-translate-y-0.5 scale-110' : ''}`} />
            <span className="text-[9px] font-medium">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
