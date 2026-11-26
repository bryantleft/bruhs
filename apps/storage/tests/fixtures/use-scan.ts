/**
 * Stands in for the hook that runs a scan (src/hooks/useScan.ts), so a test can render the page in a state it names
 * without scanning anything: the page reads `scanState`, which the test sets first.
 */
export const scanState: { current: unknown } = { current: { status: "idle" } };

export function useScan() {
  return { state: scanState.current, scan: async () => {}, cancel() {} };
}
