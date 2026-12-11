import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { placeAtKey, withSeasonRecords } from '../../mock/days'
import {
  nextSubject,
  placeChoiceOf,
  selectCamera,
  selectPreview,
  shutterKeepAction,
} from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { CameraScreen } from '../../screens/record/CameraScreen'
import {
  PreviewScreen,
  type PreviewToastVM,
} from '../../screens/record/PreviewScreen'
import { useSettings } from '../settings/store'
import { clearEdit, editOf, updateEdit, useRecordDraft } from './draft'
import { openOsSettings } from './nav'

/** The draft key of the shot being checked on the preview. */
const shotKey = 'shot'

/** How long the preview's toast stays (写真アプリに保存しました). */
const toastMs = 2400

/**
 * HINAMI's camera, opened from 写真を撮る in the strip's ＋ menu (or 品を足す, ここで記録). The
 * shutter shows the preview: the photo, which meal it joins and where. × takes it again (the
 * photo thrown away waits small by the shutter), 変更 chooses the place, and 保存 makes the
 * record and returns to the screen the record was started from. Sending photos to the AI was
 * agreed on ようこそ, so even the first is judged at once; with 写真を AI に送る off in 設定, the
 * record is saved with its kind left to be chosen by hand.
 * ?denied=1 shows the camera without permission, ?locked=1 the camera opened from the lock
 * screen, ?place= the camera opened from ここで記録 on その場所の食事 (what is recorded goes to a
 * meal at that place).
 */
export default function CameraRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const { settings } = useSettings()
  const draft = useRecordDraft()
  const params = useLocalSearchParams<{
    denied?: string
    locked?: string
    place?: string
  }>()
  const locked = params.locked === '1'
  const [lockedKept, setLockedKept] = useState(false)
  const [previewing, setPreviewing] = useState(false)
  const [discarded, setDiscarded] = useState<string | undefined>()
  const [toast, setToast] = useState<PreviewToastVM | undefined>()
  // The place chosen on the preview is forgotten when the camera closes.
  useEffect(() => () => clearEdit(shotKey), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(undefined), toastMs)
    return () => clearTimeout(t)
  }, [toast])
  const place = params.place
    ? placeAtKey(withSeasonRecords(state), params.place)
    : undefined
  const choice = editOf(draft, shotKey).place
  const screenOptions = (
    <>
      <Stack.Screen
        options={{
          presentation: 'transparentModal',
          animation: 'fade',
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
      <StatusBar style="light" />
    </>
  )

  if (previewing) {
    const vm = selectPreview(state, { place, choice, locked })
    return (
      <>
        {screenOptions}
        <PreviewScreen
          vm={vm}
          flyToStrip={!locked}
          toast={toast}
          onRetake={() => {
            // The place chosen stays for the next shot.
            setDiscarded(nextSubject(state).photo)
            setToast(undefined)
            setPreviewing(false)
          }}
          onDownload={() => setToast({ text: '写真アプリに保存しました' })}
          onPlace={() =>
            router.push({ pathname: '/place', params: { target: shotKey } })
          }
          onVisit={(id) => {
            const p = placeChoiceOf(id)
            if (p) updateEdit(shotKey, { place: p })
          }}
          onSave={() => {
            // The record is made at 保存. The mock dispatches once the photo has flown into the
            // strip, so the ink stamp is pressed in view.
            dispatch(
              shutterKeepAction(state, settings.sendToAI, { place, choice }),
            )
            clearEdit(shotKey)
            if (locked) {
              setLockedKept(true)
              setDiscarded(undefined)
              setPreviewing(false)
              return
            }
            router.back()
          }}
        />
      </>
    )
  }

  const vm = selectCamera(state, {
    permission: params.denied === '1' ? 'denied' : 'granted',
    locked,
    lockedKept,
    place,
    discarded,
  })
  return (
    <>
      {screenOptions}
      <CameraScreen
        vm={vm}
        onClose={() => router.back()}
        onShutter={() => {
          setDiscarded(undefined)
          setLockedKept(false)
          setPreviewing(true)
        }}
        onDiscarded={() => {
          setDiscarded(undefined)
          setPreviewing(true)
        }}
        onSettings={openOsSettings}
      />
    </>
  )
}
