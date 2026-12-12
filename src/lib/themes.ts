import type { ThemeKey } from '../types';

export interface ThemeDefinition {
  key: ThemeKey;
  name: string;
  accent300: string;
  accent400: string;
  accent500: string;
  accent600: string;
  sec400: string;
  sec500: string;
  swatchStart: string;
  swatchEnd: string;
}

export const THEMES: Record<ThemeKey, ThemeDefinition> = {
  cyber: {
    key: 'cyber',
    name: 'Cyber Blue',
    accent300: '147 197 253',
    accent400: '96 165 250',
    accent500: '59 130 246',
    accent600: '37 99 235',
    sec400: '34 211 238',
    sec500: '6 182 212',
    swatchStart: '#3b82f6',
    swatchEnd: '#22d3ee',
  },
  matrix: {
    key: 'matrix',
    name: 'Matrix Green',
    accent300: '110 231 183',
    accent400: '52 211 153',
    accent500: '16 185 129',
    accent600: '5 150 105',
    sec400: '163 230 53',
    sec500: '132 204 22',
    swatchStart: '#10b981',
    swatchEnd: '#a3e635',
  },
  neon: {
    key: 'neon',
    name: 'Violet Pulse',
    accent300: '196 181 253',
    accent400: '167 139 250',
    accent500: '139 92 246',
    accent600: '124 58 237',
    sec400: '232 121 249',
    sec500: '217 70 239',
    swatchStart: '#8b5cf6',
    swatchEnd: '#e879f9',
  },
  sunset: {
    key: 'sunset',
    name: 'Amber Shield',
    accent300: '253 186 116',
    accent400: '251 146 60',
    accent500: '249 115 22',
    accent600: '234 88 12',
    sec400: '251 191 36',
    sec500: '245 158 11',
    swatchStart: '#f97316',
    swatchEnd: '#fbbf24',
  },
  ocean: {
    key: 'ocean',
    name: 'Ocean Teal',
    accent300: '94 234 212',
    accent400: '45 212 191',
    accent500: '20 184 166',
    accent600: '13 148 136',
    sec400: '56 189 248',
    sec500: '14 165 233',
    swatchStart: '#14b8a6',
    swatchEnd: '#38bdf8',
  },
};

export function applyThemePalette(themeKey: ThemeKey): void {
  const theme = THEMES[themeKey] || THEMES.cyber;
  const root = document.documentElement;
  root.style.setProperty('--cs-accent-300', theme.accent300);
  root.style.setProperty('--cs-accent-400', theme.accent400);
  root.style.setProperty('--cs-accent-500', theme.accent500);
  root.style.setProperty('--cs-accent-600', theme.accent600);
  root.style.setProperty('--cs-accent-sec-400', theme.sec400);
  root.style.setProperty('--cs-accent-sec-500', theme.sec500);
  root.dataset.theme = theme.key;
}
