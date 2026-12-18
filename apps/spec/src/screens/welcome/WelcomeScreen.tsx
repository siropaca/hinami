import { copy } from '@honome/copy'
import { screenMargin } from '@honome/design'
import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import type { LegalDoc } from '../../components/Consent'
import { FootedPage, useLargeText } from '../../components/FootedPage'
import { useReadableWidth } from '../../components/measure'
import { Rule } from '../../components/Rule'
import { Text } from '../../components/Text'
import {
  GooglePageStandIn,
  SignInAlertStandIn,
} from '../../frame/GoogleStandIns'
import { bookPages } from '../../frame/pages'
import { contentWidth, type Span, useScreen } from '../../frame/screen'
import {
  accountsOnPhone,
  type MockAccount,
  signInMs,
} from '../../mock/accounts'
import { signIn, useSession } from '../../mock/session'
import { useSpace } from '../../theme/theme'
import { LegalSheet } from '../legal/LegalSheet'
import { SampleDay, WelcomeTitle, WhatItDoes } from './parts'
import { type DockState, signInFoot } from './WelcomeDock'

/**
 * Each look of ようこそ, named as its path (/welcome/<state>): the page as it opens, the OS's
 * alert and Google's page on the way to signing in, signing in, what is said when signing in
 * did not go through, back after ログアウト, and the documents opened from the consent.
 */
export const welcomeStates = [
  'default',
  'ask',
  'google',
  'signing-in',
  'cancelled',
  'failed',
  'offline',
  'lost-connection',
  'server-down',
  'signed-out',
  'terms',
  'privacy',
] as const

/** One look of ようこそ. */
export type WelcomeState = (typeof welcomeStates)[number]

/**
 * Whether a string names a look of ようこそ.
 * @param value - A path segment.
 * @returns True when it is one of welcomeStates.
 */
export function isWelcomeState(value: string): value is WelcomeState {
  return (welcomeStates as readonly string[]).includes(value)
}

/** The note set over the button in each look that has one. */
export const signInNotes = {
  cancelled: copy.signIn.cancelled,
  failed: copy.signIn.failed,
  offline: copy.signIn.offline,
  'signed-out': copy.signIn.signedOut,
  'lost-connection': copy.signIn.lostConnection,
  'server-down': copy.signIn.serverDown,
} as const

/**
 * What the foot shows in a look of a page that signs in.
 * @param state - The look.
 * @param account - The account being signed in.
 * @returns The foot's state.
 */
export function dockOf(state: string, account: MockAccount): DockState {
  if (state === 'signing-in') return { kind: 'signingIn', email: account.email }
  if (state === 'lost-connection' || state === 'server-down')
    return {
      kind: 'retry',
      note: signInNotes[state],
      email: account.email,
    }
  const note =
    state in signInNotes
      ? signInNotes[state as keyof typeof signInNotes]
      : undefined
  return { kind: 'button', note }
}

/**
 * The title on a narrow page: as large as a page's title, not a cover's. The launch screen just
 * before showed the logo, so ようこそ gives its room to what it says: the sample day and the
 * three lines. Across a book the title is the left page, the cover.
 */
const narrowTitle = { symbol: 40, wordmark: 22 } as const

/** The title on the left page of a book, its cover (扉). */
const coverTitle = { symbol: 96, wordmark: 34 } as const

/** Below the fold of the iPhone Duo held upright, the sample day keeps this far above it. */
const foldClearance = 12

/**
 * ようこそ (onboarding.md): the one page shown before signing in, just after the launch screen
 * that showed the logo. What it is about is the sample day and the three lines on what HONOME
 * does, which keep within the page without scrolling on an iPhone 16 and across a book; the
 * title over them is small. Its top scrolls (the title, the sample day, the three lines); its
 * foot stays (one line over the buttons, 「Google で続ける」 over Sign in with Apple, the same
 * size, and one consent under both; FootedPage). The line over the buttons is always one: what
 * just happened when there is a note (did not go through, ログアウト), else why it signs in with
 * an account; two never stack, so the three lines keep in view. It covers the whole screen and
 * cannot be closed. Pressing Google's button goes through the OS's alert and Google's page to
 * signing in, then to the tabs, where the strip says which account was signed in with; Apple's
 * does nothing until stage 22. On the iPhone Duo opened like a book, the left page is the cover
 * (扉): the symbol drawing itself and, under the title, what HONOME does, as a book's cover says
 * what it is; the right page is ある日のページ, the kind of page HONOME makes, with the way in
 * under it (layouts.md "本の形"). Held upright, the sample day keeps above the fold.
 */
