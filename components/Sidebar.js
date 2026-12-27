'use client';

import { useCallback, useEffect, useState } from 'react';
import NavList, { Tip } from './nav/NavList';
import { CollapseIcon } from './nav/NavIcons';

const W_OPEN = 248;
const W_RAIL = 76;

// Desktop / tablet sidebar: a glass panel that collapses to an icon rail.
export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false); // no width animation on first paint

  useEffect(() => {
    try {
      const saved = localStorage.getItem('tj_sidebar_collapsed');
      if (saved !== null) setCollapsed(saved === 'true');
      else if (window.innerWidth < 1100) setCollapsed(true); // start narrow on tablets
    } catch {}
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const toggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('tj_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  }, []);

  // press [ to collapse or expand
  useEffect(() => {
    function onKey(e) {
      if (e.key !== '[' || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
      toggle();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  const width = collapsed ? W_RAIL : W_OPEN;
  const slide = ready ? 'width 320ms cubic-bezier(.2,.8,.2,1)' : 'none';

  return (
    <>
      {/* takes up the room the fixed panel needs */}
      <div className="hidden flex-shrink-0 md:block" style={{ width, transition: slide }} aria-hidden="true" />

      <aside className="fixed left-0 top-0 z-30 hidden h-[100dvh] flex-col md:flex" style={{ width, transition: slide }} aria-label="Main navigation">
        <div className="absolute inset-0 overflow-hidden border-r border-white/10 bg-black/35 backdrop-blur-2xl">
          <div className="pf-glow absolute -left-16 -top-24 h-56 w-56 rounded-full bg-indigo-500/25 blur-3xl" />
          <div className="pf-glow pf-glow-b absolute -left-20 bottom-8 h-56 w-56 rounded-full bg-violet-500/15 blur-3xl" />
          <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-white/30 to-transparent" />
        </div>

        <div className="relative flex h-full flex-col py-5">
          <div className="flex items-center gap-3 px-5">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-indigo-500/40 to-violet-500/30 font-heading text-sm font-bold text-white shadow-lg shadow-indigo-500/20">
              E
            </div>
            <div
              className="min-w-0 overflow-hidden whitespace-nowrap font-heading text-sm font-semibold text-neutral-50 transition-opacity duration-200"
              style={{ opacity: collapsed ? 0 : 1 }}
            >
              Trade Journal
            </div>
          </div>

          <div className="mt-7">
            <NavList expanded={!collapsed} variant="rail" />
          </div>

          <div className="mt-auto px-3">
            <div className="group relative">
              <button
                type="button"
                onClick={toggle}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-pressed={collapsed}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-neutral-500 outline-none hover:bg-white/5 hover:text-neutral-200 focus-visible:ring-2 focus-visible:ring-indigo-400/60"
              >
                <CollapseIcon size={20} className={`flex-shrink-0 transition-transform duration-300 ease-bouncy ${collapsed ? 'rotate-180' : ''}`} />
                <span
                  className="overflow-hidden whitespace-nowrap text-sm font-medium transition-opacity duration-200"
                  style={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : 'auto' }}
                >
                  Collapse
                </span>
              </button>
              {collapsed && <Tip>Expand sidebar</Tip>}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
