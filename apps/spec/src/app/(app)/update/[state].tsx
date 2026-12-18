import { useLocalSearchParams } from 'expo-router'
import {
  isUpdateState,
  UpdateScreen,
} from '../../../screens/cover/UpdateScreen'

/** 新しい版に更新してください in one of its looks (/update/direct). */
export default function UpdateStateRoute() {
  const { state } = useLocalSearchParams<{ state: string }>()
  const look = isUpdateState(state) ? state : 'default'
  return <UpdateScreen key={look} initial={look} />
}
