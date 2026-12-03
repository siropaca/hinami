import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Platform } from 'react-native'
import { photos } from '../mock/photos'
import { useMockStore } from '../mock/store'
import { PhotoViewer } from '../screens/PhotoViewer'
import { NotFound } from './NotFound'

/** A photo, large (?id= the photo), opened by pressing a photo on 食事の詳細. */
export default function PhotoRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const photo = id ? photos[id] : undefined
  const item = state.items.find((i) => i.photoId === id)
  if (!photo) return <NotFound />
  return (
    <>
      <Stack.Screen
        options={
          Platform.OS === 'web'
            ? {
                presentation: 'transparentModal',
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }
            : { presentation: 'fullScreenModal', animation: 'fade' }
        }
      />
      <StatusBar style="light" />
      <PhotoViewer
        photo={photo}
        label={item?.name ? `${item.name}の写真` : '写真'}
        onClose={() => router.back()}
      />
    </>
  )
}
