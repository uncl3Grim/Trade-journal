'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { format, addMonths, subMonths, addYears, subYears, startOfMonth, endOfMonth, startOfWeek, endOfWeek, isSameMonth } from 'date-fns';
import { supabase } from '../../lib/supabaseClient';
import Calendar from '../../components/Calendar';
import StatsBar from '../../components/StatsBar';
import ReviewPanel from '../../components/ReviewPanel';
import NotesView from '../../components/NotesView';
import AccountSwitcher from '../../components/AccountSwitcher';
import DrawdownStats from '../../components/DrawdownStats';
import DisplayModeToggle from '../../components/DisplayModeToggle';
import PsychologyQuotes from '../../components/PsychologyQuotes';
import PeriodStatsHeader from '../../components/PeriodStatsHeader';
import WeeklyTotals from '../../components/WeeklyTotals';
import LimitsView from '../../components/limits/LimitsView';
import AnimatedOverview from '../../components/AnimatedOverview';
import EquityCurveChart from '../../components/EquityCurveChart';
import WeeklyInsights from '../../components/WeeklyInsights';
import WeeklyRecap from '../../components/WeeklyRecap';
import GoalTracker from '../../components/GoalTracker';
import Exportable, { ExportModeProvider, ExportModeToggle } from '../../components/Exportable';
import SyncStatusWidget from '../../components/SyncStatusWidget';
import AppShell from '../../components/AppShell';
import TrackRecordTab from '../../components/TrackRecordTab';
import AccountSnapshot from '../../components/AccountSnapshot';
import WelcomeHeader from '../../components/WelcomeHeader';
import { computeDailyStats } from '../../lib/dailyStats';
import YearCalendar from '../../components/YearCalendar';
import { applyAccountFilter, computeActiveAccountId } from '../../lib/accountFilter';
import { rMultiple } from '../../lib/tradeMath';
import { formatMoney } from '../../lib/format';
import { fetchAllRows } from '../../lib/fetchAll';
import TodayCard from '../../components/coach/TodayCard';
import JournalReminder from '../../components/coach/JournalReminder';
import { processDays } from '../../lib/coach';

const DEFAULT_ACCOUNT_FILTER = { allSelected: true, selectedIds: [], includeManual: false };

const TABS = [
  { key: 'calendar', label: 'Calendar' },
  { key: 'review', label: 'Review' },
  { key: 'notes', label: 'Notes' },
  { key: 'overview', label: 'Overview' },
  { key: 'propfirm', label: 'Limits' },
  { key: 'record', label: 'Track record' },
  { key: 'goal', label: 'Goal' },
];

