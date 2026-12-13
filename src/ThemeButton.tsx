import { Circle, Moon, Sun } from 'lucide-react';
import type { Theme } from './workspace';

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme === 'light' ? 'light' : 'dark';
  root.toggleAttribute('data-pure-dark', theme === 'pure-dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',
    theme === 'pure-dark' ? '#000000' : theme === 'dark' ? '#211f32' : '#ffffff');
}

export function ThemeButton({ theme, onChange }: { theme: Theme; onChange: (value: Theme) => void }) {
  const next = ({ light: 'dark', dark: 'pure-dark', 'pure-dark': 'light' } as const)[theme];
  const Icon = next === 'light' ? Sun : next === 'dark' ? Moon : Circle;
  const label = 'Switch to ' + next.replace('-', ' ') + ' mode';
  return <button type="button" className="icon-button theme-toggle" aria-label={label} title={label}
    onClick={() => onChange(next)}><Icon fill={next === 'pure-dark' ? '#000' : 'none'} /></button>;
}
