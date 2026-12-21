"use client";

import { cn } from "@/lib/utils";

export function BarChart({
  data,
  label,
  className,
}: {
  data: { label: string; value: number; color?: string }[];
  label: string;
  className?: string;
}) {
  const max = Math.max(1, ...data.map((item) => item.value));

  return (
    <div className={cn("border border-midnight/12 bg-white p-6", className)}>
      <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-stone">
        {label}
      </p>
      <div className="mt-6 flex h-48 items-end gap-3">
        {data.map((item) => (
          <div
            key={item.label}
            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
          >
            <span className="font-sans text-[10px] text-charcoal/70">
              {item.value}
            </span>
            <div
              className="w-full transition-all duration-500"
              style={{
                height: `${Math.max(4, (item.value / max) * 100)}%`,
                backgroundColor: item.color ?? "#c8a96b",
              }}
              role="img"
              aria-label={`${item.label}: ${item.value}`}
            />
            <span className="text-center font-sans text-[9px] uppercase tracking-[0.14em] text-stone">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DonutChart({
  segments,
  label,
  className,
}: {
  segments: { label: string; value: number; color: string }[];
  label: string;
  className?: string;
}) {
  const total = Math.max(
    1,
    segments.reduce((sum, segment) => sum + segment.value, 0),
  );
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offsets = segments.map((_, index) =>
    segments
      .slice(0, index)
      .reduce(
        (sum, segment) => sum + (segment.value / total) * circumference,
        0,
      ),
  );

  return (
    <div className={cn("border border-midnight/12 bg-white p-6", className)}>
      <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-stone">
        {label}
      </p>
      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
        <svg
          viewBox="0 0 140 140"
          className="h-40 w-40 -rotate-90"
          role="img"
          aria-label={`${label}: ${segments
            .map((segment) => `${segment.label} ${segment.value}`)
            .join(", ")}`}
        >
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#e7dfd1"
            strokeWidth="22"
          />
          {segments.map((segment, index) => {
            const length = (segment.value / total) * circumference;
            const currentOffset = offsets[index];
            return (
              <circle
                key={segment.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth="22"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-currentOffset}
              />
            );
          })}
        </svg>
        <ul className="w-full space-y-3">
          {segments.map((segment) => (
            <li
              key={segment.label}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <span className="flex items-center gap-2 text-charcoal/70">
                <span
                  aria-hidden="true"
                  className="h-3 w-3"
                  style={{ backgroundColor: segment.color }}
                />
                {segment.label}
              </span>
              <span className="text-midnight">
                {segment.value} · {Math.round((segment.value / total) * 100)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function LineChart({
  data,
  label,
  className,
}: {
  data: { date: string; count: number }[];
  label: string;
  className?: string;
}) {
  const max = Math.max(1, ...data.map((item) => item.count));
  const width = 560;
  const height = 180;
  const points =
    data.length === 1
      ? `0,${height - (data[0].count / max) * (height - 20)} ${width},${height - (data[0].count / max) * (height - 20)}`
      : data
          .map((item, index) => {
            const x = (index / (data.length - 1)) * width;
            const y = height - (item.count / max) * (height - 20);
            return `${x},${y}`;
          })
          .join(" ");

  return (
    <div className={cn("border border-midnight/12 bg-white p-6", className)}>
      <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-stone">
        {label}
      </p>
      {data.length === 0 ? (
        <p className="mt-8 text-sm text-charcoal/55">
          No booking activity to chart yet.
        </p>
      ) : (
        <div className="mt-6">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`${label}: ${data
              .map((item) => `${item.date} ${item.count}`)
              .join(", ")}`}
            className="h-auto w-full"
          >
            <polyline
              points={points}
              fill="none"
              stroke="#c8a96b"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {data.map((item, index) => {
              const x =
                data.length === 1 ? width / 2 : (index / (data.length - 1)) * width;
              const y = height - (item.count / max) * (height - 20);
              return (
                <g key={item.date}>
                  <circle cx={x} cy={y} r="5" fill="#0b0b0b" />
                  <text
                    x={x}
                    y={height - 2}
                    textAnchor="middle"
                    fill="#777169"
                    fontSize="10"
                    fontFamily="Arial, sans-serif"
                  >
                    {item.date.slice(5)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}

export default BarChart;