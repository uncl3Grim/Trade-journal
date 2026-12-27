'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { NAV_ITEMS } from './navItems';
import { ChevronDownIcon } from './NavIcons';

const SPRING = 'cubic-bezier(.34,1.3,.64,1)';
const JOURNAL = NAV_ITEMS.find((i) => i.key === 'journal');
const JOURNAL_TABS = JOURNAL.children.map((c) => c.key);

const GLASS = 'border border-white/10 bg-neutral-900/80 backdrop-blur-2xl shadow-2xl shadow-black/40';

// Which Journal tab is showing, kept in sync through the URL hash and a custom event.
function useJournalTab(pathname) {
  const [tab, setTab] = useState('calendar');
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace('#', '');
      setTab(JOURNAL_TABS.includes(h) ? h : 'calendar');
    };
    read();
    const onEvt = (e) => {
      if (JOURNAL_TABS.includes(e.detail)) setTab(e.detail);
    };
    window.addEventListener('hashchange', read);
    window.addEventListener('tj:journal-tab', onEvt);
    return () => {
      window.removeEventListener('hashchange', read);
      window.removeEventListener('tj:journal-tab', onEvt);
    };
  }, [pathname]);
  return [tab, setTab];
}

// Little label that slides out beside a collapsed icon.
export function Tip({ children }) {
  return (
    <span
      role="tooltip"
      className={`pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-100 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-hover:delay-150 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 ${GLASS}`}
    >
      <span className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 border-b border-l border-white/10 bg-neutral-900" />
      {children}
    </span>
  );
}

