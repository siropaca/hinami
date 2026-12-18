/**
 * An address set to break first before its @ (between the name and the domain), and only in
 * the middle of a part when that part alone does not fit the line: a zero-width space before
 * the @ gives the line a place to break. Read out as written (give the plain address to
 * VoiceOver).
 * @param email - The address.
 * @returns The address with its break.
 */
export function breakableEmail(email: string): string {
  return email.replace('@', '​@')
}

/** The most letters of an address the strip shows; a longer one is shortened in its name. */
const stripEmailMax = 28

/**
 * An address shortened to fit いまの食事の帯, whose height the OS fixes at two lines: a long
 * name is cut in its middle part and the domain kept, so it still reads as that address. The
 * whole address is in 設定 and read out in full.
 * @param email - The address.
 * @returns The address, or its short form.
 */
export function shortEmail(email: string): string {
  if (email.length <= stripEmailMax) return email
  const at = email.indexOf('@')
  if (at < 0) return `${email.slice(0, stripEmailMax - 1)}…`
  const domain = email.slice(at)
  const keep = Math.max(4, stripEmailMax - domain.length - 1)
  return `${email.slice(0, keep)}…${domain}`
}
