import { useLocalSearchParams } from 'expo-router'
import {
  ExpiredScreen,
  isExpiredState,
} from '../../../screens/cover/ExpiredScreen'

/** ログインが切れました in one of its looks (/expired/other-account). */
export default function ExpiredStateRoute() {
  const { state } = useLocalSearchParams<{ state: string }>()
  const look = isExpiredState(state) ? state : 'default'
  return <ExpiredScreen key={look} initial={look} />
}
