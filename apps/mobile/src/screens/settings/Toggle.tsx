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
 * The on/off switch of a setting. On iOS it is the OS switch (glass thumb), tinted with the
 * gold of operations; the web stand-in lives in Toggle.web.tsx.
 */
export function Toggle({ value, onChange, label }: ToggleProps) {
  const { colors } = useTheme()
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      accessibilityLabel={label}
      trackColor={{ false: colors.rule, true: colors.gold }}
      ios_backgroundColor={colors.rule}
    />
  )
}