// The expandable list of sub-pages, with its own sliding highlight.
function SubMenu({ item, open, activeChild, onPick, big }) {
  const listRef = useRef(null);
  const refs = useRef({});
  const [pill, setPill] = useState(null);
  const [ready, setReady] = useState(false);

  const measure = useCallback(() => {
    const el = activeChild ? refs.current[activeChild] : null;
    setPill(el ? { top: el.offsetTop, height: el.offsetHeight } : null);
  }, [activeChild]);

  useLayoutEffect(measure, [measure, open]);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div
      id={`sub-${item.key}`}
      className="grid"
      style={{ gridTemplateRows: open ? '1fr' : '0fr', opacity: open ? 1 : 0, transition: 'grid-template-rows 320ms cubic-bezier(.2,.8,.2,1), opacity 240ms ease' }}
    >
      <div className="min-h-0 overflow-hidden">
        <ul ref={listRef} className="relative mb-1 ml-[1.7rem] mt-1 space-y-0.5 border-l border-white/10 pl-2">
          {pill && (
            <span
              className="pointer-events-none absolute left-0 right-0 top-0"
              style={{ transform: `translateY(${pill.top}px)`, height: pill.height, transition: ready ? `transform 360ms ${SPRING}, height 360ms ease` : 'none' }}
            >
              <span className="absolute inset-y-0 left-2 right-0 rounded-lg border border-indigo-400/20 bg-indigo-500/15" />
              <span className="absolute -left-px inset-y-1.5 w-0.5 rounded-full bg-gradient-to-b from-indigo-300 to-violet-400" />
            </span>
          )}
          {item.children.map((c, i) => {
            const Icon = c.icon;
            const on = activeChild === c.key;
            return (
              <li
                key={c.key}
                style={{ opacity: open ? 1 : 0, transform: open ? 'none' : 'translateX(-8px)', transition: `opacity 260ms ease ${open ? 60 + i * 40 : 0}ms, transform 300ms ${SPRING} ${open ? 60 + i * 40 : 0}ms` }}
              >
                <button
                  type="button"
                  ref={(el) => (refs.current[c.key] = el)}
                  onClick={() => onPick(c)}
                  tabIndex={open ? 0 : -1}
                  aria-current={on ? 'true' : undefined}
                  className={`relative z-10 flex w-full items-center gap-2.5 rounded-lg px-2.5 ${big ? 'py-2.5 text-[14px]' : 'py-2 text-[13px]'} text-left outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
                    on ? 'text-neutral-50' : 'text-neutral-400 hover:text-neutral-100'
                  }`}
                >
                  <Icon size={15} className={`flex-shrink-0 transition-transform duration-300 ${on ? 'scale-110 text-indigo-300' : ''}`} />
                  <span className="whitespace-nowrap">{c.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

// The navigation list used by BOTH the desktop sidebar and the mobile drawer.
//  expanded: show labels and inline submenus. Collapsed shows icons, tooltips and flyouts.
//  variant:  'rail' (desktop) or 'drawer' (mobile, larger tap targets)
export default function NavList({ expanded = true, variant = 'rail', onNavigate }) {
  const router = useRouter();
  const pathname = usePathname();
  const [jTab, setJTab] = useJournalTab(pathname);
  const [open, setOpen] = useState({});
  const [pill, setPill] = useState(null);
  const [ready, setReady] = useState(false);
  const navRef = useRef(null);
  const rowRefs = useRef({});
  const big = variant === 'drawer';

  const activeKey = NAV_ITEMS.find((i) => pathname?.startsWith(i.path))?.key || null;
  const onJournalHome = pathname === JOURNAL.path;

  // open the submenu of the page you are on
  useEffect(() => {
    if (activeKey && NAV_ITEMS.find((i) => i.key === activeKey)?.children) setOpen((o) => ({ ...o, [activeKey]: true }));
  }, [activeKey]);

  const measure = useCallback(() => {
    const el = activeKey ? rowRefs.current[activeKey] : null;
    if (!el) return setPill(null);
    setPill((p) => (p && p.top === el.offsetTop && p.height === el.offsetHeight ? p : { top: el.offsetTop, height: el.offsetHeight }));
  }, [activeKey]);

  useLayoutEffect(measure, [measure, expanded, open, pathname]);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure); // follows the list while a submenu slides open or shut
    ro.observe(nav);
    return () => ro.disconnect();
  }, [measure]);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  function go(item, child) {
    onNavigate?.();
    if (!child) {
      router.push(item.path);
      return;
    }
    if (onJournalHome) {
      window.dispatchEvent(new CustomEvent('tj:journal-tab', { detail: child.key }));
      setJTab(child.key);
    } else {
      router.push(`${item.path}#${child.key}`);
    }
  }

  const toggle = (key) => setOpen((o) => ({ ...o, [key]: !o[key] }));

  return (
    <div className="px-3">
      <ul ref={navRef} className="relative flex flex-col gap-1">
        {pill && (
          <span
            className="pointer-events-none absolute left-0 top-0 w-full rounded-xl border border-white/10 bg-white/[0.09] shadow-[0_8px_30px_-12px_rgba(99,102,241,0.7)]"
            style={{ transform: `translateY(${pill.top}px)`, height: pill.height, transition: ready ? `transform 380ms ${SPRING}, height 380ms ease` : 'none' }}
          >
            <span className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-indigo-300 to-violet-400" />
          </span>
        )}

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;
          const kids = item.children;
          const isOpen = !!open[item.key];

          return (
            <li key={item.key}>
              <div ref={(el) => (rowRefs.current[item.key] = el)} className="group relative">
                <button
                  type="button"
                  onClick={() => go(item)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  className={`relative z-10 flex w-full items-center gap-3 rounded-xl px-4 ${big ? 'py-3' : 'py-2.5'} text-left outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
                    kids && expanded ? 'pr-11' : ''
                  } ${isActive ? 'text-neutral-50' : 'text-neutral-400 hover:text-neutral-100'}`}
                >
                  <Icon
                    size={20}
                    className={`flex-shrink-0 transition-transform duration-300 ease-bouncy ${
                      isActive ? 'scale-110 text-indigo-300' : 'group-hover:-translate-y-0.5 group-hover:scale-110'
                    }`}
                  />
                  <span
                    className={`overflow-hidden whitespace-nowrap font-medium transition-[opacity,transform] duration-200 ${big ? 'text-[15px]' : 'text-sm'}`}
                    style={{ opacity: expanded ? 1 : 0, transform: expanded ? 'none' : 'translateX(-6px)', width: expanded ? 'auto' : 0 }}
                  >
                    {item.label}
                  </span>
                </button>

                {kids && expanded && (
                  <button
                    type="button"
                    onClick={() => toggle(item.key)}
                    aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${item.label} menu`}
                    aria-expanded={isOpen}
                    aria-controls={`sub-${item.key}`}
                    className="absolute inset-y-0 right-2 z-20 my-auto flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 outline-none hover:bg-white/10 hover:text-neutral-200 focus-visible:ring-2 focus-visible:ring-indigo-400/60"
                  >
                    <ChevronDownIcon size={16} className={`transition-transform duration-300 ease-bouncy ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                )}

                {/* collapsed rail: tooltip, or a flyout when the item has sub-pages */}
                {!expanded && !kids && <Tip>{item.label}</Tip>}
                {!expanded && kids && (
                  <div className="pointer-events-none absolute left-full top-0 z-50 -translate-x-1 pl-3 opacity-0 transition-all duration-200 group-focus-within:pointer-events-auto group-focus-within:translate-x-0 group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:translate-x-0 group-hover:opacity-100">
                    <div className={`min-w-[11.5rem] rounded-2xl p-1.5 ${GLASS}`}>
                      <div className="px-2.5 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">{item.label}</div>
                      {kids.map((c) => {
                        const CIcon = c.icon;
                        const on = isActive && onJournalHome && jTab === c.key;
                        return (
                          <button
                            key={c.key}
                            type="button"
                            onClick={() => go(item, c)}
                            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
                              on ? 'bg-indigo-500/15 text-neutral-50' : 'text-neutral-400 hover:bg-white/5 hover:text-neutral-100'
                            }`}
                          >
                            <CIcon size={15} className={on ? 'text-indigo-300' : ''} />
                            {c.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {kids && expanded && (
                <SubMenu item={item} open={isOpen} activeChild={isActive && onJournalHome ? jTab : null} onPick={(c) => go(item, c)} big={big} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
