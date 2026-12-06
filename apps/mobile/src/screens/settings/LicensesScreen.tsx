import { SettingRow, SettingsGroup, SettingsPage } from './parts'
import type { LicensesVM, LicenseVM } from './types'

/** Props of LicensesScreen. */
export interface LicensesScreenProps {
  readonly vm: LicensesVM
  readonly onBack?: () => void
}

/**
 * The rows of one group: each name with its license in pale ink.
 * @param list - The software or the fonts.
 * @returns The rows.
 */
function rows(list: readonly LicenseVM[]) {
  return list.map((l) => (
    <SettingRow
      key={l.name}
      label={l.name}
      value={l.license}
      a11yLabel={`${l.name}、${l.license}`}
    />
  ))
}

/**
 * ライセンス (設定 → HINAMI について): the open source software and the fonts in the app, as
 * their licenses ask the app to show. The list is made from the dependencies when the app is
 * built; each one's full text opens from its row (both are decided in the technical phase).
 */
export function LicensesScreen({ vm, onBack }: LicensesScreenProps) {
  return (
    <SettingsPage
      title="ライセンス"
      lead="HINAMI は、次のオープンソースのソフトウェアとフォントを使っています。"
      onBack={onBack}
    >
      <SettingsGroup title="ソフトウェア">{rows(vm.software)}</SettingsGroup>
      <SettingsGroup title="フォント">{rows(vm.fonts)}</SettingsGroup>
    </SettingsPage>
  )
}
