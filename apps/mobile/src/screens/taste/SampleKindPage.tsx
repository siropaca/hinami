import { View } from 'react-native'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import { Sample } from '../../components/Sample'
import { KindPageScreen } from '../KindPageScreen'
import type { KindPageVM } from '../types'

/**
 * The right page beside 好み before any kind has a page: a kind page as it will read, drawn
 * faint with the same sample as the shelf and melting into the paper (direction.md "広い画面":
 * an empty page shows what will come, never the HINAMI cover). It cannot be pressed; VoiceOver
 * reads it as one sample.
 */
export function SampleKindPage({
  vm,
  label,
}: {
  readonly vm: KindPageVM
  /** What VoiceOver reads after 見本. */
  readonly label: string
}) {
  const frame = useSafeAreaFrame()
  return (
    <Sample label={label}>
      <View style={{ height: frame.height }}>
        <KindPageScreen vm={vm} />
      </View>
    </Sample>
  )
}
