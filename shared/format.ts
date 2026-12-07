/** `0x` + 40 or 64 hex digits shortened for tables; the full value is kept as a tooltip by the caller. */
export function short(id: string): string {
  return id.length > 16 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}

/** Epoch milliseconds as `YYYY-MM-DD HH:MM:SS UTC` (the service sends epoch milliseconds). */
export function formatTime(ms: number): string {
  return `${new Date(ms).toISOString().slice(0, 19).replace('T', ' ')} UTC`;
}

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
