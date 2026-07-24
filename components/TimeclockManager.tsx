'use client';

import { useState, useEffect, useCallback } from 'react';
import { format, addDays, subDays, startOfWeek, startOfMonth, addMonths, subMonths, getDaysInMonth, getDay } from 'date-fns';
import type { EmployeeWeek } from '@/types';
import type { Locale } from 'date-fns';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import clsx from 'clsx';

interface TimeclockRow {
  id: number;
  employee_id: number;
  employee_name: string;
  employee_color: string;
  date: string;
  type: 'arrival' | 'departure' | 'arrival2' | 'departure2';
  clocked_at: string;
}

interface EmployeeTimeclock {
  employee_id: number;
  employee_name: string;
  employee_color: string;
  arrival:    string | null;
  departure:  string | null;
  arrival2:   string | null;
  departure2: string | null;
  scheduledStart: string | null;
  scheduledEnd:   string | null;
  arrivalDiff:   number | null;
  departureDiff: number | null;
}

function toMins(t: string | null): number | null {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function diffLabel(planned: string | null, actual: string | null, onTimeLabel: string): { text: string; cls: string } | null {
  const p = toMins(planned), a = toMins(actual);
  if (p === null || a === null) return null;
  const diff = a - p;
  const abs = Math.abs(diff);
  const text = diff === 0 ? onTimeLabel : diff > 0 ? `+${diff} min` : `${diff} min`;
  const cls = abs <= 5 ? 'text-green-600' : abs <= 15 ? 'text-orange-500' : 'text-red-600';
  return { text, cls };
}

function fmtDate(d: Date, locale: Locale) {
  return format(d, 'EEEE d MMMM yyyy', { locale });
}

export default function TimeclockManager() {
  const { t, dateLocale, daysLetter: DAY_LETTERS, months: MONTHS } = useLanguage();
  const onTimeLabel = t('tc.onTime');
  const dl = (planned: string | null, actual: string | null) => diffLabel(planned, actual, onTimeLabel);
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [entries, setEntries] = useState<TimeclockRow[]>([]);
  const [schedules, setSchedules] = useState<EmployeeWeek[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMonth, setPickerMonth] = useState<Date>(() => startOfMonth(new Date()));

  const load = useCallback(async (date: string) => {
    setLoading(true);
    const weekStart = startOfWeek(new Date(date + 'T00:00:00'), { weekStartsOn: 1 });
    const [tcRes, schedRes] = await Promise.all([
      fetch(`/api/planning/timeclock?date=${date}`),
      fetch(`/api/planning?startDate=${format(weekStart, 'yyyy-MM-dd')}`),
    ]);
    if (tcRes.ok) setEntries(await tcRes.json());
    if (schedRes.ok) setSchedules(await schedRes.json());
    setLoading(false);
  }, []);

  useEffect(() => { load(selectedDate); }, [selectedDate, load]);

  async function handleDelete(id: number) {
    setDeletingId(id);
    await fetch(`/api/planning/timeclock?id=${id}`, { method: 'DELETE' });
    setDeletingId(null);
    load(selectedDate);
  }

  // Build merged rows: one per employee who has either a schedule or a timeclock entry
  const merged: EmployeeTimeclock[] = (() => {
    const map = new Map<number, EmployeeTimeclock>();

    // Add from schedule
    for (const row of schedules) {
      const day = row.days[selectedDate];
      if (!day || day.is_off) continue;
      map.set(row.employee.id, {
        employee_id: row.employee.id,
        employee_name: row.employee.name,
        employee_color: row.employee.color,
        arrival: null, departure: null, arrival2: null, departure2: null,
        scheduledStart: day.start_time,
        scheduledEnd: day.end_time,
        arrivalDiff: null,
        departureDiff: null,
      });
    }

    // Add timeclock entries
    for (const e of entries) {
      if (!map.has(e.employee_id)) {
        map.set(e.employee_id, {
          employee_id: e.employee_id,
          employee_name: e.employee_name,
          employee_color: e.employee_color,
          arrival: null, departure: null, arrival2: null, departure2: null,
          scheduledStart: null, scheduledEnd: null,
          arrivalDiff: null, departureDiff: null,
        });
      }
      const m = map.get(e.employee_id)!;
      if (e.type === 'arrival')    m.arrival    = e.clocked_at;
      if (e.type === 'departure')  m.departure  = e.clocked_at;
      if (e.type === 'arrival2')   m.arrival2   = e.clocked_at;
      if (e.type === 'departure2') m.departure2 = e.clocked_at;
    }

    // Compute diffs
    for (const row of map.values()) {
      const ad = dl(row.scheduledStart, row.arrival);
      const dd = dl(row.scheduledEnd, row.departure);
      row.arrivalDiff = ad ? toMins(row.arrival)! - toMins(row.scheduledStart)! : null;
      row.departureDiff = dd ? toMins(row.departure)! - toMins(row.scheduledEnd)! : null;
    }

    return Array.from(map.values()).sort((a, b) => a.employee_name.localeCompare(b.employee_name));
  })();

  const date = new Date(selectedDate + 'T00:00:00');

  return (
    <div className="p-4 max-w-screen-xl mx-auto">

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <button onClick={() => setSelectedDate(format(subDays(date, 1), 'yyyy-MM-dd'))} className="btn-secondary p-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <button onClick={() => setSelectedDate(format(new Date(), 'yyyy-MM-dd'))} className="btn-secondary px-3 py-2 text-sm">
          {t('common.today')}
        </button>
        <button onClick={() => setSelectedDate(format(addDays(date, 1), 'yyyy-MM-dd'))} className="btn-secondary p-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
        {/* Date label — click to open mini calendar */}
        <div className="relative ml-1">
          <button
            onClick={() => { setPickerMonth(startOfMonth(date)); setShowPicker(p => !p); }}
            className="btn-secondary px-3 py-2 text-sm font-semibold capitalize flex items-center gap-1.5"
          >
            {fmtDate(date, dateLocale)}
            <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {showPicker && (
            <div
              className="absolute top-full left-0 mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-lg p-3 w-64"
              onMouseLeave={() => setShowPicker(false)}
            >
              {/* Month nav */}
              <div className="flex items-center justify-between mb-2">
                <button onClick={() => setPickerMonth(m => subMonths(m, 1))} className="p-1 hover:bg-slate-100 rounded transition-colors">
                  <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <span className="text-sm font-semibold text-slate-700 capitalize">
                  {MONTHS[pickerMonth.getMonth()]} {pickerMonth.getFullYear()}
                </span>
                <button onClick={() => setPickerMonth(m => addMonths(m, 1))} className="p-1 hover:bg-slate-100 rounded transition-colors">
                  <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
              {/* Day headers */}
              <div className="grid grid-cols-7 mb-1">
                {DAY_LETTERS.map((d, i) => (
                  <div key={i} className="text-center text-[10px] font-medium text-slate-400 py-0.5">{d}</div>
                ))}
              </div>
              {/* Day grid */}
              <div className="grid grid-cols-7 gap-px">
                {(() => {
                  const firstDow = (getDay(pickerMonth) + 6) % 7;
                  const total = getDaysInMonth(pickerMonth);
                  const cells: React.ReactNode[] = [];
                  for (let i = 0; i < firstDow; i++) cells.push(<div key={`e${i}`} />);
                  for (let d = 1; d <= total; d++) {
                    const cellDate = new Date(pickerMonth.getFullYear(), pickerMonth.getMonth(), d);
                    const cellStr = format(cellDate, 'yyyy-MM-dd');
                    const todayStr = format(new Date(), 'yyyy-MM-dd');
                    const isSel = cellStr === selectedDate;
                    const isT = cellStr === todayStr;
                    cells.push(
                      <button
                        key={d}
                        onClick={() => { setSelectedDate(cellStr); setShowPicker(false); }}
                        className={clsx(
                          'text-xs rounded py-1 w-full transition-colors',
                          isSel
                            ? 'bg-celadon-500 text-white font-semibold'
                            : isT
                            ? 'bg-taupe text-white font-semibold'
                            : 'hover:bg-slate-100 text-slate-700'
                        )}
                      >
                        {d}
                      </button>
                    );
                  }
                  return cells;
                })()}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="bg-celadon-500 text-white text-sm">
                <th className="py-3 px-4 text-left font-medium sticky left-0 bg-celadon-500 w-36">{t('common.employee')}</th>
                <th className="py-3 px-3 text-center font-medium text-white/70 w-20" title={t('tc.scheduled')}>{t('tc.scheduled')}</th>
                <th className="py-3 px-3 text-center font-medium w-20">{t('tc.arrival')}</th>
                <th className="py-3 px-3 text-center font-medium w-20">{t('tc.lunchStart')}</th>
                <th className="py-3 px-3 text-center font-medium text-white/70 w-16">{t('tc.diff')}</th>
                <th className="py-3 px-3 text-center font-medium w-20">{t('tc.lunchEnd')}</th>
                <th className="py-3 px-3 text-center font-medium w-20">{t('tc.eveningDeparture')}</th>
                <th className="py-3 px-3 text-center font-medium text-white/60 w-20">{t('tc.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-sm">{t('common.loading')}</td>
                </tr>
              ) : merged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-sm">
                    {t('tc.noEntry')}
                  </td>
                </tr>
              ) : (
                merged.map((row, i) => {
                  const arrDiff = dl(row.scheduledStart, row.arrival);
                  const e1 = entries.find(e => e.employee_id === row.employee_id && e.type === 'arrival');
                  const e2 = entries.find(e => e.employee_id === row.employee_id && e.type === 'departure');
                  const e3 = entries.find(e => e.employee_id === row.employee_id && e.type === 'arrival2');
                  const e4 = entries.find(e => e.employee_id === row.employee_id && e.type === 'departure2');
                  const bg = i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50';
                  const bgSticky = i % 2 === 0 ? 'bg-white' : 'bg-slate-50';
                  function ClockCell({ time }: { time: string | null }) {
                    return time
                      ? <span className="text-sm font-semibold text-slate-800">{time}</span>
                      : <span className="text-xs text-slate-200">—</span>;
                  }
                  function DelBtn({ entry }: { entry: typeof e1 }) {
                    if (!entry) return null;
                    return (
                      <button onClick={() => handleDelete(entry.id)} disabled={deletingId === entry.id}
                        className="text-[10px] text-slate-300 hover:text-red-500 px-0.5"
                        title={t('tc.delete', { type: entry.type })}>
                        {deletingId === entry.id ? '…' : '✕'}
                      </button>
                    );
                  }
                  return (
                    <tr key={row.employee_id} className={clsx('border-t border-slate-100', bg)}>
                      <td className={clsx('py-3 px-4 sticky left-0', bgSticky)}>
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-slate-800 text-[10px] font-bold"
                            style={{ backgroundColor: row.employee_color }}>
                            {row.employee_name[0].toUpperCase()}
                          </span>
                          <span className="text-sm font-medium text-slate-800 truncate max-w-[100px]">{row.employee_name}</span>
                        </div>
                      </td>
                      {/* Horaire prévu */}
                      <td className="px-3 py-3 text-center text-xs text-slate-400 whitespace-nowrap">
                        {row.scheduledStart && row.scheduledEnd
                          ? <>{row.scheduledStart}<br/><span className="text-slate-300">→</span><br/>{row.scheduledEnd}</>
                          : '—'}
                      </td>
                      {/* Arrivée matin */}
                      <td className="px-3 py-2 text-center">
                        <ClockCell time={row.arrival} />
                        {arrDiff && <div className={clsx('text-[10px] mt-0.5', arrDiff.cls)}>{arrDiff.text}</div>}
                      </td>
                      {/* Départ déjeuner */}
                      <td className="px-3 py-2 text-center">
                        <ClockCell time={row.departure} />
                      </td>
                      {/* Écart arrivée */}
                      <td className="px-3 py-2 text-center">
                        {arrDiff
                          ? <span className={clsx('text-xs font-semibold', arrDiff.cls)}>{arrDiff.text}</span>
                          : <span className="text-slate-200 text-xs">—</span>}
                      </td>
                      {/* Retour déjeuner */}
                      <td className="px-3 py-2 text-center">
                        <ClockCell time={row.arrival2} />
                      </td>
                      {/* Départ soir */}
                      <td className="px-3 py-2 text-center">
                        <ClockCell time={row.departure2} />
                      </td>
                      {/* Suppression */}
                      <td className="px-2 py-2 text-center">
                        <div className="flex items-center justify-center gap-0.5 flex-wrap">
                          <DelBtn entry={e1} /><DelBtn entry={e2} />
                          <DelBtn entry={e3} /><DelBtn entry={e4} />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        {!loading && merged.length > 0 && (
          <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 text-xs text-slate-400 flex flex-wrap gap-4">
            <span className="text-green-600 font-medium">{t('tc.onTimeLegend')}</span>
            <span className="text-orange-500 font-medium">{t('tc.slightDelay')}</span>
            <span className="text-red-600 font-medium">{t('tc.delay')}</span>
            <span>{t('tc.negative')}</span>
            <span className="text-slate-400">{t('tc.columnsLegend')}</span>
          </div>
        )}
      </div>
    </div>
  );
}
