import assetsBackground from '../assets/backgrounds/assets.webp'
import assetsFruit from '../assets/nav/assets-fruit.png'
import assetsLabel from '../assets/nav/assets-label.png'
import assetsTitle from '../assets/titles/assets_title.png'
import budgetBackground from '../assets/backgrounds/budget.webp'
import budgetFruit from '../assets/nav/budget-fruit.png'
import budgetLabel from '../assets/nav/budget-label.png'
import budgetTitle from '../assets/titles/budget_title.png'
import frameTop from '../assets/frames/frame_1.png'
import frameBottom from '../assets/frames/frame_2.png'
import homeBackground from '../assets/backgrounds/home.webp'
import homeFruit from '../assets/nav/home-fruit.png'
import homeLabel from '../assets/nav/home-label.png'
import homeTitle from '../assets/titles/home_title.png'
import incomeBackground from '../assets/backgrounds/income-expenses.webp'
import incomeFruit from '../assets/nav/income-fruit.png'
import incomeLabel from '../assets/nav/income-label.png'
import incomeTitle from '../assets/titles/income-expenses_title.png'
import masterBackground from '../assets/backgrounds/management.webp'
import masterLeaf from '../assets/icons/management_button.png'
import masterTitle from '../assets/titles/management_title.png'
import summaryBackground from '../assets/backgrounds/summary.webp'
import summaryFruit from '../assets/nav/summary-fruit.png'
import summaryLabel from '../assets/nav/summary-label.png'
import summaryTitle from '../assets/titles/summary_title.png'

export type NavScreenId =
  | 'home'
  | 'incomeExpenses'
  | 'budget'
  | 'assets'
  | 'summary'

export type ScreenId = NavScreenId | 'master' | 'help'

export type ScreenAssets = {
  id: ScreenId
  label: string
  backgroundUrl: string
  /** タイトル画像がない画面は null にし、label を文字で表示する */
  titleUrl: string | null
  /** 文字タイトルの下に出す英語。画像タイトルの画面では使わない */
  titleEn: string | null
  navFruitUrl: string | null
  navLabelUrl: string | null
  /** 分離前の表示高さ。ラベルの文字サイズを維持する */
  navLabelHeight: number | null
  /** 画像の高さに対する日本語タイトルの割合。画面間で文字サイズを揃える */
  titleKanjiRatio: number
}

export const frameAssets = {
  top: frameTop,
  bottom: frameBottom,
  leaf: masterLeaf,
} as const

export const screens: Record<ScreenId, ScreenAssets> = {
  home: {
    id: 'home',
    label: 'ホーム',
    backgroundUrl: homeBackground,
    titleUrl: homeTitle,
    titleEn: null,
    navFruitUrl: homeFruit,
    navLabelUrl: homeLabel,
    navLabelHeight: 8.64,
    titleKanjiRatio: 90 / 152,
  },
  incomeExpenses: {
    id: 'incomeExpenses',
    label: '収支',
    backgroundUrl: incomeBackground,
    titleUrl: incomeTitle,
    titleEn: null,
    navFruitUrl: incomeFruit,
    navLabelUrl: incomeLabel,
    navLabelHeight: 10.61,
    // 画像内の「収支」だけを縮めている。比率は縮める前のままにし、英語の大きさを変えない
    titleKanjiRatio: 101 / 196,
  },
  budget: {
    id: 'budget',
    label: '予算',
    backgroundUrl: budgetBackground,
    titleUrl: budgetTitle,
    titleEn: null,
    navFruitUrl: budgetFruit,
    navLabelUrl: budgetLabel,
    navLabelHeight: 10.96,
    titleKanjiRatio: 109 / 196,
  },
  assets: {
    id: 'assets',
    label: '資産',
    backgroundUrl: assetsBackground,
    titleUrl: assetsTitle,
    titleEn: null,
    navFruitUrl: assetsFruit,
    navLabelUrl: assetsLabel,
    navLabelHeight: 11.15,
    titleKanjiRatio: 105 / 172,
  },
  summary: {
    id: 'summary',
    label: '集計',
    backgroundUrl: summaryBackground,
    titleUrl: summaryTitle,
    titleEn: null,
    navFruitUrl: summaryFruit,
    navLabelUrl: summaryLabel,
    navLabelHeight: 10.58,
    titleKanjiRatio: 112 / 188,
  },
  master: {
    id: 'master',
    label: 'マスタ管理',
    backgroundUrl: masterBackground,
    titleUrl: masterTitle,
    titleEn: null,
    navFruitUrl: null,
    navLabelUrl: null,
    navLabelHeight: null,
    titleKanjiRatio: 103 / 184,
  },
  help: {
    id: 'help',
    label: '使い方',
    backgroundUrl: masterBackground,
    titleUrl: null,
    titleEn: 'How to Use',
    navFruitUrl: null,
    navLabelUrl: null,
    navLabelHeight: null,
    titleKanjiRatio: 1,
  },
}

export const navScreens: NavScreenId[] = [
  'home',
  'incomeExpenses',
  'budget',
  'assets',
  'summary',
]
