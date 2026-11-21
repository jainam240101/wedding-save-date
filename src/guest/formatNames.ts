/**
 * Guest names, as they come from the sheet's `names` column ("Priya, Rahul") or the API (["Priya", "Rahul"]).
 * Output is plain text: render it as a React text node (never as HTML).
 */

/** Split on commas, trim, drop empties. Accepts a comma-separated string or a list (whose items may contain commas too). */
export function splitNames(input: string | readonly string[] | null | undefined): string[] {
  if (!input) return []
  const parts = typeof input === 'string' ? [input] : input
  return parts
    .flatMap((p) => String(p).split(','))
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

/**
 * 1 name → "Aniket"
 * 2 names → "Priya & Rahul"
 * 3+ names → "Neha, Karan & Ria"
 */
export function formatNames(input: string | readonly string[] | null | undefined): string {
  const names = splitNames(input)
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`
}
