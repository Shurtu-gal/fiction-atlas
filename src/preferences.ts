// Safari private mode and restricted frames may throw even on reading localStorage.
// Keep navigation usable for the duration of the tab in either case.
export function preferences(keyFor: (key: string) => string = (key) => key) {
  return {
    read(key: string): string | null {
      try {
        return localStorage.getItem(keyFor(key));
      } catch {
        return null;
      }
    },
    save(key: string, value: string): void {
      try {
        localStorage.setItem(keyFor(key), value);
      } catch {
        // A denied write does not invalidate the in-memory reader state.
      }
    },
  };
}
