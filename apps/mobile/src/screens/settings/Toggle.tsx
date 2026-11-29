import { Switch } from 'react-native'
import { useTheme } from '../../theme/theme'

/** Props of Toggle. */
export interface ToggleProps {
  readonly value: boolean
  readonly onChange?: (on: boolean) => void
  /** Read aloud: the name of the setting. */
  readonly label: string
}

/**
 * The on/off switch of a setting. On iOS it is the OS switch (glass thumb), tinted with ink when
 * on, like a pressed stamp (gold stays for the camera, selection and links); the thumb takes
 * the paper color, so it stands out on the dark paper too. The web stand-in is Toggle.web.tsx.
 */
export function Toggle({ value, onChange, label }: ToggleProps) {
  const { colors } = useTheme()
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      accessibilityLabel={label}
      trackColor={{ false: colors.rule, true: colors.ink }}
      thumbColor={value ? colors.paper : '#FFFFFF'}
      ios_backgroundColor={colors.rule}
    />
  )
}
