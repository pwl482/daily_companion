import React, { useEffect, useMemo, useState } from 'react';
import { AppData } from '../../types';
import { isRecurringActiveOnDate } from '../../utils/cronHelper';
import { formatEuro, formatEuroCompact } from '../../utils/dateUtils';
import { TrendingUp, TrendingDown, Check } from 'lucide-react';

interface FinanceEvalTabProps {
  data: AppData;
}

const CATEGORY_COLORS: Record<string, string> = {
  Groceries: '#f59e0b', // phosphor amber (primary)
  Dining: '#fb923c', // warm orange
  Mobility: '#38bdf8', // sky
  Sports: '#34d399', // mint
  Shopping: '#c084fc', // soft violet
  Health: '#2dd4bf', // teal
  Entertainment: '#f472b6', // rose-pink
  Rent: '#60a5fa', // blue
  Utilities: '#facc15', // yellow
  Subscription: '#a78bfa', // indigo-violet
  Other: '#94a3b8', // neutral slate
};

const DEFAULT_PALETTE = [
  '#f59e0b', '#34d399', '#38bdf8', '#fb923c', '#f472b6',
  '#c084fc', '#2dd4bf', '#facc15', '#60a5fa', '#94a3b8',
];

export const FinanceEvalTab: React.FC<FinanceEvalTabProps> = ({ data }) => {
  const [timeRangeMonths, setTimeRangeMonths] = useState<6 | 12>(6);
  const [chartType, setChartType] = useState<'stacked_area' | 'lines'>('stacked_area');
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(5);
  const [selectedYoYIndex, setSelectedYoYIndex] = useState<number>(11);

  // Build available expense categories, always keeping Groceries first
  const allCategories = useMemo(() => {
    const cats = new Set<string>(['Groceries']);

    data.expenses.forEach((e) => {
      if (e.category) cats.add(e.category);
    });

    data.recurring.forEach((r) => {
      if (r.type === 'expense' && r.category) {
        cats.add(r.category);
      }
    });

    return Array.from(cats).sort((a, b) => {
      if (a === 'Groceries') return -1;
      if (b === 'Groceries') return 1;
      return a.localeCompare(b);
    });
  }, [data.expenses, data.recurring]);

  // Default strictly to Groceries only
  const [activeCategories, setActiveCategories] = useState<string[]>(['Groceries']);

  useEffect(() => {
    setSelectedMonthIndex(timeRangeMonths - 1);
  }, [timeRangeMonths]);

  const toggleCategory = (cat: string) => {
    setActiveCategories((prev) => {
      if (prev.includes(cat)) {
        if (prev.length === 1) return prev; // Keep at least one selected
        return prev.filter((c) => c !== cat);
      }
      return [...prev, cat];
    });
  };

  const selectOnlyOrAll = () => {
    if (activeCategories.length === allCategories.length) {
      setActiveCategories(['Groceries']);
    } else {
      setActiveCategories(allCategories);
    }
  };

  const getCategoryColor = (cat: string, idx: number) =>
    CATEGORY_COLORS[cat] || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];

  // Monthly buckets for main trend chart
  const monthlyData = useMemo(() => {
    const buckets: {
      monthKey: string;
      label: string;
      shortLabel: string;
      categories: Record<string, number>;
      totalExpense: number;
    }[] = [];

    const now = new Date();
    for (let i = timeRangeMonths - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      buckets.push({
        monthKey: `${y}-${m}`,
        label: d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }),
        shortLabel: d.toLocaleDateString('en-GB', { month: 'short' }),
        categories: {},
        totalExpense: 0,
      });
    }

    // One-time expenses
    data.expenses.forEach((exp) => {
      if (!activeCategories.includes(exp.category)) return;
      const monthKey = exp.date.slice(0, 7);
      const bucket = buckets.find((b) => b.monthKey === monthKey);
      if (!bucket) return;
      bucket.categories[exp.category] = (bucket.categories[exp.category] || 0) + exp.amount;
      bucket.totalExpense += exp.amount;
    });

    // Recurring expenses
    buckets.forEach((bucket) => {
      const [yStr, mStr] = bucket.monthKey.split('-');
      const y = parseInt(yStr, 10);
      const mIdx = parseInt(mStr, 10) - 1;
      const daysInMonth = new Date(y, mIdx + 1, 0).getDate();

      for (let day = 1; day <= daysInMonth; day++) {
        const dayStr = `${bucket.monthKey}-${String(day).padStart(2, '0')}`;
        data.recurring.forEach((rec) => {
          if (rec.type !== 'expense') return;
          if (!activeCategories.includes(rec.category)) return;
          if (isRecurringActiveOnDate(dayStr, rec.startDate, rec.frequency, rec.endDate)) {
            bucket.categories[rec.category] = (bucket.categories[rec.category] || 0) + rec.amount;
            bucket.totalExpense += rec.amount;
          }
        });
      }
    });

    return buckets;
  }, [data.expenses, data.recurring, timeRangeMonths, activeCategories]);

  const visibleCategories = useMemo(() => {
    return activeCategories.filter((cat) =>
      monthlyData.some((b) => (b.categories[cat] || 0) > 0)
    );
  }, [activeCategories, monthlyData]);

  const summary = useMemo(() => {
    const total = monthlyData.reduce((sum, b) => sum + b.totalExpense, 0);
    const avg = monthlyData.length > 0 ? total / monthlyData.length : 0;
    return { total, avg };
  }, [monthlyData]);

  // SVG dimensions for Chart 1
  const chartW = 600;
  const chartH = 210;
  const padL = 48;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const maxY = useMemo(() => {
    if (chartType === 'stacked_area') {
      const m = Math.max(...monthlyData.map((b) => b.totalExpense), 10);
      return Math.ceil(m * 1.15);
    }
    let m = 10;
    monthlyData.forEach((b) => {
      Object.values(b.categories).forEach((v) => {
        if (v > m) m = v;
      });
    });
    return Math.ceil(m * 1.15);
  }, [monthlyData, chartType]);

  const getX = (idx: number) =>
    monthlyData.length <= 1 ? padL + innerW / 2 : padL + (idx / (monthlyData.length - 1)) * innerW;

  const getY = (val: number) => padT + innerH - (val / maxY) * innerH;

  const stackedAreas = useMemo(() => {
    if (chartType !== 'stacked_area') return [];
    const baseline = new Array(monthlyData.length).fill(0);
    return visibleCategories
      .map((cat, idx) => {
        const color = getCategoryColor(cat, idx);
        const top: { x: number; y: number }[] = [];
        const bot: { x: number; y: number }[] = [];
        monthlyData.forEach((b, mIdx) => {
          const x = getX(mIdx);
          const val = b.categories[cat] || 0;
          bot.push({ x, y: getY(baseline[mIdx]) });
          top.push({ x, y: getY(baseline[mIdx] + val) });
          baseline[mIdx] += val;
        });

        let d = `M ${top[0].x},${top[0].y}`;
        for (let i = 1; i < top.length; i++) d += ` L ${top[i].x},${top[i].y}`;
        for (let i = bot.length - 1; i >= 0; i--) d += ` L ${bot[i].x},${bot[i].y}`;
        d += ' Z';

        return { cat, color, pathD: d };
      })
      .reverse();
  }, [monthlyData, visibleCategories, chartType, maxY]);

  const lineSeries = useMemo(() => {
    if (chartType !== 'lines') return [];
    return visibleCategories.map((cat, idx) => {
      const color = getCategoryColor(cat, idx);
      const pts = monthlyData.map((b, mIdx) => ({
        x: getX(mIdx),
        y: getY(b.categories[cat] || 0),
        val: b.categories[cat] || 0,
      }));
      const pathD = pts.reduce((acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`, '');
      return { cat, color, pts, pathD };
    });
  }, [monthlyData, visibleCategories, chartType, maxY]);

  // Year-over-Year comparison (last 12M vs prior 12M)
  const yoyData = useMemo(() => {
    const now = new Date();
    const calcMonth = (ym: string) => {
      let sum = 0;
      data.expenses.forEach((exp) => {
        if (exp.date.startsWith(ym) && activeCategories.includes(exp.category)) {
          sum += exp.amount;
        }
      });
      const [yStr, mStr] = ym.split('-');
      const y = parseInt(yStr, 10);
      const mIdx = parseInt(mStr, 10) - 1;
      const days = new Date(y, mIdx + 1, 0).getDate();
      for (let d = 1; d <= days; d++) {
        const dayStr = `${ym}-${String(d).padStart(2, '0')}`;
        data.recurring.forEach((rec) => {
          if (rec.type === 'expense' && activeCategories.includes(rec.category)) {
            if (isRecurringActiveOnDate(dayStr, rec.startDate, rec.frequency, rec.endDate)) {
              sum += rec.amount;
            }
          }
        });
      }
      return sum;
    };

    const result = [];
    for (let i = 11; i >= 0; i--) {
      const recent = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const prior = new Date(recent.getFullYear() - 1, recent.getMonth(), 1);
      const rKey = `${recent.getFullYear()}-${String(recent.getMonth() + 1).padStart(2, '0')}`;
      const pKey = `${prior.getFullYear()}-${String(prior.getMonth() + 1).padStart(2, '0')}`;
      const recentVal = calcMonth(rKey);
      const priorVal = calcMonth(pKey);
      const diff = recentVal - priorVal;
      const pct = priorVal > 0 ? (diff / priorVal) * 100 : recentVal > 0 ? 100 : 0;
      result.push({
        label: recent.toLocaleDateString('en-GB', { month: 'short' }),
        rKey,
        recentVal,
        priorVal,
        diff,
        pct,
      });
    }
    return result;
  }, [data.expenses, data.recurring, activeCategories]);

  const yoyMax = useMemo(() => {
    let max = 10;
    yoyData.forEach((m) => {
      if (m.recentVal > max) max = m.recentVal;
      if (m.priorVal > max) max = m.priorVal;
    });
    return Math.ceil(max * 1.15);
  }, [yoyData]);

  // Weekday spending breakdown
  const weekdayTrends = useMemo(() => {
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const sums = [0, 0, 0, 0, 0, 0, 0];
    const counts = [0, 0, 0, 0, 0, 0, 0];

    data.expenses.forEach((exp) => {
      if (!activeCategories.includes(exp.category)) return;
      const d = new Date(exp.date + 'T12:00:00');
      const idx = d.getDay();
      sums[idx] += exp.amount;
      counts[idx] += 1;
    });

    const days = [1, 2, 3, 4, 5, 6, 0].map((idx) => ({
      name: names[idx],
      total: sums[idx],
      count: counts[idx],
    }));

    return {
      days,
      maxTotal: Math.max(...days.map((d) => d.total), 1),
    };
  }, [data.expenses, activeCategories]);

  const activeMonth = monthlyData[Math.min(selectedMonthIndex, monthlyData.length - 1)];
  const activeYoY = yoyData[Math.min(selectedYoYIndex, yoyData.length - 1)];

  const yoyW = 600;
  const yoyH = 190;
  const yoyPadL = 48;
  const yoyPadR = 12;
  const yoyPadT = 14;
  const yoyPadB = 26;
  const yoyInnerW = yoyW - yoyPadL - yoyPadR;
  const yoyInnerH = yoyH - yoyPadT - yoyPadB;
  const groupW = yoyInnerW / 12;
  const barW = Math.max(6, (groupW - 10) / 2);

  return (
    <div className="space-y-5 pb-8">
      {/* Header + Range Toggle */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-mono text-xl sm:text-2xl font-bold text-[#f0f5f2] tracking-tight">
            Trends
          </h1>
          <p className="text-xs font-mono text-[#7c9084] mt-1">
            {activeCategories.length === 1
              ? activeCategories[0]
              : `${activeCategories.length} categories`}
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-[5px] bg-[#131916] border border-[#27342d]">
          {([6, 12] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setTimeRangeMonths(m)}
              className={`min-h-[38px] sm:min-h-[32px] px-3.5 rounded-[3px] font-mono text-xs font-semibold transition-colors cursor-pointer ${
                timeRangeMonths === m
                  ? 'bg-amber-500 text-[#0c100e]'
                  : 'text-[#8ea095] hover:text-[#e6ece8]'
              }`}
            >
              {m}M
            </button>
          ))}
        </div>
      </div>

      {/* Mobile-friendly horizontally scrollable category filter strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
        <button
          type="button"
          onClick={selectOnlyOrAll}
          className="min-h-[40px] px-3 rounded-[5px] border border-[#27342d] bg-[#131916] hover:bg-[#1a231e] text-[#8ea095] hover:text-[#f0f5f2] font-mono text-xs font-medium shrink-0 cursor-pointer transition-colors"
        >
          {activeCategories.length === allCategories.length ? 'Reset' : 'All'}
        </button>

        {allCategories.map((cat, idx) => {
          const isOn = activeCategories.includes(cat);
          const color = getCategoryColor(cat, idx);
          return (
            <button
              key={cat}
              type="button"
              onClick={() => toggleCategory(cat)}
              className={`min-h-[40px] px-3 rounded-[5px] border font-mono text-xs font-medium flex items-center gap-2 shrink-0 cursor-pointer transition-colors ${
                isOn
                  ? 'bg-[#1a231e] text-[#f0f5f2]'
                  : 'bg-[#131916]/60 text-[#708377] border-[#27342d]'
              }`}
              style={isOn ? { borderColor: color } : undefined}
            >
              <span
                className="w-2 h-2 rounded-[2px] shrink-0"
                style={{ backgroundColor: color, opacity: isOn ? 1 : 0.4 }}
              />
              <span>{cat}</span>
              {isOn && <Check className="w-3 h-3 shrink-0" style={{ color }} />}
            </button>
          );
        })}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-[#131916] border border-[#27342d] rounded-md p-4">
          <p className="font-mono text-[11px] text-[#7c9084]">
            Total · {timeRangeMonths}M
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-amber-400 tabular-nums mt-1">
            {formatEuro(summary.total, 0)}
          </p>
        </div>
        <div className="bg-[#131916] border border-[#27342d] rounded-md p-4">
          <p className="font-mono text-[11px] text-[#7c9084]">
            Monthly avg
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#f0f5f2] tabular-nums mt-1">
            {formatEuro(summary.avg, 0)}
          </p>
        </div>
      </div>

      {/* Chart 1: Monthly Evolution */}
      <section className="bg-[#131916] border border-[#27342d] rounded-md p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#202b25]">
          <h2 className="font-mono text-sm font-semibold text-[#f0f5f2]">
            Monthly Spending
          </h2>
          <div className="grid grid-cols-2 p-0.5 rounded-[5px] bg-[#0c100e] border border-[#27342d]">
            <button
              type="button"
              onClick={() => setChartType('stacked_area')}
              className={`min-h-[34px] px-2.5 rounded-[3px] font-mono text-[11px] font-medium cursor-pointer transition-colors ${
                chartType === 'stacked_area'
                  ? 'bg-[#1a231e] text-amber-400'
                  : 'text-[#7c9084] hover:text-[#e6ece8]'
              }`}
            >
              Area
            </button>
            <button
              type="button"
              onClick={() => setChartType('lines')}
              className={`min-h-[34px] px-2.5 rounded-[3px] font-mono text-[11px] font-medium cursor-pointer transition-colors ${
                chartType === 'lines'
                  ? 'bg-[#1a231e] text-amber-400'
                  : 'text-[#7c9084] hover:text-[#e6ece8]'
              }`}
            >
              Lines
            </button>
          </div>
        </div>

        {summary.total === 0 ? (
          <div className="py-10 text-center">
            <p className="font-mono text-sm text-[#8ea095]">
              No spending in {activeCategories.join(', ')} yet.
            </p>
            <p className="text-xs text-[#5d6f64] mt-1">
              Log an expense or select another category above.
            </p>
          </div>
        ) : (
          <>
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Monthly spending trend chart"
            >
              <defs>
                {visibleCategories.map((cat, idx) => {
                  const color = getCategoryColor(cat, idx);
                  return (
                    <linearGradient key={cat} id={`tl-grad-${idx}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity="0.45" />
                      <stop offset="100%" stopColor={color} stopOpacity="0.04" />
                    </linearGradient>
                  );
                })}
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((pct) => {
                const y = padT + innerH * (1 - pct);
                return (
                  <g key={pct}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={padL + innerW}
                      y2={y}
                      stroke="#202b25"
                      strokeDasharray="3,3"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      fill="#7c9084"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {formatEuroCompact(maxY * pct)}
                    </text>
                  </g>
                );
              })}

              {/* Selected column guide */}
              {activeMonth && (
                <line
                  x1={getX(selectedMonthIndex)}
                  y1={padT}
                  x2={getX(selectedMonthIndex)}
                  y2={padT + innerH}
                  stroke="#f59e0b"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                />
              )}

              {chartType === 'stacked_area' &&
                stackedAreas.map((area) => (
                  <path
                    key={area.cat}
                    d={area.pathD}
                    fill={`url(#tl-grad-${visibleCategories.indexOf(area.cat)})`}
                    stroke={area.color}
                    strokeWidth="2"
                  />
                ))}

              {chartType === 'lines' &&
                lineSeries.map((line) => (
                  <g key={line.cat}>
                    <path
                      d={line.pathD}
                      fill="none"
                      stroke={line.color}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {line.pts.map((pt, pIdx) => (
                      <circle
                        key={pIdx}
                        cx={pt.x}
                        cy={pt.y}
                        r={pIdx === selectedMonthIndex ? 4.5 : 3}
                        fill={line.color}
                        stroke="#0c100e"
                        strokeWidth="1.5"
                      />
                    ))}
                  </g>
                ))}

              {monthlyData.map((b, idx) => {
                const x = getX(idx);
                const isSelected = idx === selectedMonthIndex;
                const hitW = innerW / monthlyData.length;
                return (
                  <g key={b.monthKey}>
                    <text
                      x={x}
                      y={chartH - 8}
                      textAnchor="middle"
                      fill={isSelected ? '#fbbf24' : '#7c9084'}
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight={isSelected ? '700' : '400'}
                    >
                      {timeRangeMonths === 12 ? b.shortLabel.slice(0, 1) : b.shortLabel}
                    </text>
                    <rect
                      x={x - hitW / 2}
                      y={padT}
                      width={hitW}
                      height={innerH + padB}
                      fill="transparent"
                      className="cursor-pointer"
                      onClick={() => setSelectedMonthIndex(idx)}
                      onMouseEnter={() => setSelectedMonthIndex(idx)}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Tap-friendly active month readout */}
            {activeMonth && (
              <div className="pt-3 border-t border-[#202b25] flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs text-[#8ea095]">{activeMonth.label}</span>
                  <span className="font-mono text-base font-bold text-amber-400 tabular-nums">
                    {formatEuro(activeMonth.totalExpense)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-[#a5b5ab] tabular-nums">
                  {Object.entries(activeMonth.categories).map(([cat, amt]) => (
                    <span key={cat}>
                      {cat} <strong className="text-[#f0f5f2]">{formatEuro(amt, 0)}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Desktop 2-col bottom row: YoY + Weekday */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chart 2: Year-over-Year */}
        <section className="lg:col-span-7 bg-[#131916] border border-[#27342d] rounded-md p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#202b25]">
            <h2 className="font-mono text-sm font-semibold text-[#f0f5f2]">
              Year over Year
            </h2>
            <div className="flex items-center gap-3 font-mono text-[11px] text-[#8ea095]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-amber-500" />
                Current
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#374a40]" />
                Prior
              </span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${yoyW} ${yoyH}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label="Year over year spending comparison"
          >
            {[0, 0.5, 1].map((pct) => {
              const y = yoyPadT + yoyInnerH * (1 - pct);
              return (
                <g key={pct}>
                  <line
                    x1={yoyPadL}
                    y1={y}
                    x2={yoyPadL + yoyInnerW}
                    y2={y}
                    stroke="#202b25"
                    strokeDasharray="3,3"
                  />
                  <text
                    x={yoyPadL - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill="#7c9084"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {formatEuroCompact(yoyMax * pct)}
                  </text>
                </g>
              );
            })}

            {yoyData.map((m, idx) => {
              const gx = yoyPadL + idx * groupW;
              const isSelected = idx === selectedYoYIndex;
              const hPrior = Math.max(2, (m.priorVal / yoyMax) * yoyInnerH);
              const hCur = Math.max(2, (m.recentVal / yoyMax) * yoyInnerH);
              const xPrior = gx + 4;
              const xCur = xPrior + barW + 2;

              return (
                <g key={m.rKey}>
                  {isSelected && (
                    <rect
                      x={gx + 1}
                      y={yoyPadT}
                      width={groupW - 2}
                      height={yoyInnerH}
                      fill="#1a231e"
                      rx="3"
                    />
                  )}
                  <rect
                    x={xPrior}
                    y={yoyPadT + yoyInnerH - hPrior}
                    width={barW}
                    height={hPrior}
                    fill="#374a40"
                    rx="1.5"
                  />
                  <rect
                    x={xCur}
                    y={yoyPadT + yoyInnerH - hCur}
                    width={barW}
                    height={hCur}
                    fill={isSelected ? '#fbbf24' : '#f59e0b'}
                    rx="1.5"
                  />
                  <text
                    x={gx + groupW / 2}
                    y={yoyH - 8}
                    textAnchor="middle"
                    fill={isSelected ? '#fbbf24' : '#7c9084'}
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight={isSelected ? '700' : '400'}
                  >
                    {m.label.slice(0, 1)}
                  </text>
                  <rect
                    x={gx}
                    y={yoyPadT}
                    width={groupW}
                    height={yoyInnerH + yoyPadB}
                    fill="transparent"
                    className="cursor-pointer"
                    onClick={() => setSelectedYoYIndex(idx)}
                    onMouseEnter={() => setSelectedYoYIndex(idx)}
                  />
                </g>
              );
            })}
          </svg>

          {activeYoY && (
            <div className="pt-3 border-t border-[#202b25] flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums">
              <span className="text-[#c8d4cd]">
                {activeYoY.label} ·{' '}
                <strong className="text-amber-400">{formatEuro(activeYoY.recentVal, 0)}</strong> vs{' '}
                <span className="text-[#7c9084]">{formatEuro(activeYoY.priorVal, 0)}</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  activeYoY.diff > 0 ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {activeYoY.diff > 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {activeYoY.diff >= 0
                  ? `+${formatEuro(activeYoY.diff, 0)}`
                  : `-${formatEuro(Math.abs(activeYoY.diff), 0)}`}{' '}
                ({activeYoY.pct >= 0 ? `+${activeYoY.pct.toFixed(0)}%` : `${activeYoY.pct.toFixed(0)}%`})
              </span>
            </div>
          )}
        </section>

        {/* Chart 3: Spending by Weekday */}
        <section className="lg:col-span-5 bg-[#131916] border border-[#27342d] rounded-md p-4 sm:p-5 space-y-3.5">
          <div className="pb-3 border-b border-[#202b25] flex items-center justify-between">
            <h2 className="font-mono text-sm font-semibold text-[#f0f5f2]">
              By Weekday
            </h2>
            <span className="font-mono text-[11px] text-[#7c9084]">Mon – Sun</span>
          </div>

          <div className="space-y-3">
            {weekdayTrends.days.map((d) => {
              const pct = (d.total / weekdayTrends.maxTotal) * 100;
              const isPeak = d.total > 0 && d.total === weekdayTrends.maxTotal;
              return (
                <div key={d.name} className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                    <span className={isPeak ? 'text-amber-400 font-bold' : 'text-[#c8d4cd]'}>
                      {d.name}
                    </span>
                    <span className="text-[#8ea095]">
                      <strong className="text-[#f0f5f2]">{formatEuro(d.total, 0)}</strong> · {d.count}x
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#0c100e] rounded-[2px] overflow-hidden border border-[#202b25]">
                    <div
                      style={{ width: `${d.total > 0 ? Math.max(4, pct) : 0}%` }}
                      className={`h-full transition-all duration-200 ${
                        isPeak ? 'bg-amber-500' : 'bg-[#3b826a]'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