export function WelcomeScreen({ initial }: { readonly initial: WelcomeState }) {
  const router = useRouter()
  const screen = useScreen()
  const s = useSpace()
  const readable = useReadableWidth()
  const large = useLargeText()
  const session = useSession()
  const [state, setState] = useState<WelcomeState>(initial)
  const [before, setBefore] = useState<WelcomeState>('default')
  const [account, setAccount] = useState<MockAccount>(session.account)
  const [moving, setMoving] = useState(false)
  const [sampleTop, setSampleTop] = useState<number>()
  const pages = bookPages(screen)

  useEffect(() => {
    if (state !== 'signing-in' || !moving) return
    const timer = setTimeout(() => {
      signIn(account)
      router.replace('/')
    }, signInMs)
    return () => clearTimeout(timer)
  }, [state, moving, router, account])

  /**
   * Opens a document over the page, remembering the look to come back to.
   * @param doc - The document.
   */
  function open(doc: LegalDoc) {
    setBefore(state)
    setState(doc)
  }

  const page: Span = pages
    ? pages.right
    : { left: 0, width: contentWidth(screen) }
  const column = Math.min(page.width - screenMargin * 2, readable ?? Infinity)
  // Under a document the foot stays as it was; on the way to Google it is the plain button.
  const footLook: WelcomeState =
    state === 'terms' || state === 'privacy'
      ? before
      : state === 'ask' || state === 'google'
        ? 'default'
        : state
  const dock = dockOf(footLook, account)
  const foot = signInFoot(dock, {
    label: copy.welcome.google,
    apple: true,
    consent: true,
    onGoogle: () => setState('ask'),
    onRetry: () => {
      setMoving(true)
      setState('signing-in')
    },
    onChooseAgain: () => setState('ask'),
    onOpen: open,
  })
  const top = screen.top + s(pages ? 'space6' : 'space4')
  const fold = screen.fold?.axis === 'horizontal' ? screen.fold : undefined
  const sampleHeight =
    fold && sampleTop !== undefined
      ? fold.start - foldClearance - (top + sampleTop)
      : undefined

  return (
    <View style={{ flex: 1 }}>
      {pages ? (
        <ScrollView
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: pages.left.left,
            width: pages.left.width,
          }}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingVertical: screen.top + s('space6'),
            paddingHorizontal: screenMargin + s('space4'),
            gap: s('space8'),
          }}
          showsVerticalScrollIndicator={false}
        >
          <WelcomeTitle
            symbol={coverTitle.symbol}
            wordmark={coverTitle.wordmark}
          />
          <View style={{ alignSelf: 'stretch' }}>
            <WhatItDoes />
          </View>
        </ScrollView>
      ) : null}
      <View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: page.left,
          width: page.width,
          paddingHorizontal: screenMargin,
        }}
      >
        <FootedPage
          column={column}
          top={top}
          lead={
            dock.kind === 'button' && dock.note === undefined ? (
              <Text variant="footnote" color="inkSecondary">
                {copy.welcome.why}
              </Text>
            ) : undefined
          }
          {...foot}
        >
          {pages ? null : (
            <WelcomeTitle
              symbol={narrowTitle.symbol}
              wordmark={narrowTitle.wordmark}
            />
          )}
          <View onLayout={(e) => setSampleTop(e.nativeEvent.layout.y)}>
            <SampleDay
              width={column}
              list={large}
              height={fold ? sampleHeight : undefined}
            />
          </View>
          {pages ? null : <Rule />}
          {pages ? null : <WhatItDoes />}
        </FootedPage>
      </View>
      {state === 'ask' ? (
        <SignInAlertStandIn
          onCancel={() => setState('cancelled')}
          onContinue={() => setState('google')}
        />
      ) : null}
      {state === 'google' ? (
        <GooglePageStandIn
          accounts={accountsOnPhone}
          onCancel={() => setState('cancelled')}
          onChoose={(a) => {
            setAccount(a)
            setMoving(true)
            setState('signing-in')
          }}
        />
      ) : null}
      {state === 'terms' || state === 'privacy' ? (
        <LegalSheet doc={state} onClose={() => setState(before)} />
      ) : null}
    </View>
  )
}
