/** Vote and receipt reason codes, master blueprint section 6.4 (locked enumeration). The service sends the integer code in `reason`. */
export const REASONS = [
  'ok', 'bad_signature', 'bad_h2', 'bad_h1', 'bad_nonce', 'pending_exists', 'insufficient_balance',
  'over_offline_cap', 'stale_timestamp', 'unknown_account', 'pool_locked', 'same_sender_receiver', 'zero_amount',
] as const;

export function reasonText(code: number | null): string {
  if (code === null) return '—';
  return REASONS[code] ?? `code ${code}`;
}
