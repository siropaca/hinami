import { entries as days } from './areas/days'
import { entries as friends } from './areas/friends'
import { entries as onboarding } from './areas/onboarding'
import { entries as parts } from './areas/parts'
import { entries as record } from './areas/record'
import { entries as search } from './areas/search'
import { entries as settings } from './areas/settings'
import { entries as sparse } from './areas/sparse'
import { entries as taste } from './areas/taste'
import type { GalleryEntry } from './types'

/** Every gallery entry, area by area. */
export const galleryEntries: readonly GalleryEntry[] = [
  ...parts,
  ...days,
  ...record,
  ...taste,
  ...search,
  ...friends,
  ...settings,
  ...onboarding,
  ...sparse,
]