export default function JournalPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [month, setMonth] = useState(new Date());
  const [trades, setTrades] = useState([]);
  const [allTrades, setAllTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('calendar');
  const [accounts, setAccounts] = useState([]);
  const [strategies, setStrategies] = useState([]);
  const [defaultRiskAmount, setDefaultRiskAmount] = useState(null);
  const [accountBalance, setAccountBalance] = useState(null);
  const [mode, setMode] = useState('dollar');
  const [ddMode, setDdMode] = useState('trailing');
  const [calendarView, setCalendarView] = useState('month');
  const [accountFilter, setAccountFilter] = useState(DEFAULT_ACCOUNT_FILTER);
  const [showRecap, setShowRecap] = useState(false);
  const [calColor, setCalColor] = useState('pnl');

  useEffect(() => {
    try {
      const savedFilter = localStorage.getItem('tj_account_filter');
      if (savedFilter) setAccountFilter(JSON.parse(savedFilter));
      const savedMode = localStorage.getItem('tj_display_mode');
      if (savedMode) setMode(savedMode);
      const savedDdMode = localStorage.getItem('tj_dd_mode');
      if (savedDdMode) setDdMode(savedDdMode);
      const savedView = localStorage.getItem('tj_calendar_view');
      if (savedView) setCalendarView(savedView);
      const savedMonth = localStorage.getItem('tj_month');
      if (savedMonth) {
        const parsed = new Date(savedMonth);
        if (!isNaN(parsed.getTime())) setMonth(parsed);
      }
    } catch {}
  }, []);

  // The sidebar's Journal submenu jumps straight to a tab (#calendar, #review, #notes, #overview, #propfirm, #record, #goal).
  useEffect(() => {
    const valid = TABS.map((t) => t.key);
    const fromHash = () => {
      const h = window.location.hash.replace('#', '');
      if (valid.includes(h)) setTab(h);
    };
    const fromEvent = (e) => {
      if (valid.includes(e.detail)) setTab(e.detail);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    window.addEventListener('tj:journal-tab', fromEvent);
    return () => {
      window.removeEventListener('hashchange', fromHash);
      window.removeEventListener('tj:journal-tab', fromEvent);
    };
  }, []);

  function selectTab(key) {
    setTab(key);
    try {
      history.replaceState(null, '', `#${key}`);
    } catch {}
    window.dispatchEvent(new CustomEvent('tj:journal-tab', { detail: key }));
  }

  useEffect(() => {
    try {
      localStorage.setItem('tj_account_filter', JSON.stringify(accountFilter));
    } catch {}
  }, [accountFilter]);

  useEffect(() => {
    try {
      localStorage.setItem('tj_display_mode', mode);
    } catch {}
  }, [mode]);

  useEffect(() => {
    try {
      localStorage.setItem('tj_dd_mode', ddMode);
    } catch {}
  }, [ddMode]);

  useEffect(() => {
    try {
      localStorage.setItem('tj_calendar_view', calendarView);
    } catch {}
  }, [calendarView]);

  useEffect(() => {
    try {
      localStorage.setItem('tj_month', month.toISOString());
    } catch {}
  }, [month]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('tj_calendar_color');
      if (saved === 'pnl' || saved === 'process') setCalColor(saved);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('tj_calendar_color', calColor);
    } catch {}
  }, [calColor]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.replace('/login');
      } else {
        setUser(session.user);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace('/login');
    });
    return () => listener.subscription.unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('broker_connections')
      .select(
        'id, broker_server, broker_type, mt5_login, starting_balance, is_prop_firm, daily_loss_limit_pct, max_loss_limit_pct, profit_target_pct, consistency_limit_pct, weekly_loss_limit_pct, max_risk_per_trade_pct, max_trades_per_day, max_loss_streak, min_trading_days, challenge_days, status, last_synced_at, broker_balance, broker_equity, broker_deposits, broker_withdrawals, broker_balance_at'
      )
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        const list = data || [];
        setAccounts(list);
        const validIds = new Set(list.map((a) => a.id));
        setAccountFilter((prev) => {
          if (prev.allSelected) return prev;
          const cleaned = prev.selectedIds.filter((id) => validIds.has(id));
          if (cleaned.length === prev.selectedIds.length) return prev;
          return { ...prev, selectedIds: cleaned };
        });
      });

    supabase
      .from('strategies')
      .select('*')
      .order('created_at', { ascending: true })
      .then(({ data }) => setStrategies(data || []));

    supabase
      .from('user_settings')
      .select('default_risk_amount, account_balance')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        setDefaultRiskAmount(data?.default_risk_amount ?? null);
        setAccountBalance(data?.account_balance ?? null);
      });
  }, [user]);

  const loadTrades = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const rangeStart = startOfWeek(startOfMonth(month));
    const rangeEnd = endOfWeek(endOfMonth(month));

    let query = supabase
      .from('trades')
      .select('*')
      .gte('entry_time', rangeStart.toISOString())
      .lte('entry_time', rangeEnd.toISOString())
      .order('entry_time', { ascending: true })
      .range(0, 9999);

    query = applyAccountFilter(query, accountFilter);

    const { data, error } = await query;
    if (!error) setTrades(data || []);
    setLoading(false);
  }, [user, month, accountFilter]);

  const loadAllTrades = useCallback(async () => {
    if (!user) return;
    // Supabase/PostgREST caps every response at 1000 rows by default, and
    // .range(0, 49999) does NOT lift that cap. Page through the results so
    // large imports (backtests especially) are never silently truncated.
    const { data, error } = await fetchAllRows(() =>
      applyAccountFilter(
        supabase
          .from('trades')
          .select('*')
          .order('entry_time', { ascending: true })
          .order('id', { ascending: true }),
        accountFilter
      )
    );
    if (!error) setAllTrades(data || []);
  }, [user, accountFilter]);

  // Re-read account figures (balance, last synced) after a sync or on return to the tab.
  const loadAccounts = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('broker_connections')
      .select(
        'id, broker_server, broker_type, mt5_login, starting_balance, is_prop_firm, daily_loss_limit_pct, max_loss_limit_pct, profit_target_pct, consistency_limit_pct, weekly_loss_limit_pct, max_risk_per_trade_pct, max_trades_per_day, max_loss_streak, min_trading_days, challenge_days, status, last_synced_at, broker_balance, broker_equity, broker_deposits, broker_withdrawals, broker_balance_at'
      )
      .order('created_at', { ascending: true });
    if (data) setAccounts(data);
  }, [user]);

  // Coming back to this tab (or the app) refreshes everything, so the calendar never
  // lags behind a sync that happened elsewhere.
  useEffect(() => {
    let last = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - last < 60 * 1000) return;
      last = Date.now();
      loadTrades();
      loadAllTrades();
      loadAccounts();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [loadTrades, loadAllTrades, loadAccounts]);

  useEffect(() => {
    loadTrades();
  }, [loadTrades]);

  useEffect(() => {
    loadAllTrades();
  }, [loadAllTrades]);

  const dailyStats = computeDailyStats(trades, defaultRiskAmount);
  const processStats = processDays(trades);
  const activeAccountId = computeActiveAccountId(accountFilter);
  const activeAccountObj = activeAccountId ? accounts.find((a) => a.id === activeAccountId) : null;
  const manualOnly = !accountFilter.allSelected && accountFilter.includeManual && accountFilter.selectedIds.length === 0;
  const startingBalance = activeAccountObj ? activeAccountObj.starting_balance : manualOnly ? accountBalance : null;
  const balanceApplicable = !!activeAccountObj || manualOnly;

  // Stats scoped to only the currently displayed month (trades includes
  // some padding days from adjacent months for the calendar grid, so we
  // filter those out here rather than reusing the array as-is).
  const monthClosedTrades = trades.filter(
    (t) => t.exit_price !== null && t.exit_price !== undefined && t.entry_time && isSameMonth(new Date(t.entry_time), month)
  );
  const yearTrades = allTrades.filter(
    (t) => t.entry_time && new Date(t.entry_time).getFullYear() === month.getFullYear()
  );
  const yearDailyStats = computeDailyStats(yearTrades, defaultRiskAmount);

  const monthPnl = monthClosedTrades.reduce((sum, t) => sum + Number(t.pnl || 0), 0);
  const monthR = monthClosedTrades
    .map((t) => rMultiple(t, defaultRiskAmount))
    .filter((r) => r !== null)
    .reduce((sum, r) => sum + r, 0);

  return (
    <AppShell>
      <ExportModeProvider>
      <div className="max-w-6xl mx-auto px-4 py-6">
        <PsychologyQuotes />
        {/* CHANGED: patterns box only on the Calendar tab */}
        {tab === 'calendar' && <WeeklyInsights trades={allTrades} />}

        <div className="flex items-center justify-between mb-6">
          <WelcomeHeader />
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowRecap(true)}
              className="text-xs font-medium text-white bg-gradient-to-br from-indigo-600 to-violet-600 hover:opacity-90 rounded-lg px-3 py-1.5"
            >
              Weekly recap
            </button>
          </div>
        </div>

        {showRecap && (
          <WeeklyRecap trades={allTrades} defaultRiskAmount={defaultRiskAmount} onClose={() => setShowRecap(false)} userId={user?.id} />
        )}

        {/* CHANGED: Today card only on the Calendar tab */}
        {tab === 'calendar' && <TodayCard trades={allTrades} account={activeAccountObj} />}
        {tab === 'calendar' && <JournalReminder trades={allTrades} />}

        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1" style={{ WebkitOverflowScrolling: 'touch' }}>
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => selectTab(t.key)}
                className={`flex-shrink-0 whitespace-nowrap px-4 py-1.5 rounded-xl text-sm font-medium border transition-all duration-300 ease-bouncy ${
                  tab === t.key
                    ? 'bg-gradient-to-br from-indigo-600 to-violet-600 border-transparent text-white shadow-lg shadow-indigo-600/25 scale-[1.03]'
                    : 'bg-white/[0.04] backdrop-blur-md border-neutral-800/60 text-neutral-400 hover:text-neutral-100 hover:border-neutral-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {['calendar', 'overview', 'goal'].includes(tab) && <ExportModeToggle />}
            <DisplayModeToggle mode={mode} onChange={setMode} />
            {accounts.length > 0 && (
              <AccountSwitcher
                accounts={accounts}
                allSelected={accountFilter.allSelected}
                selectedIds={accountFilter.selectedIds}
                includeManual={accountFilter.includeManual}
                onChange={setAccountFilter}
              />
            )}
          </div>
        </div>

        {tab === 'calendar' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex gap-1 bg-black/25 backdrop-blur-md border border-neutral-800/60 rounded-lg p-0.5" role="group" aria-label="Colour days by">
                  <button
                    onClick={() => setCalColor('pnl')}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${calColor === 'pnl' ? 'bg-white/10 text-neutral-100' : 'text-neutral-500'}`}
                  >
                    P&amp;L
                  </button>
                  <button
                    onClick={() => setCalColor('process')}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${calColor === 'process' ? 'bg-white/10 text-neutral-100' : 'text-neutral-500'}`}
                  >
                    Process
                  </button>
                </div>
                <div className="flex gap-1 bg-black/25 backdrop-blur-md border border-neutral-800/60 rounded-lg p-0.5">
                  <button
                    onClick={() => setCalendarView('month')}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${calendarView === 'month' ? 'bg-white/10 text-neutral-100' : 'text-neutral-500'}`}
                  >
                    Month
                  </button>
                  <button
                    onClick={() => setCalendarView('year')}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${calendarView === 'year' ? 'bg-white/10 text-neutral-100' : 'text-neutral-500'}`}
                  >
                    Year
                  </button>
                </div>
              </div>

              {calendarView === 'month' ? (
                <>
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                    <button
                      onClick={() => setMonth(subMonths(month, 1))}
                      className="px-3 py-1 rounded-xl bg-white/[0.04] backdrop-blur-md border border-neutral-800/60 hover:border-neutral-700 hover:bg-white/[0.08] text-sm text-neutral-300 transition-colors"
                    >
                      ← Prev
                    </button>

                    <div className="relative flex items-center gap-2 cursor-pointer">
                      <input
                        type="month"
                        value={format(month, 'yyyy-MM')}
                        onChange={(e) => {
                          if (e.target.value) setMonth(new Date(`${e.target.value}-01T00:00:00`));
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        aria-label="Jump to month"
                      />
                      <h2 className="font-medium text-neutral-100 whitespace-nowrap pointer-events-none">
                        {format(month, 'MMMM yyyy')}
                      </h2>
                      {monthClosedTrades.length > 0 && (
                        <span
                          className={`text-xs font-medium whitespace-nowrap pointer-events-none ${
                            monthPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {formatMoney(monthPnl)} · {monthR >= 0 ? '+' : ''}
                          {monthR.toFixed(2)}R
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => setMonth(addMonths(month, 1))}
                      className="px-3 py-1 rounded-xl bg-white/[0.04] backdrop-blur-md border border-neutral-800/60 hover:border-neutral-700 hover:bg-white/[0.08] text-sm text-neutral-300 transition-colors"
                    >
                      Next →
                    </button>
                  </div>
                  {loading ? (
                    <p className="text-neutral-500 text-sm">Loading trades…</p>
                  ) : (
                    <Exportable title="Trading calendar" name="calendar">
                      <Calendar
                        month={month}
                        dailyStats={dailyStats}
                        onDayClick={(day) => router.push(`/journal/day/${format(day, 'yyyy-MM-dd')}`)}
                        selectedDate={null}
                        mode={mode}
                        accountBalance={startingBalance}
                        colorBy={calColor}
                        processStats={processStats}
                      />
                    </Exportable>
                  )}
                </>
              ) : (
                <YearCalendar
                  year={month.getFullYear()}
                  dailyStats={yearDailyStats}
                  onMonthClick={(d) => {
                    setMonth(d);
                    setCalendarView('month');
                  }}
                  onDayClick={(day) => router.push(`/journal/day/${format(day, 'yyyy-MM-dd')}`)}
                  onPrevYear={() => setMonth(subYears(month, 1))}
                  onNextYear={() => setMonth(addYears(month, 1))}
                />
              )}
            </div>

            <div>
              <WeeklyTotals month={month} dailyStats={dailyStats} mode={mode} />
            </div>
          </div>
        )}

        {tab === 'overview' && (
          <>
            {activeAccountObj && (
              <SyncStatusWidget account={activeAccountObj} onSynced={() => { loadTrades(); loadAllTrades(); loadAccounts(); }} />
            )}
            <AccountSnapshot trades={allTrades} account={activeAccountObj} startingBalance={startingBalance} />
            <Exportable title="Drawdown and win rate" name="drawdown-winrate">
              <AnimatedOverview trades={allTrades} account={activeAccountObj} startingBalance={startingBalance} ddMode={ddMode} />
            </Exportable>
            <Exportable title="Equity curve" name="equity-curve">
              <EquityCurveChart trades={allTrades} startingBalance={startingBalance} />
            </Exportable>
            <Exportable title="Drawdown" name="drawdown">
            <DrawdownStats
              trades={allTrades}
              defaultRiskAmount={defaultRiskAmount}
              startingBalance={startingBalance}
              balanceApplicable={balanceApplicable}
              account={activeAccountObj}
              mode={ddMode}
              onModeChange={setDdMode}
            />
            </Exportable>
            <Exportable title="Monthly stats" name="monthly-stats">
              <PeriodStatsHeader
                trades={allTrades}
                month={month}
                mode={mode}
                defaultRiskAmount={defaultRiskAmount}
                accountBalance={startingBalance}
              />
            </Exportable>
            <Exportable title="Month at a glance" name="month-glance">
              <StatsBar trades={monthClosedTrades} mode={mode} defaultRiskAmount={defaultRiskAmount} accountBalance={startingBalance} />
            </Exportable>
          </>
        )}

        {tab === 'propfirm' && (
          <LimitsView
            trades={allTrades}
            account={activeAccountObj}
            ddMode={ddMode}
            onModeChange={setDdMode}
            onOpenDay={(day) => router.push(`/journal/day/${day}`)}
            onSetup={() => router.push('/broker')}
          />
        )}

        {tab === 'goal' && <GoalTracker trades={allTrades} account={activeAccountObj} startingBalance={startingBalance} />}

        {tab === 'record' && <TrackRecordTab accounts={accounts} defaultAccountId={activeAccountId} onSetup={() => router.push('/broker')} />}

        {tab === 'review' && <ReviewPanel trades={allTrades} defaultRiskAmount={defaultRiskAmount} mode={mode} />}
        {tab === 'notes' && <NotesView userId={user?.id} accountFilter={accountFilter} accounts={accounts} />}
      </div>
      </ExportModeProvider>
    </AppShell>
  );
}
