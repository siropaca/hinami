import { useLocalSearchParams } from 'expo-router'
import {
  isWelcomeState,
  WelcomeScreen,
} from '../../../screens/welcome/WelcomeScreen'

/** ようこそ in one of its looks (/welcome/signing-in, /welcome/offline ...). */
export default function WelcomeStateRoute() {
  const { state } = useLocalSearchParams<{ state: string }>()
  const look = isWelcomeState(state) ? state : 'default'
  return <WelcomeScreen key={look} initial={look} />
}
