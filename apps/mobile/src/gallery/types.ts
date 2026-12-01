import type { ReactNode } from 'react'
import type { TabKey } from '../components/TabBarStandIn'
import type { MockState } from '../mock/store'

/** Areas of the gallery, following the screen map. */
export type GalleryArea =
  | 'parts'
  | 'record'
  | 'days'
  | 'taste'
  | 'friends'
  | 'search'
  | 'settings'
  | 'onboarding'

/** Names of the areas, in the order the gallery shows them. */
export const areaTitles: Readonly<Record<GalleryArea, string>> = {
  parts: '部品 (印・札・順位・記号・ロゴ)',
  days: '日々',
  record: '記録 (帯・カメラ・シート)',
  taste: '好み・種類の頁・しるし',
  search: '検索',
  friends: '友だち',
  settings: '設定・お知らせ',
  onboarding: 'はじめて・空の画面',
}

/** How a frame is drawn: paper and text size. */
export type GalleryVariant = 'light' | 'dark' | 'large' | 'xlarge'

/** One screen (or one state of a screen) in the gallery. */
export interface GalleryEntry {
  /** Unique id, also the anchor (#days-day). Matches the screen map ids where one exists. */
  readonly id: string
  readonly area: GalleryArea
  /** Title as on the screen map (日々 (日), 種類の頁 ...). */
  readonly title: string
  /** One line on what this frame shows (state, rule). */
  readonly note?: string
  /** Draw the tab bar and the strip over the screen, with this tab selected. */
  readonly tab?: TabKey
  /** A newcomer: no friends and no notices yet (the tab badge stays empty). */
  readonly fresh?: boolean
  /** White status bar (camera, photo views). */
  readonly lightStatus?: boolean
  /** Which variants to draw. Defaults to all four. */
  readonly variants?: readonly GalleryVariant[]
  /** Draws the screen from the mock state. Must not depend on the router. */
  readonly render: (state: MockState) => ReactNode
  /** Change the mock state for this frame (empty states, a kept record ...). */
  readonly state?: (state: MockState) => MockState
}
