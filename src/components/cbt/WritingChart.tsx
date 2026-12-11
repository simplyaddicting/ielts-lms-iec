import React from 'react';
import { WritingChartData } from '../../types';

interface WritingChartProps {
  chart: WritingChartData;
  compact?: boolean;
}

export const WritingChart: React.FC<WritingChartProps> = ({ chart, compact = false }) => {
  if (chart.kind === 'line' && chart.xLabels && chart.series) {
    const W = 460;
    const H = compact ? 190 : 250;
    const padL = 38;
    const padR = 18;
    const padT = 18;
    const padB = 30;
    const maxVal = 70;

    const getX = (i: number) =>
      padL + (i / Math.max(1, chart.xLabels!.length - 1)) * (W - padL - padR);
    const getY = (v: number) => H - padB - (v / maxVal) * (H - padT - padB);

    return (
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="text-center mb-2">
          <div className={`font-bold text-slate-800 ${compact ? 'text-xs' : 'text-sm'}`}>
            {chart.title}
          </div>
          {chart.subtitle && !compact && (
            <div className="text-[11px] text-slate-600">{chart.subtitle}</div>
          )}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
          {[0, 20, 40, 60].map((v) => (
            <g key={v}>
              <line
                x1={padL}
                y1={getY(v)}
                x2={W - padR}
                y2={getY(v)}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text x={padL - 6} y={getY(v) + 4} textAnchor="end" fontSize="10" fill="#64748B">
                {v}%
              </text>
            </g>
          ))}
          {chart.xLabels.map((lbl, i) => (
            <text
              key={lbl}
              x={getX(i)}
              y={H - 8}
              textAnchor="middle"
              fontSize="10"
              fill="#475569"
              fontWeight="600"
            >
              {lbl}
            </text>
          ))}
          {chart.series.map((s) => {
            const pts = s.values.map((v, i) => `${getX(i)},${getY(v)}`).join(' ');
            return (
              <g key={s.name}>
                <polyline
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={pts}
                />
                {s.values.map((v, i) => (
                  <circle key={i} cx={getX(i)} cy={getY(v)} r="3.5" fill={s.color} />
                ))}
              </g>
            );
          })}
        </svg>
        <div className="flex flex-wrap justify-center gap-3 mt-2">
          {chart.series.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (chart.kind === 'bar' && chart.xLabels && chart.series) {
    const W = 460;
    const H = compact ? 190 : 250;
    const padL = 38;
    const padR = 16;
    const padT = 18;
    const padB = 30;
    const maxVal = 70;
    const groupW = (W - padL - padR) / chart.xLabels.length;
    const barW = Math.min(26, (groupW - 20) / chart.series.length);

    const getY = (v: number) => H - padB - (v / maxVal) * (H - padT - padB);

    return (
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className={`text-center font-bold text-slate-800 mb-2 ${compact ? 'text-xs' : 'text-sm'}`}>
          {chart.title}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
          {[0, 20, 40, 60].map((v) => (
            <g key={v}>
              <line x1={padL} y1={getY(v)} x2={W - padR} y2={getY(v)} stroke="#E2E8F0" strokeWidth="1" />
              <text x={padL - 6} y={getY(v) + 4} textAnchor="end" fontSize="10" fill="#64748B">
                {v}%
              </text>
            </g>
          ))}
          {chart.xLabels.map((lbl, gIdx) => {
            const groupCenter = padL + gIdx * groupW + groupW / 2;
            const totalBarsW = chart.series!.length * (barW + 4);
            const startX = groupCenter - totalBarsW / 2;
            return (
              <g key={lbl}>
                {chart.series!.map((s, sIdx) => {
                  const val = s.values[gIdx] || 0;
                  const y = getY(val);
                  const h = H - padB - y;
                  return (
                    <g key={s.name}>
                      <rect
                        x={startX + sIdx * (barW + 4)}
                        y={y}
                        width={barW}
                        height={h}
                        rx="4"
                        fill={s.color}
                      />
                      {!compact && (
                        <text
                          x={startX + sIdx * (barW + 4) + barW / 2}
                          y={y - 4}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="700"
                          fill="#334155"
                        >
                          {val}%
                        </text>
                      )}
                    </g>
                  );
                })}
                <text x={groupCenter} y={H - 8} textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                  {lbl}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="flex flex-wrap justify-center gap-3 mt-2">
          {chart.series.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (chart.kind === 'pie' && chart.pieSlices) {
    const total = chart.pieSlices.reduce((acc, s) => acc + s.value, 0);
    let cumulative = 0;

    const getCoords = (percent: number) => {
      const x = Math.cos(2 * Math.PI * percent);
      const y = Math.sin(2 * Math.PI * percent);
      return [x, y];
    };

    return (
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className={`text-center font-bold text-slate-800 mb-3 ${compact ? 'text-xs' : 'text-sm'}`}>
          {chart.title}
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
          <svg viewBox="-1.1 -1.1 2.2 2.2" className={compact ? 'w-32 h-32' : 'w-44 h-44'} style={{ transform: 'rotate(-90deg)' }}>
            {chart.pieSlices.map((slice) => {
              const startPct = cumulative / total;
              cumulative += slice.value;
              const endPct = cumulative / total;
              const [startX, startY] = getCoords(startPct);
              const [endX, endY] = getCoords(endPct);
              const largeArc = slice.value / total > 0.5 ? 1 : 0;
              const d = `M ${startX} ${startY} A 1 1 0 ${largeArc} 1 ${endX} ${endY} L 0 0`;
              return <path key={slice.label} d={d} fill={slice.color} stroke="#fff" strokeWidth="0.02" />;
            })}
          </svg>
          <div className="space-y-1.5">
            {chart.pieSlices.map((slice) => (
              <div key={slice.label} className="flex items-center gap-2 text-xs">
                <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: slice.color }} />
                <span className="text-slate-700 font-medium">{slice.label}</span>
                <span className="font-bold text-brand-900 ml-auto">{slice.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
