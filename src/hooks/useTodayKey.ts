import { useEffect, useState } from 'react';
import type { DateKey } from '../types';
import { todayKey } from '../utils/date';

export function useTodayKey(): DateKey {
  const [key, setKey] = useState<DateKey>(() => todayKey());

  useEffect(() => {
    const tick = (): void => {
      const next = todayKey();
      setKey((current) => (current === next ? current : next));
    };
    const interval = setInterval(tick, 60000);
    return () => clearInterval(interval);
  }, []);

  return key;
}
