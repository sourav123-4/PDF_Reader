import { usePdfStore } from '../store/usePdfStore';

export function usePdfSettings() {
  const nightMode = usePdfStore((s) => s.nightMode);
  const toggleNightMode = usePdfStore((s) => s.toggleNightMode);
  return { nightMode, toggleNightMode };
}
