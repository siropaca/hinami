import { Stack, useRouter } from 'expo-router'
import { fitDetent, SheetFrame, sheetOptions } from '../../components/Sheet'
import { AddPeriodSheet } from '../../screens/settings/SettingsListScreen'
import { dispatchSettings } from './store'

/** The period the mock adds: the week before "now". The app picks both days with the OS picker. */
const mockPeriod = { from: '2026-11-16', to: '2026-11-22' } as const

/**
 * Formats one day of the period for the picker pill.
 * @param iso - ISO date.
 * @returns 2026年11月16日.
 */
function pickerDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return `${y}年${m}月${d}日`
}

/** 期間を足す (好みに入れない), as a sheet. */
export default function AddPeriodRoute() {
  const router = useRouter()
  return (
    <>
      <Stack.Screen options={sheetOptions(fitDetent)} />
      <SheetFrame detent={fitDetent} onClose={() => router.back()}>
        <AddPeriodSheet
          from={pickerDay(mockPeriod.from)}
          to={pickerDay(mockPeriod.to)}
          onAdd={() => {
            dispatchSettings({ type: 'addTastePeriod', ...mockPeriod })
            router.back()
          }}
        />
      </SheetFrame>
    </>
  )
}
