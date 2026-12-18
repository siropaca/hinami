import { copy } from '@honome/copy'
import { printGap } from '@honome/design'
import { useState } from 'react'
import { View } from 'react-native'
import { DrawnSymbol } from '../../components/DrawnSymbol'
import { breakableEmail } from '../../components/email'
import { FadeIn } from '../../components/FadeIn'
import { Tagline, Wordmark } from '../../components/Logo'
import { SquarePrint } from '../../components/Photo'
import { Text } from '../../components/Text'
import { clockTime, sampleDay } from '../../mock/welcome'
import { useSpace } from '../../theme/theme'

/**
 * The title of ようこそ: the symbol 皿と箸 drawing itself, the wordmark and the tagline, read
 * out once as the page's heading.
 */
export function WelcomeTitle({
  symbol,
  wordmark,
}: {
  /** Side of the symbol. */
  readonly symbol: number
  /** Height of the wordmark. */
  readonly wordmark: number
}) {
  const s = useSpace()
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={copy.welcome.title}
      style={{ alignItems: 'center' }}
    >
      <DrawnSymbol size={symbol} />
      <View style={{ marginTop: s('space2') }}>
        <Wordmark height={wordmark} />
      </View>
      <View style={{ marginTop: s('space2') }}>
        <Tagline />
      </View>
    </View>
  )
}

/** The smallest a print of the sample day is made to keep it above a fold. */
const minPrint = 72

/** Side of a print when the sample day is set one under another (large text). */
const listPrintMax = 112

/**
 * The sample day: three square prints, morning to night, with the time, the dish and the place
 * set lightly with each (onboarding.md "ようこそ"). Side by side under the prints; one under
 * another with the words at the right of each print when the text is large, so a time is never
 * broken. Given a height, the prints shrink so the whole block keeps within it (above the fold
 * of the iPhone Duo held upright). Each print is read out as one line.
 */
export function SampleDay({
  width,
  list = false,
  height,
}: {
  readonly width: number
  /** One under another (large text). */
  readonly list?: boolean
  /** The most the block may take, from its top. */
  readonly height?: number
}) {
  const s = useSpace()
  const gap = s(printGap)
  const full = list
    ? Math.min(listPrintMax, Math.floor(width * 0.3))
    : Math.floor((width - gap * 2) / 3)
  // What the block takes besides the prints, measured once it is laid out.
  const [rest, setRest] = useState<number>()
  const side =
    height !== undefined && rest !== undefined && !list
      ? Math.max(minPrint, Math.min(full, Math.floor(height - rest)))
      : full
  return (
    <View
      style={{ gap: s('space3') }}
      onLayout={(e) => {
        if (!list) setRest(Math.round(e.nativeEvent.layout.height - side))
      }}
    >
      <View style={{ gap: s('space1') }}>
        <Text variant="name">{copy.welcome.pageHeading}</Text>
        <Text variant="footnote" color="inkSecondary">
          {copy.welcome.pageNote}
        </Text>
      </View>
      <View
        style={{
          flexDirection: list ? 'column' : 'row',
          justifyContent: 'center',
          gap,
        }}
      >
        {sampleDay.map((print, i) => {
          const words = copy.welcome.sample[print.key]
          const time = clockTime(print.hour, print.minute)
          return (
            <FadeIn key={print.key} index={i} delay={500}>
              <View
                accessible
                accessibilityLabel={`${words.part} ${time}、${words.name}、${words.place}`}
                style={
                  list
                    ? { flexDirection: 'row', gap: s('space3') }
                    : { width: side, gap: s('space1') }
                }
              >
                <SquarePrint unsplash={print.unsplash} size={side} />
                <View style={{ gap: 1, flex: list ? 1 : undefined }}>
                  <Text
                    variant="caption2"
                    color="inkSecondary"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {time}
                  </Text>
                  <Text
                    variant="nameSmall"
                    style={{ wordBreak: 'keep-all' } as object}
                  >
                    {words.name}
                  </Text>
                  <Text variant="caption" color="inkSecondary">
                    {words.place}
                  </Text>
                </View>
              </View>
            </FadeIn>
          )
        })}
      </View>
    </View>
  )
}

/** What HONOME does, in three lines, and why it signs in with Google. */
export function WhatItDoes() {
  const s = useSpace()
  const lines = [
    copy.welcome.lines.record,
    copy.welcome.lines.taste,
    copy.welcome.lines.book,
  ]
  return (
    <View style={{ gap: s('space2') }}>
      {lines.map((line) => (
        <Text key={line} variant="body">
          {line}
        </Text>
      ))}
      <Text
        variant="footnote"
        color="inkSecondary"
        style={{ marginTop: s('space1') }}
      >
        {copy.welcome.why}
      </Text>
    </View>
  )
}

/**
 * What just happened to signing in, set over the buttons that go on from it; with the address
 * being signed in, when the step that stopped was HONOME's own (so a wrong one is seen before
 * trying again).
 */
export function SignInNote({
  text,
  email,
}: {
  readonly text: string
  readonly email?: string
}) {
  const s = useSpace()
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: s('space1') }}>
      <Text variant="subhead">{text}</Text>
      {email ? (
        <Text
          variant="footnote"
          color="inkSecondary"
          accessibilityLabel={email}
          style={{ overflowWrap: 'anywhere' } as object}
        >
          {breakableEmail(email)}
        </Text>
      ) : null}
    </View>
  )
}
