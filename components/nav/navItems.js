import { JournalGlyph, TradesGlyph, BrokerGlyph, ProfileGlyph, PlaybookGlyph } from '../AnimeIcons';
import { SubCalendar, SubReview, SubNotes, SubOverview, SubLimits, SubRecord, SubGoal } from './NavIcons';

// `children` are the Journal's own tabs. Their keys match the tab keys in
// app/journal/page.js, so a click can jump straight to that tab.
export const NAV_ITEMS = [
  {
    key: 'journal',
    label: 'Journal',
    icon: JournalGlyph,
    path: '/journal',
    children: [
      { key: 'calendar', label: 'Calendar', icon: SubCalendar },
      { key: 'review', label: 'Review', icon: SubReview },
      { key: 'notes', label: 'Notes', icon: SubNotes },
      { key: 'overview', label: 'Overview', icon: SubOverview },
      { key: 'propfirm', label: 'Limits', icon: SubLimits },
      { key: 'record', label: 'Track record', icon: SubRecord },
      { key: 'goal', label: 'Goal', icon: SubGoal },
    ],
  },
  { key: 'trades', label: 'Trades', icon: TradesGlyph, path: '/trades' },
  { key: 'strategies', label: 'Strategies', icon: PlaybookGlyph, path: '/strategies' },
  { key: 'broker', label: 'Broker', icon: BrokerGlyph, path: '/broker' },
  { key: 'profile', label: 'Profile', icon: ProfileGlyph, path: '/profile' },
];
