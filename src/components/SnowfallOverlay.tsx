import React, { useMemo } from 'react';

interface SnowflakeSpec {
  id: number;
  leftPct: number;
  size: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  opacity: number;
  isStar: boolean;
}

export const SnowfallOverlay: React.FC = () => {
  // Lightweight 14-flake deterministic layout so compositor layer overhead stays minimal
  const flakes = useMemo<SnowflakeSpec[]>(() => {
    const count = 14;
    const list: SnowflakeSpec[] = [];
    for (let i = 0; i < count; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((i * 2333 + 17291) % 233280) / 233280;
      const r3 = ((i * 4517 + 8819) % 233280) / 233280;
      const isStar = i % 4 === 0;
      list.push({
        id: i,
        leftPct: Math.round(r1 * 980) / 10,
        size: isStar ? 10 + Math.round(r2 * 4) : 4 + Math.round(r2 * 3),
        durationSec: 12 + Math.round(r3 * 12),
        delaySec: -Math.round(r2 * 20 * 10) / 10,
        driftPx: (i % 2 === 0 ? 1 : -1) * (16 + Math.round(r3 * 24)),
        opacity: isStar ? 0.52 : 0.38 + r3 * 0.25,
        isStar
      });
    }
    return list;
  }, []);

  return (
    <div
      className="snowfall-layer pointer-events-none fixed inset-0 z-50 overflow-hidden select-none"
      style={{ contain: 'strict' }}
      aria-hidden="true"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="snowfall-flake absolute -top-6"
          style={{
            left: `${flake.leftPct}%`,
            opacity: flake.opacity,
            animationDuration: `${flake.durationSec}s`,
            animationDelay: `${flake.delaySec}s`,
            ['--snow-drift' as string]: `${flake.driftPx}px`
          }}
        >
          {flake.isStar ? (
            <svg
              width={flake.size}
              height={flake.size}
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2V22M2 12H22M4.93 4.93L19.07 19.07M19.07 4.93L4.93 19.07"
                stroke="#DBEAFE"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" />
            </svg>
          ) : (
            <span
              className="block rounded-full bg-sky-100/90"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
};
