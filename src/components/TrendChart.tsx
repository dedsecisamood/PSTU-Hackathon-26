"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type TrendPoint = {
  id: string;
  t: number; // timestamp of the report date
  value: number;
  dateLabel: string;
  valueLabel: string;
  source: string;
};

const PAD = { left: 44, right: 56, top: 14, bottom: 28 };
const HEIGHT = 190;

function niceTicks(min: number, max: number, count = 3): number[] {
  const span = max - min || Math.abs(max) || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.001; v += step) ticks.push(Number(v.toFixed(6)));
  return ticks;
}

function fmt(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(Math.abs(n) < 10 ? 1 : 0);
}

/**
 * One test, one series: no legend (the card title names it). 2px line, 8px dots
 * with a white ring, the lab's normal range as a light wash, hairline grid,
 * value labelled at the latest point only, crosshair + tooltip on hover/touch.
 */
export function TrendChart({
  points,
  refLow,
  refHigh,
  unit,
  rangeLabel,
}: {
  points: TrendPoint[];
  refLow: number | null;
  refHigh: number | null;
  unit: string;
  rangeLabel: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geo = useMemo(() => {
    const vals = points.map((p) => p.value);
    let lo = Math.min(...vals, refLow ?? Infinity);
    let hi = Math.max(...vals, refHigh ?? -Infinity);
    const pad = (hi - lo || Math.abs(hi) || 1) * 0.15;
    lo -= pad;
    hi += pad;
    const ticks = niceTicks(lo, hi);
    lo = Math.min(lo, ticks[0]);
    hi = Math.max(hi, ticks[ticks.length - 1]);
    const t0 = points[0].t;
    const t1 = points[points.length - 1].t;
    const innerW = width - PAD.left - PAD.right;
    const innerH = HEIGHT - PAD.top - PAD.bottom;
    const x = (t: number) => (t1 === t0 ? PAD.left + innerW / 2 : PAD.left + ((t - t0) / (t1 - t0)) * innerW);
    const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * innerH;
    return { x, y, ticks, innerW, innerH };
  }, [points, refLow, refHigh, width]);

  const { x, y, ticks } = geo;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const last = points[points.length - 1];
  const hasBand = refLow !== null || refHigh !== null;
  const bandTop = y(refHigh ?? ticks[ticks.length - 1]);
  const bandBottom = y(refLow ?? ticks[0]);

  function nearest(clientX: number) {
    const rect = wrap.current!.getBoundingClientRect();
    const px = clientX - rect.left;
    let best = 0;
    points.forEach((p, i) => {
      if (Math.abs(x(p.t) - px) < Math.abs(x(points[best].t) - px)) best = i;
    });
    setActive(best);
  }

  const a = active !== null ? points[active] : null;
  const tipLeft = a ? Math.min(Math.max(x(a.t) - 80, 4), width - 164) : 0;

  return (
    <div
      ref={wrap}
      className="relative select-none"
      onPointerMove={(e) => nearest(e.clientX)}
      onPointerDown={(e) => nearest(e.clientX)}
      onPointerLeave={() => setActive(null)}
    >
      <svg width={width} height={HEIGHT} role="img" aria-label={`${points.length} results, latest ${last.valueLabel} ${unit}`}>
        {hasBand && (
          <rect x={PAD.left} y={bandTop} width={geo.innerW} height={Math.max(0, bandBottom - bandTop)} fill="var(--color-brand)" opacity={0.08} rx={4} />
        )}
        {ticks.map((tk) => (
          <g key={tk}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(tk)} y2={y(tk)} stroke="var(--color-hair)" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(tk)} dy="0.35em" textAnchor="end" className="fill-muted text-[11px] tabular-nums">
              {fmt(tk)}
            </text>
          </g>
        ))}
        {points.length > 1 && (
          <>
            <text x={x(points[0].t)} y={HEIGHT - 8} textAnchor="start" className="fill-muted text-[11px]">
              {points[0].dateLabel}
            </text>
            <text x={x(last.t)} y={HEIGHT - 8} textAnchor="end" className="fill-muted text-[11px]">
              {last.dateLabel}
            </text>
          </>
        )}
        {a && <line x1={x(a.t)} x2={x(a.t)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="var(--color-line)" strokeWidth={1} />}
        <path d={path} fill="none" stroke="var(--color-brand)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle
            key={p.id}
            cx={x(p.t)}
            cy={y(p.value)}
            r={active === i ? 6 : 4.5}
            fill="var(--color-brand)"
            stroke="#fff"
            strokeWidth={2}
          />
        ))}
        <text x={x(last.t) + 10} y={y(last.value)} dy="0.35em" className="fill-ink text-[13px] font-semibold tabular-nums">
          {last.valueLabel}
        </text>
      </svg>
      {hasBand && (
        <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted">
          <span className="inline-block h-2.5 w-4 rounded-sm bg-brand/10" aria-hidden="true" /> {rangeLabel}
          {refLow !== null && refHigh !== null ? ` ${fmt(refLow)}–${fmt(refHigh)} ${unit}` : refLow !== null ? ` ≥ ${fmt(refLow)} ${unit}` : ` ≤ ${fmt(refHigh!)} ${unit}`}
        </p>
      )}
      {a && (
        <div
          className="pointer-events-none absolute top-0 w-40 rounded-xl bg-white px-3 py-2 text-[12.5px] shadow-[var(--shadow-lift)] ring-1 ring-black/5"
          style={{ left: tipLeft }}
        >
          <p className="text-muted">{a.dateLabel}</p>
          <p className="text-[15px] font-semibold text-ink">
            {a.valueLabel} <span className="text-[12px] font-normal text-muted">{unit}</span>
          </p>
          <p className="truncate text-muted">{a.source}</p>
        </div>
      )}
    </div>
  );
}
