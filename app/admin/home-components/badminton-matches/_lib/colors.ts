'use client';

import { oklch, formatHex } from 'culori';

export interface MatchesStyleTokens {
  cardBg: string;
  cardBorder: string;
  badgeBg: string;
  badgeText: string;
  titleText: string;
  bodyText: string;
  priceText: string;
  ctaBg: string;
  ctaText: string;
  sectionBg: string;
}

const clampLightness = (value: number) => Math.min(Math.max(value, 0.08), 0.98);
const clampChroma = (value: number) => Math.min(Math.max(value, 0.02), 0.37);

const safeParseOklch = (value: string) => {
  const parsed = oklch(value);
  if (!parsed) {
    return { l: 0.6, c: 0.12, h: 150 };
  }
  return {
    l: clampLightness(typeof parsed.l === 'number' ? parsed.l : 0.6),
    c: clampChroma(typeof parsed.c === 'number' ? parsed.c : 0.12),
    h: typeof parsed.h === 'number' ? parsed.h : 150,
  };
};

const oklchShift = (hex: string, options: { l?: number; c?: number; h?: number }) => {
  const color = safeParseOklch(hex);
  const next = {
    ...color,
    ...(options.h !== undefined ? { h: options.h } : {}),
    ...(options.l !== undefined ? { l: clampLightness(color.l + options.l) } : {}),
    ...(options.c !== undefined ? { c: clampChroma(color.c + options.c) } : {}),
  };
  return formatHex(oklch(next));
};

export function getMatchesColorTokens({
  primary,
  secondary: _secondary,
  mode: _mode = 'dual',
  isDark,
}: {
  primary: string;
  secondary: string;
  mode?: 'single' | 'dual';
  isDark: boolean;
}): MatchesStyleTokens {
  const safePrimary = primary || '#10b981'; // Default emerald color for badminton

  if (isDark) {
    return {
      sectionBg: '#0f172a',
      cardBg: '#1e293b',
      cardBorder: '#334155',
      badgeBg: `${safePrimary}25`,
      badgeText: oklchShift(safePrimary, { l: 0.2 }),
      titleText: '#f8fafc',
      bodyText: '#94a3b8',
      priceText: safePrimary,
      ctaBg: safePrimary,
      ctaText: '#ffffff',
    };
  }

  return {
    sectionBg: '#ffffff',
    cardBg: '#ffffff',
    cardBorder: '#f1f5f9',
    badgeBg: `${safePrimary}12`,
    badgeText: oklchShift(safePrimary, { l: -0.15 }),
    titleText: '#0f172a',
    bodyText: '#475569',
    priceText: oklchShift(safePrimary, { l: -0.05 }),
    ctaBg: safePrimary,
    ctaText: '#ffffff',
  };
}
