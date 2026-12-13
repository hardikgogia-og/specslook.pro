import React, { useState, useEffect } from 'react';

// Magnitude options (0.00 to 12.00 for SPH, 0.00 to 6.00 for CYL) in 0.25 D steps
export const SPH_MAGNITUDES: string[] = (() => {
  const opts: string[] = [];
  for (let val = 0; val <= 12.0; val += 0.25) {
    opts.push(val.toFixed(2));
  }
  return opts;
})();

export const CYL_MAGNITUDES: string[] = (() => {
  const opts: string[] = [];
  for (let val = 0; val <= 6.0; val += 0.25) {
    opts.push(val.toFixed(2));
  }
  return opts;
})();

// Axis options (0° and 1° to 180°)
export const AXIS_OPTIONS: string[] = (() => {
  const opts: string[] = ['0°'];
  for (let i = 1; i <= 180; i += 1) {
    opts.push(`${i}°`);
  }
  return opts;
})();

// Near Vision Addition (ADD) — Always positive (+) for Bifocal / Progressive only
export const POSITIVE_ADD_OPTIONS: string[] = [
  '+0.75',
  '+1.00',
  '+1.25',
  '+1.50',
  '+1.75',
  '+2.00',
  '+2.25',
  '+2.50',
  '+2.75',
  '+3.00',
  '+3.50'
];

export const PD_OPTIONS: string[] = [
  '63 mm (Standard)',
  '54 mm',
  '56 mm',
  '58 mm',
  '59 mm',
  '60 mm',
  '61 mm',
  '62 mm',
  '63 mm',
  '64 mm',
  '65 mm',
  '66 mm',
  '67 mm',
  '68 mm',
  '70 mm',
  '72 mm',
  '74 mm'
];

export function isBifocalOrProgressiveLens(lensNameOrType?: string, visionType?: string): boolean {
  if (visionType === 'bifocal' || visionType === 'progressive') return true;
  return /bifocal|bi-focal|progressive/i.test(String(lensNameOrType || ''));
}

function parseSignedPower(raw: string): { sign: '-' | '+'; magnitude: string } {
  const trimmed = String(raw || '0.00').trim();
  const sign: '-' | '+' = trimmed.startsWith('+') ? '+' : '-';
  const num = Math.abs(parseFloat(trimmed));
  if (isNaN(num) || num === 0) {
    return { sign, magnitude: '0.00' };
  }
  // Round to nearest 0.25 step so select always matches an option cleanly
  const snapped = Math.round(num * 4) / 4;
  return { sign, magnitude: snapped.toFixed(2) };
}

interface SignedPowerDropdownProps {
  value: string;
  onChange: (nextVal: string) => void;
  type: 'sph' | 'cyl';
  ariaLabelPrefix?: string;
}

export const SignedPowerDropdown: React.FC<SignedPowerDropdownProps> = ({
  value,
  onChange,
  type,
  ariaLabelPrefix = 'Power'
}) => {
  const parsed = parseSignedPower(value);
  const [preferredSign, setPreferredSign] = useState<'-' | '+'>(parsed.sign);

  useEffect(() => {
    const p = parseSignedPower(value);
    if (p.magnitude !== '0.00') {
      setPreferredSign(p.sign);
    }
  }, [value]);

  const activeSign: '-' | '+' = parsed.magnitude === '0.00' ? preferredSign : parsed.sign;
  const magnitudes = type === 'sph' ? SPH_MAGNITUDES : CYL_MAGNITUDES;

  const handleSignChange = (nextSign: '-' | '+') => {
    setPreferredSign(nextSign);
    if (parsed.magnitude === '0.00') {
      onChange('0.00');
    } else {
      onChange(`${nextSign}${parsed.magnitude}`);
    }
  };

  const handleMagnitudeChange = (nextMag: string) => {
    if (nextMag === '0.00') {
      onChange('0.00');
    } else {
      onChange(`${activeSign}${nextMag}`);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <select
        aria-label={`${ariaLabelPrefix} Sign`}
        value={activeSign}
        onChange={(e) => handleSignChange(e.target.value === '+' ? '+' : '-')}
        className="w-[88px] shrink-0 p-2 border border-neutral-300 rounded-xs font-mono text-xs font-bold bg-white text-neutral-900 focus:outline-none focus:border-neutral-900 cursor-pointer"
      >
        <option value="-">- Minus</option>
        <option value="+">+ Plus</option>
      </select>
      <select
        aria-label={`${ariaLabelPrefix} Value`}
        value={magnitudes.includes(parsed.magnitude) ? parsed.magnitude : '0.00'}
        onChange={(e) => handleMagnitudeChange(e.target.value)}
        className="flex-1 min-w-0 p-2 border border-neutral-300 rounded-xs font-mono text-xs font-bold bg-white text-neutral-900 focus:outline-none focus:border-neutral-900 cursor-pointer"
      >
        {magnitudes.map((mag) => (
          <option key={`${type}-${mag}`} value={mag}>
            {mag === '0.00' ? '0.00' : `${activeSign}${mag}`}
          </option>
        ))}
      </select>
    </div>
  );
};

interface PositiveAddDropdownProps {
  value: string;
  onChange: (nextVal: string) => void;
  allowDefer?: boolean;
  deferLabel?: string;
  ariaLabelPrefix?: string;
}

export const PositiveAddDropdown: React.FC<PositiveAddDropdownProps> = ({
  value,
  onChange,
  allowDefer = false,
  deferLabel = 'Select at Checkout',
  ariaLabelPrefix = 'Near ADD'
}) => {
  const safeVal = allowDefer
    ? (POSITIVE_ADD_OPTIONS.includes(value) ? value : '')
    : (POSITIVE_ADD_OPTIONS.includes(value) ? value : '+1.00');

  return (
    <div className="flex items-center gap-1.5">
      <select
        aria-label={`${ariaLabelPrefix} Sign`}
        value="+"
        disabled
        title="Near Vision ADD power is always positive (+)"
        className="w-[88px] shrink-0 p-2 border border-blue-200 rounded-xs font-mono text-xs font-black bg-blue-50 text-blue-900 cursor-not-allowed"
      >
        <option value="+">+ Plus</option>
      </select>
      <select
        aria-label={`${ariaLabelPrefix} Value`}
        value={safeVal}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 min-w-0 p-2 border border-blue-300 rounded-xs font-mono text-xs font-bold bg-white text-neutral-900 focus:outline-none focus:border-blue-600 cursor-pointer"
      >
        {allowDefer && <option value="">{deferLabel}</option>}
        {POSITIVE_ADD_OPTIONS.map((opt) => (
          <option key={`pos-add-${opt}`} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
};
