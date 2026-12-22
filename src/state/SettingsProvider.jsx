import { useEffect, useMemo, useState } from 'react';
import { SettingsContext } from './context';
import { load, save } from './storage';

const DEFAULTS = { theme: 'system', density: 'comoda', collapsed: false };

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => ({ ...DEFAULTS, ...load('ajustes', {}) }));

  useEffect(() => {
    save('ajustes', settings);
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const paint = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      root.dataset.theme = dark ? 'dark' : 'light';
    };
    paint();
    root.dataset.density = settings.density;
    media.addEventListener('change', paint);
    return () => media.removeEventListener('change', paint);
  }, [settings]);

  const value = useMemo(
    () => ({ settings, update: (patch) => setSettings((current) => ({ ...current, ...patch })) }),
    [settings],
  );
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
