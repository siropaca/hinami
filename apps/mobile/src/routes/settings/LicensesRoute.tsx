import { useRouter } from 'expo-router'
import { selectLicenses } from '../../mock/settings'
import { LicensesScreen } from '../../screens/settings/LicensesScreen'

/** ライセンス in settings. */
export default function LicensesRoute() {
  const router = useRouter()
  return <LicensesScreen vm={selectLicenses()} onBack={() => router.back()} />
}
