import { useSyncExternalStore } from 'react'
import { type MockAccount, mainAccount } from './accounts'

/**
 * What the mock remembers while it is clicked through, in memory only (a reload starts over):
 * the account signed in with, so that the account chosen on Google's page is the one 設定 and
 * アカウント show, and the one ログインが切れました asks for again; and the words いまの食事の帯
 * shows for a beat (「… でログインしました。」).
 */
export interface Session {
  readonly account: MockAccount
  /** The address the strip says was signed in with, while it says so. */
  readonly signedInAs: string | null
}

let session: Session = { account: mainAccount, signedInAs: null }
const listeners = new Set<() => void>()
let noticeTimer: ReturnType<typeof setTimeout> | undefined

/** How long the strip says which account was signed in with, when reached through the flow. */
const noticeMs = 5000

/**
 * Replaces the session and tells whoever listens.
 * @param next - The new session.
 */
function setSession(next: Session): void {
  session = next
  for (const listener of listeners) listener()
}

/**
 * Listens for changes of the session.
 * @param listener - Called on every change.
 * @returns Stops listening.
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Reads the session.
 * @returns The session.
 */
function read(): Session {
  return session
}

/**
 * The session, kept up to date.
 * @returns The session.
 */
export function useSession(): Session {
  return useSyncExternalStore(subscribe, read, read)
}

/**
 * Signs in with an account: it becomes the account of 設定, and the strip says so for a beat.
 * @param account - The account chosen on Google's page.
 */
export function signIn(account: MockAccount): void {
  clearTimeout(noticeTimer)
  setSession({ account, signedInAs: account.email })
  noticeTimer = setTimeout(
    () => setSession({ ...session, signedInAs: null }),
    noticeMs,
  )
}

/**
 * Has the strip say which account was signed in with until told otherwise: for the pattern of
 * 日々 just after signing in, opened by its URL and held still.
 */
export function holdSignedInNotice(): void {
  clearTimeout(noticeTimer)
  setSession({ ...session, signedInAs: session.account.email })
}

/** Stops the strip saying which account was signed in with. */
export function clearSignedInNotice(): void {
  clearTimeout(noticeTimer)
  if (session.signedInAs !== null) setSession({ ...session, signedInAs: null })
}
