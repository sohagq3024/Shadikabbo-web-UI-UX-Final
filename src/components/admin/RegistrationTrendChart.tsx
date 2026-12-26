import React, { useMemo, useState } from 'react';

type TrendPoint = { date: string; label: string; count: number };

interface RegistrationTrendChartProps {
  points: TrendPoint[];
}

export const RegistrationTrendChart: React.FC<RegistrationTrendChartProps> = ({ points }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { maxTick, yTicks, total, today, diff, prev } = useMemo(() => {
    const rawMax = Math.max(1, ...points.map((p) => p.count));
    const step = rawMax <= 4 ? 1 : rawMax <= 10 ? 2 : Math.ceil(rawMax / 4);
    const top = Math.ceil(rawMax / step) * step;
    const ticks: number[] = [];
    for (let v = 0; v <= top; v += step) ticks.push(v);
    if (ticks.length > 5) {
      ticks.length = 0;
      const bigStep = Math.ceil(top / 3);
      for (let v = 0; v <= top; v += bigStep) ticks.push(v);
      if (ticks[ticks.length - 1] < top) ticks.push(top);
    }
    const sum = points.reduce((s, p) => s + p.count, 0);
    const t = points[points.length - 1]?.count ?? 0;
    const p = points[points.length - 2]?.count ?? 0;
    return { maxTick: Math.max(1, top), yTicks: ticks, total: sum, today: t, diff: t - p, prev: p };
  }, [points]);

  const activeIdx = hoveredIdx !== null ? hoveredIdx : points.length > 0 ? points.length - 1 : null;
  const lastIndex = points.length - 1;
  const todayLabel = points[lastIndex]?.label || 'Today';

  return (
    <div className="space-y-4">
      {/* Compact SaaS metric pills matching the reference layout */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center rounded-full bg-[#EEF1FA] px-2.5 py-1 font-bold text-[#1F2687] tabular-nums">
          {total} new
        </span>
        <span className="inline-flex items-center rounded-full border border-[#E3E7F2] bg-[#F8FAFE] px-2.5 py-1 font-semibold text-[#333B5C] tabular-nums">
          Today: {today}
        </span>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-1 font-semibold tabular-nums ${
            diff > 0
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : diff < 0
                ? 'border-[#FECDD3] bg-[#FFF1F2] text-[#D91B2B]'
                : 'border-[#E3E7F2] bg-[#F8FAFE] text-[#555E7A]'
          }`}
        >
          {diff === 0 ? 'Same as yesterday' : `${diff > 0 ? '+' : ''}${diff} vs yesterday (${prev})`}
        </span>
      </div>

      {/* Responsive CSS bar chart with dashed Y gridlines & interactive tooltip */}
      <div className="w-full overflow-x-auto pb-1">
        <div
          className="relative min-w-[440px] sm:min-w-0 pt-9 pb-7 pl-7 pr-2"
          role="img"
          aria-label={`New registrations over the last ${points.length} days`}
        >
          {/* Plot area */}
          <div className="relative h-[190px] sm:h-[220px] w-full">
            {/* Dashed horizontal gridlines + Y-axis labels */}
            {yTicks.map((tick) => {
              const pct = (tick / maxTick) * 100;
              return (
                <div
                  key={tick}
                  className="pointer-events-none absolute inset-x-0 flex items-center"
                  style={{ bottom: `${pct}%` }}
                >
                  <span className="absolute -left-7 w-5 text-right text-[11px] font-medium text-[#8B93B0] tabular-nums">
                    {tick}
                  </span>
                  <div
                    className={`w-full border-t ${
                      tick === 0 ? 'border-[#DCE1F0]' : 'border-dashed border-[#E8ECF4]'
                    }`}
                  />
                </div>
              );
            })}

            {/* Bars */}
            <div className="relative z-10 flex h-full items-end justify-between gap-2 sm:gap-3 px-1 sm:px-2">
              {points.map((p, i) => {
                const isToday = i === lastIndex;
                const isActive = activeIdx === i;
                const heightPct = p.count > 0 ? Math.max(8, (p.count / maxTick) * 100) : 2;
                return (
                  <button
                    key={p.date}
                    type="button"
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onFocus={() => setHoveredIdx(i)}
                    onBlur={() => setHoveredIdx(null)}
                    aria-label={`${isToday ? 'Today' : p.label}: ${p.count} registration${p.count === 1 ? '' : 's'}`}
                    className="group relative flex h-full flex-1 flex-col items-center justify-end focus:outline-none cursor-pointer"
                  >
                    {/* Callout tooltip shown on Today by default or hovered bar */}
                    {isActive && (
                      <div
                        className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#11165A] px-2 py-1 text-[10.5px] font-bold text-white shadow-md tabular-nums z-20 transition-all duration-150"
                        style={{ bottom: `calc(${heightPct}% + 24px)` }}
                      >
                        {isToday ? 'Today' : p.label} · {p.count}
                        <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#11165A]" />
                      </div>
                    )}

                    {/* Value count label directly above bar */}
                    <span
                      className={`mb-1.5 text-[11px] font-bold tabular-nums transition-colors ${
                        isActive ? 'text-[#11165A]' : 'text-[#475273]'
                      }`}
                    >
                      {p.count}
                    </span>

                    {/* Bar pill */}
                    <div
                      className={`w-full max-w-[44px] rounded-t-lg transition-all duration-300 ease-out ${
                        isToday
                          ? 'bg-[#D91B2B] shadow-[0_6px_16px_-8px_rgba(217,27,43,0.6)] group-hover:brightness-110'
                          : 'bg-[#141B62] group-hover:bg-[#1F2687]'
                      } ${p.count === 0 ? 'opacity-25' : 'opacity-100'}`}
                      style={{ height: `${heightPct}%` }}
                    />

                    {/* X-axis label */}
                    <span
                      className={`absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10.5px] sm:text-[11px] ${
                        isToday ? 'font-bold text-[#11165A]' : 'font-medium text-[#64708F]'
                      }`}
                    >
                      {isToday ? 'Today' : p.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom legend */}
      <div className="flex flex-wrap items-center gap-4 border-t border-[#F1F4FA] pt-3 text-[11.5px] font-medium text-[#555E7A]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#141B62]" aria-hidden="true" />
          Previous days
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D91B2B]" aria-hidden="true" />
          Today ({todayLabel})
        </span>
      </div>
    </div>
  );
};
