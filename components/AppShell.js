'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';
import MobileDrawer from './nav/MobileDrawer';
import BackgroundManager from './BackgroundManager';
import { DRAWER_W, PUSH_EASE, PUSH_MS, useSwipeToClose } from './nav/drawer';

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const close = useCallback(() => setDrawer(false), []);
  const swipe = useSwipeToClose(close);

  useEffect(() => {
    document.documentElement.classList.add('tj-app');
    return () => document.documentElement.classList.remove('tj-app');
  }, []);

  useEffect(() => {
    setDrawer(false);
  }, [pathname]);

  // while the drawer is open: lock page scroll, Esc closes, a wide screen closes it
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && setDrawer(false);
    const onResize = () => window.innerWidth >= 768 && setDrawer(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [drawer]);

  return (
    <div className="relative min-h-[100dvh] w-full max-w-full overflow-x-hidden bg-[#0a0a0a]">
      <BackgroundManager />
      <MobileDrawer open={drawer} onClose={close} />

      {/* the page. It only gets a transform while the drawer is open, so
          fixed pop-ups and toasts inside pages behave normally the rest of the time */}
      <div
        className="relative z-10 flex min-w-0 flex-1"
        style={{
          transform: drawer ? `translateX(${DRAWER_W})` : 'none',
          transition: `transform ${PUSH_MS}ms ${PUSH_EASE}, border-radius ${PUSH_MS}ms ease, box-shadow ${PUSH_MS}ms ease, background-color ${PUSH_MS}ms ease`,
          borderRadius: drawer ? '28px 0 0 28px' : 0,
          overflow: drawer ? 'hidden' : 'visible',
          boxShadow: drawer ? '-24px 0 60px rgba(0,0,0,0.5)' : 'none',
          backgroundColor: drawer ? 'rgba(10,10,10,0.6)' : 'rgba(10,10,10,0)',
          willChange: drawer ? 'transform' : 'auto',
        }}
      >
        <Sidebar />
        <div className="min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-6">{children}</div>

        {/* tap or swipe the page to close */}
        <div
          className="absolute inset-0 z-50 bg-black/30 md:hidden"
          style={{ opacity: drawer ? 1 : 0, pointerEvents: drawer ? 'auto' : 'none', transition: `opacity ${PUSH_MS}ms ease` }}
          onClick={close}
          {...swipe}
          aria-hidden="true"
        />
      </div>

      <MobileNav pushed={drawer} onMenu={() => setDrawer(true)} />
    </div>
  );
}
