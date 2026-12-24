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
  // Deterministic flake layout so renders stay stable without Math.random flicker
  const flakes = useMemo<SnowflakeSpec[]>(() => {
    const count = 42;
    const list: SnowflakeSpec[] = [];
    for (let i = 0; i < count; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((i * 2333 + 17291) % 233280) / 233280;
      const r3 = ((i * 4517 + 8819) % 233280) / 233280;
      const isStar = i % 5 === 0;
      list.push({
        id: i,
        leftPct: Math.round(r1 * 990) / 10,
        size: isStar ? 10 + Math.round(r2 * 5) : 4 + Math.round(r2 * 4),
        durationSec: 11 + Math.round(r3 * 14),
        delaySec: -Math.round(r2 * 22 * 10) / 10,
        driftPx: (i % 2 === 0 ? 1 : -1) * (16 + Math.round(r3 * 30)),
        opacity: isStar ? 0.58 : 0.42 + r3 * 0.28,
        isStar
      });
    }
    return list;
  }, []);

  return (
    <div
      className="snowfall-layer pointer-events-none fixed inset-0 z-50 overflow-hidden select-none"
      aria-hidden="true"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="snowfall-flake absolute -top-6 will-change-transform"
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
              style={{
                filter: 'drop-shadow(0 0 2px rgba(100, 116, 139, 0.35))'
              }}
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
              className="block rounded-full"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                background:
                  'radial-gradient(circle at 35% 35%, #FFFFFF 0%, #E0F2FE 55%, rgba(148, 163, 184, 0.45) 100%)',
                boxShadow: '0 0 4px rgba(148, 163, 184, 0.4)'
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
};
