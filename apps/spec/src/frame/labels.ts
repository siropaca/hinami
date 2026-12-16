import type { TextSize } from '../theme/textSize'
import type { DeviceKey } from './devices'
import type { TextChoice, ThemeChoice } from './settings'

/**
 * Words of the mock's own tools: the switches of the desk view and the gallery. They are not
 * the app's words (@honome/copy) and are not handed to the iOS app.
 */
export const labels = {
  device: '端末',
  theme: '明暗',
  text: '文字の大きさ',
  grain: '紙の肌理',
  gallery: '全パターン →',
  openMock: 'モックを開く →',
  galleryTitle: '仕様のモックの全パターン',
  stage: (n: number, title: string) => `段 ${n} ${title}`,
  themes: {
    auto: 'OS に従う',
    light: '明るい',
    dark: '暗い',
  } satisfies Record<ThemeChoice, string>,
  grains: { on: 'あり', off: 'なし' },
  /** The looks of the home screen's icons (iOS 26), over each row of the app-icon stand-in. */
  iconLooks: {
    default: '既定',
    dark: '暗い',
    tinted: '色付き',
    clear: 'クリア',
  },
  devices: {
    phone: 'iPhone 16',
    pro: '16 Pro',
    se: 'SE',
    max: 'Pro Max',
    'duo-outer': 'Duo 外',
    'duo-open': 'Duo 内・縦',
    'duo-book': 'Duo 内・横',
  } satisfies Record<DeviceKey, string>,
  textSizes: {
    auto: 'OS',
    xs: 'xS',
    s: 'S',
    m: 'M',
    l: 'L 標準',
    xl: 'xL',
    xxl: 'xxL',
    xxxl: 'xxxL',
    ax1: 'AX1',
    ax2: 'AX2',
    ax3: 'AX3',
    ax4: 'AX4',
    ax5: 'AX5',
  } satisfies Record<TextChoice, string>,
}

/**
 * The text sizes offered in the desk view. AX5 is left out: the largest size is not guaranteed
 * (作り手の判断, design/README.md); it still opens from the URL (?text=ax5).
 */
export const offeredTextSizes: readonly TextChoice[] = [
  'auto',
  'xs',
  's',
  'm',
  'l',
  'xl',
  'xxl',
  'xxxl',
  'ax1',
  'ax2',
  'ax3',
  'ax4',
] satisfies readonly (TextSize | 'auto')[]
