'use client';

function Svg({ size = 18, className = '', children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const TINT = { fill: 'currentColor', fillOpacity: 0.16 };

export const SubCalendar = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="3" {...TINT} />
    <path d="M8 3v4M16 3v4M3.5 10h17" />
    <circle cx="8.5" cy="14.5" r="0.9" fill="currentColor" />
    <circle cx="12" cy="14.5" r="0.9" fill="currentColor" />
    <circle cx="15.5" cy="14.5" r="0.9" fill="currentColor" />
  </Svg>
);

export const SubReview = (p) => (
  <Svg {...p}>
    <rect x="4" y="12" width="3.5" height="8" rx="1" {...TINT} />
    <rect x="10.25" y="7" width="3.5" height="13" rx="1" {...TINT} />
    <rect x="16.5" y="3.5" width="3.5" height="16.5" rx="1" {...TINT} />
    <path d="M3 20.5h18" />
  </Svg>
);

export const SubNotes = (p) => (
  <Svg {...p}>
    <path d="M6 3h9l4 4v14H6z" {...TINT} />
    <path d="M15 3v4h4M9.5 12h6M9.5 16h3.5" />
  </Svg>
);

export const SubOverview = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2" {...TINT} />
    <rect x="13" y="3.5" width="7.5" height="7.5" rx="2" />
    <rect x="3.5" y="13" width="7.5" height="7.5" rx="2" />
    <rect x="13" y="13" width="7.5" height="7.5" rx="2" {...TINT} />
  </Svg>
);

export const SubLimits = (p) => (
  <Svg {...p}>
    <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z" {...TINT} />
    <path d="M9 12l2 2 4-4" />
  </Svg>
);

export const SubRecord = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="9" r="5.5" {...TINT} />
    <path d="M9 13.5L7.5 21l4.5-2.5 4.5 2.5L15 13.5M10.2 9l1.4 1.4 2.4-2.8" />
  </Svg>
);

export const SubGoal = (p) => (
  <Svg {...p}>
    <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    <path d="M5 4h11l-2 4 2 4H5z" {...TINT} stroke="none" />
  </Svg>
);

export const MenuIcon = (p) => (
  <Svg {...p}>
    <path d="M4 7h16M4 12h11M4 17h16" />
  </Svg>
);

export const CloseIcon = (p) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

export const ChevronDownIcon = (p) => (
  <Svg {...p}>
    <path d="M6 9l6 6 6-6" />
  </Svg>
);

// Sidebar panel with an arrow. Rotate it 180deg for the collapsed state.
export const CollapseIcon = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="4" width="17" height="16" rx="3.5" {...TINT} />
    <path d="M9 4v16M15.5 9.5L13 12l2.5 2.5" />
  </Svg>
);
