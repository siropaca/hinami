import { View } from 'react-native'
import {
  ButtonStack,
  DestructiveButton,
  PrimaryButton,
} from '../../components/Controls'
import { SymbolMark } from '../../components/Logo'
import { FadeIn } from '../../components/Motion'
import { HeadingGroup } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import { GoogleButton, GoogleMark } from '../onboarding/GoogleButton'
import { OsAlert, SettingRow, SettingsGroup, SettingsPage } from './parts'
import type { AccountVM, DeleteAccountVM } from './types'

/** Props of AccountScreen. */
export interface AccountScreenProps {
  readonly vm?: AccountVM
  readonly onBack?: () => void
  /** Closes 設定 where it covers the screen (iPhone Duo, open like a book), beside back. */
  readonly onClose?: () => void
  readonly onSignOut?: () => void
  readonly onDelete?: () => void
  readonly onSignIn?: () => void
  /** The check before signing out is showing. */
  readonly confirmingSignOut?: boolean
  readonly onConfirmSignOut?: (yes: boolean) => void
}

/**
 * アカウント: the account the records live in, ログアウト (the records stay on the server) and
 * アカウントを削除 (everything goes). Both say what happens before anything happens.
 */
export function AccountScreen({
  vm,
  onBack,
  onClose,
  onSignOut,
  onDelete,
  onSignIn,
  confirmingSignOut,
  onConfirmSignOut,
}: AccountScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  if (!vm) {
    return (
      <SettingsPage
        title="アカウント"
        lead="サインインしていません。記録は、サインインしたアカウントに残ります。"
        onBack={onBack}
        onClose={onClose}
      >
        <GoogleButton onPress={() => onSignIn?.()} />
      </SettingsPage>
    )
  }
  const name = 'Google'
  return (
    <SettingsPage
      title="アカウント"
      onBack={onBack}
      onClose={onClose}
      overlay={
        confirmingSignOut ? (
          <OsAlert
            title="ログアウトしますか？"
            message="記録はなくなりません。同じアカウントでサインインすれば、そのまま戻ります。"
            actions={[
              { label: 'キャンセル', onPress: () => onConfirmSignOut?.(false) },
              {
                label: 'ログアウト',
                preferred: true,
                onPress: () => onConfirmSignOut?.(true),
              },
            ]}
          />
        ) : undefined
      }
    >
      <View style={{ gap: s('space3') }}>
        <View
          accessible
          accessibilityLabel={`${name} でサインイン中、${vm.email}`}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: s('space3'),
            paddingVertical: s('space4'),
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: colors.rule,
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: colors.rule,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <GoogleMark size={20} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="body">{`${name} でサインイン中`}</Text>
            <Text variant="footnote" color="inkSecondary" selectable>
              {vm.email}
            </Text>
          </View>
        </View>
        <Text variant="footnote" color="inkSecondary">
          記録と写真は、このアカウントに残っています。機種を変えても、同じアカウントでサインインすれば戻ります。
        </Text>
      </View>
      <SettingsGroup>
        <SettingRow
          label="ログアウト"
          note="記録はなくなりません。"
          onPress={onSignOut}
        />
      </SettingsGroup>
      <SettingsGroup>
        <SettingRow
          id="deleteAccount"
          label="アカウントを削除"
          note="記録と写真を、すべて消します。"
          destructive
          onPress={onDelete}
        />
      </SettingsGroup>
    </SettingsPage>
  )
}

/** Props of DeleteAccountScreen. */
export interface DeleteAccountScreenProps {
  readonly vm: DeleteAccountVM
  readonly onBack?: () => void
  readonly onDelete?: () => void
  /** The final check (an OS alert) is showing. */
  readonly confirming?: boolean
  readonly onConfirm?: (yes: boolean) => void
}

/**
 * アカウントを削除: what will go, counted from the records, what stays, and that it cannot be
 * undone. Calm and plain: ink only, no red, no countdown. The OS alert asks once more.
 */
export function DeleteAccountScreen({
  vm,
  onBack,
  onDelete,
  confirming,
  onConfirm,
}: DeleteAccountScreenProps) {
  return (
    <SettingsPage
      title="アカウントを削除"
      lead="削除すると、HINAMI に残したものがすべて消えます。消したものは、元に戻せません。"
      onBack={onBack}
      overlay={
        confirming ? (
          <OsAlert
            title="アカウントを削除しますか？"
            message="記録、写真、友だち、メッセージが、すべて消えます。この操作は取り消せません。"
            actions={[
              { label: 'キャンセル', onPress: () => onConfirm?.(false) },
              {
                label: '削除',
                destructive: true,
                onPress: () => onConfirm?.(true),
              },
            ]}
          />
        ) : undefined
      }
    >
      <SettingsGroup
        title="消えるもの"
        footnote="友だちに見せていた食事も、友だちの画面から消えます。"
      >
        {vm.goes.map((g) => (
          <SettingRow key={g.label} label={g.label} note={g.value} />
        ))}
      </SettingsGroup>
      {vm.stays.length > 0 ? (
        <SettingsGroup title="残るもの">
          {vm.stays.map((st) => (
            <SettingRow key={st.label} label={st.label} note={st.note} />
          ))}
        </SettingsGroup>
      ) : null}
      <ButtonStack secondary="やめる" onSecondary={onBack}>
        <DestructiveButton label="アカウントを削除する" onPress={onDelete} />
      </ButtonStack>
    </SettingsPage>
  )
}

/**
 * The left page beside アカウントを削除しました on a spread (iPhone Duo, open like a book): what is
 * still there after everything went (the photos kept on the device), as アカウントを削除 said
 * before. The next thing worth knowing, in place of a frontispiece (direction.md "広い画面"). When
 * nothing stays, the page is left as plain paper.
 */
export function AccountDeletedStaysPage({
  stays,
}: {
  readonly stays: DeleteAccountVM['stays']
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.paper,
        justifyContent: 'center',
        padding: s('space5'),
      }}
    >
      {stays.length > 0 ? (
        <FadeIn index={1}>
          <SettingsGroup title="残っているもの">
            {stays.map((st) => (
              <SettingRow key={st.label} label={st.label} note={st.note} />
            ))}
          </SettingsGroup>
        </FadeIn>
      ) : null}
    </View>
  )
}

/** After the account is deleted: a quiet last page, then the first screen again. */
export function AccountDeletedScreen({
  onDone,
}: {
  readonly onDone?: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.paper,
        justifyContent: 'center',
        padding: s('space5'),
        gap: s('space10'),
      }}
    >
      <FadeIn style={{ alignItems: 'center', gap: s('space6') }}>
        <SymbolMark size={56} color={colors.inkSecondary} />
        <View style={{ gap: s('space3'), alignItems: 'center' }}>
          <HeadingGroup>
            <Text variant="title" align="center" accessibilityRole="header">
              アカウントを削除しました
            </Text>
            <Text variant="body" color="inkSecondary" align="center">
              {
                '記録と写真は、すべて削除されました。\nこれまで使っていただき、ありがとうございました。'
              }
            </Text>
          </HeadingGroup>
        </View>
      </FadeIn>
      <FadeIn index={3}>
        <PrimaryButton label="はじめの画面へ" onPress={onDone} />
      </FadeIn>
    </View>
  )
}
