import '@testing-library/jest-dom';

// Mock window.matchMedia — MUI uses it for responsive breakpoints.
// Use a plain function (not vi.fn()) so vi.restoreAllMocks() cannot clear it.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});
