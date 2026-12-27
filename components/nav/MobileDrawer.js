'use client';

import NavList from './NavList';
import { CloseIcon } from './NavIcons';
import { DRAWER_W, PUSH_EASE, PUSH_MS, useSwipeToClose } from './drawer';

// Sits behind the page. When it opens, the page slides right and pushes over it.
export default function MobileDrawer({ open, onClose }) {
  const swipe = useSwipeToClose(onClose);
  return (
    <aside
      id="mobile-drawer"
      aria-label="Menu"
      aria-hidden={!open}
      {...swipe}
      className="fixed bottom-0 left-0 top-0 z-[5] flex flex-col pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] md:hidden"
      style={{
        width: DRAWER_W,
        visibility: open ? 'visible' : 'hidden',
        opacity: open ? 1 : 0,
        transform: open ? 'none' : 'translateX(-22%)',
        transition: `transform ${PUSH_MS}ms ${PUSH_EASE}, opacity 260ms ease, visibility 0s linear ${open ? '0ms' : `${PUSH_MS}ms`}`,
      }}
    >
      <div className="absolute inset-0 overflow-hidden border-r border-white/10 bg-black/45 backdrop-blur-2xl">
        <div className="pf-glow absolute -left-16 -top-24 h-64 w-64 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="pf-glow pf-glow-b absolute -left-20 bottom-10 h-64 w-64 rounded-full bg-violet-500/15 blur-3xl" />
      </div>

      <div className="relative flex h-full flex-col py-5">
        <div className="flex items-center justify-between px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-indigo-500/40 to-violet-500/30 font-heading text-sm font-bold text-white shadow-lg shadow-indigo-500/20">
              E
            </div>
            <span className="font-heading text-sm font-semibold text-neutral-50">Trade Journal</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-neutral-300 outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-indigo-400/60"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="mt-7 flex-1 overflow-y-auto">
          <NavList expanded variant="drawer" onNavigate={onClose} />
        </div>

        <p className="px-6 pt-3 text-[11px] text-neutral-500">Swipe left or tap the page to close.</p>
      </div>
    </aside>
  );
}
