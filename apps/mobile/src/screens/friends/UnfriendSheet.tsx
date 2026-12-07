import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import {
  ButtonStack,
  DestructiveButton,
  TextLink,
} from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { FadeIn } from '../../components/Motion'
import { PersonMark } from '../../components/PersonMark'
import { BottomBar, HeadingGroup, Rule } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import type { UnfriendVM } from './types'

/** Steps of the sheet. */
export type UnfriendStep = 'choose' | 'unfriend' | 'block'

/** Props of UnfriendSheet. */
export interface UnfriendSheetProps {
  readonly vm: UnfriendVM
  readonly onUnfriend?: () => void
  readonly onBlock?: () => void
  readonly onClose?: () => void
  /** Start at a step (the gallery, or 「ブロックする」 after a report). */
  readonly initialStep?: UnfriendStep
}

/**
 * 友だちをやめる・ブロック: two choices, each confirmed once with what it means. Neither is told
 * to the friend. Block also stops this person's QR code from making a friendship again; it can be
 * lifted in settings (ブロックした人).
 */
export function UnfriendSheet({
  vm,
  onUnfriend,
  onBlock,
  onClose,
  initialStep = 'choose',
}: UnfriendSheetProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const [step, setStep] = useState<UnfriendStep>(initialStep)
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: s('space5'),
          paddingTop: s('space6'),
          gap: s('space4'),
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: s('space3'),
          }}
        >
          <PersonMark size={48} />
          <View style={{ flex: 1 }}>
            <HeadingGroup>
              <Text variant="title">{vm.name}</Text>
              <Text variant="caption" color="inkSecondary">
                {vm.since}
              </Text>
            </HeadingGroup>
          </View>
        </View>

        {step === 'choose' ? (
          <FadeIn key="choose" style={{ gap: s('space4') }}>
            <View>
              <Rule />
              <Choice
                icon="person"
                label="友だちをやめる"
                destructive
                note="お互いのシェアした食事と、やりとりが見えなくなります。"
                onPress={() => setStep('unfriend')}
              />
              <Rule />
              <Choice
                icon="block"
                label="ブロックする"
                destructive
                note={`友だちをやめたうえで、${vm.name}さんの QR コードでは友だちになれないようにします。`}
                onPress={() => setStep('block')}
              />
              <Rule />
            </View>
            <Text variant="footnote" color="inkSecondary">
              {`どちらも、${vm.name}さんには知らせません。`}
            </Text>
            <View style={{ alignItems: 'center', marginTop: s('space2') }}>
              <TextLink variant="subhead" onPress={onClose}>
                やめておく
              </TextLink>
            </View>
          </FadeIn>
        ) : (
          <FadeIn key={step} style={{ gap: s('space4') }}>
            <HeadingGroup>
              <Text variant="heading" accessibilityRole="header">
                {step === 'unfriend'
                  ? `${vm.name}さんと、友だちをやめますか？`
                  : `${vm.name}さんを、ブロックしますか？`}
              </Text>
              <Text variant="body" color="inkSecondary">
                {step === 'unfriend'
                  ? `お互いのシェアした食事と、これまでのやりとりが見えなくなります。もう一度つながるときは、会って QR コードを読み取ります。${vm.name}さんには知らせません。`
                  : `友だちをやめたうえで、${vm.name}さんの QR コードでは、友だちになれなくなります。${vm.name}さんには知らせません。ブロックは、設定の「ブロックした人」から解除できます。`}
              </Text>
            </HeadingGroup>
          </FadeIn>
        )}
      </ScrollView>
      {step === 'choose' ? null : (
        // Fixed to the sheet's bottom edge: the words scroll instead of pushing the buttons out.
        <BottomBar inset={s('space5')}>
          <ButtonStack
            secondary="やめておく"
            onSecondary={() =>
              initialStep === 'choose' ? setStep('choose') : onClose?.()
            }
          >
            <DestructiveButton
              label={step === 'unfriend' ? '友だちをやめる' : 'ブロックする'}
              onPress={step === 'unfriend' ? onUnfriend : onBlock}
            />
          </ButtonStack>
        </BottomBar>
      )}
    </View>
  )
}

/** One of the two choices, with what it means under it. */
function Choice({
  icon,
  label,
  note,
  onPress,
  destructive,
}: {
  readonly icon: 'person' | 'block'
  readonly label: string
  readonly note: string
  readonly onPress?: () => void
  readonly destructive?: boolean
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={note}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: s('space3'),
        paddingVertical: s('space4'),
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      <View style={{ paddingTop: 2 }}>
        <Icon
          name={icon}
          size={21}
          color={destructive ? 'shu' : 'inkSecondary'}
        />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="body" color={destructive ? 'shu' : 'ink'}>
          {label}
        </Text>
        <Text variant="footnote" color="inkSecondary">
          {note}
        </Text>
      </View>
      <View style={{ paddingTop: 4 }}>
        <Icon name="forward" size={14} color="rule" />
      </View>
    </Pressable>
  )
}
