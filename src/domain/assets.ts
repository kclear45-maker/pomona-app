import { monthKey, parseAmountInput, type Month } from './expenses.ts'
import {
  inactiveCategories,
  visibleCategories,
  type MasterCategory,
  type MasterData,
  type MasterGroupId,
} from './master.ts'

export type AssetMonthAmounts = Record<string, number>

export type AssetBalanceData = {
  months: Record<string, AssetMonthAmounts>
}

export type AssetChartMode = 'monthly' | 'yearly'

export type AssetChartSegment = {
  categoryId: string
  amount: number
}

export type AssetChartBar = {
  key: string
  label: string
  segments: AssetChartSegment[]
  total: number
}

const assetGroups: MasterGroupId[] = ['invest', 'saving']

export function emptyAssetBalanceData(): AssetBalanceData {
  return { months: {} }
}

export function parseAssetBalanceData(value: unknown): AssetBalanceData | null {
  if (value === undefined) {
    return emptyAssetBalanceData()
  }
  if (!isRecord(value) || !isRecord(value.months)) {
    return null
  }

  const months: Record<string, AssetMonthAmounts> = {}
  for (const [key, amounts] of Object.entries(value.months)) {
    if (!isMonthKey(key) || !isRecord(amounts)) {
      return null
    }
    const parsed: AssetMonthAmounts = {}
    for (const [categoryId, amount] of Object.entries(amounts)) {
      if (categoryId.length === 0) {
        return null
      }
      if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount < 0) {
        return null
      }
      parsed[categoryId] = amount
    }
    months[key] = parsed
  }

  return { months }
}

/** 選択解除・削除済みも含めた資産の全項目 */
export function allAssetCategories(master: MasterData): MasterCategory[] {
  return assetGroups.flatMap((groupId) =>
    master.categories.filter((category) => category.groupId === groupId),
  )
}

/** 選択中の項目に、その月の残高が残っている選択解除・削除済みの項目を加える */
export function monthAssetCategories(
  data: AssetBalanceData,
  month: Month,
  master: MasterData,
): MasterCategory[] {
  const categories: MasterCategory[] = []
  for (const groupId of assetGroups) {
    for (const category of visibleCategories(master, groupId)) {
      if (category.selected) {
        categories.push(category)
      }
    }
  }
  const amounts = monthAssetAmounts(data, month)
  return [
    ...categories,
    ...inactiveCategories(master, assetGroups).filter(
      (category) => amounts[category.id] !== undefined,
    ),
  ]
}

export function monthAssetAmounts(data: AssetBalanceData, month: Month): AssetMonthAmounts {
  return data.months[monthKey(month)] ?? {}
}

export function assetAmount(
  data: AssetBalanceData,
  month: Month,
  categoryId: string,
): number | null {
  const amount = monthAssetAmounts(data, month)[categoryId]
  return amount === undefined ? null : amount
}

export function visibleAssetTotal(
  data: AssetBalanceData,
  month: Month,
  master: MasterData,
): number {
  const amounts = monthAssetAmounts(data, month)
  let total = 0
  for (const category of allAssetCategories(master)) {
    const amount = amounts[category.id]
    if (amount !== undefined) {
      total += amount
    }
  }
  return total
}

export function setAssetAmount(
  data: AssetBalanceData,
  month: Month,
  categoryId: string,
  amount: number | null,
): AssetBalanceData {
  const key = monthKey(month)
  const current = { ...(data.months[key] ?? {}) }

  if (amount === null) {
    delete current[categoryId]
  } else {
    current[categoryId] = amount
  }

  const months = { ...data.months }
  if (Object.keys(current).length === 0) {
    delete months[key]
  } else {
    months[key] = current
  }

  return { months }
}

export function parseAssetAmountInput(
  raw: string,
): { kind: 'unset' } | { kind: 'amount'; amount: number } | null {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return { kind: 'unset' }
  }
  const amount = parseAmountInput(trimmed)
  if (amount === null) {
    return null
  }
  return { kind: 'amount', amount }
}

export function monthlyAssetBars(
  data: AssetBalanceData,
  master: MasterData,
  year: number,
): AssetChartBar[] {
  const categories = allAssetCategories(master)
  return Array.from({ length: 12 }, (_, index) => {
    const month = { year, month: index + 1 }
    return chartBar(String(month.month), String(month.month), data, month, categories)
  })
}

export function yearlyAssetBars(
  data: AssetBalanceData,
  master: MasterData,
): AssetChartBar[] {
  const categories = allAssetCategories(master)
  const years = yearsWithAmounts(data, categories)
  return years.map((year) => {
    const month = lastMonthWithAmounts(data, categories, year)
    if (month === null) {
      return {
        key: String(year),
        label: String(year),
        segments: [],
        total: 0,
      }
    }
    return chartBar(String(year), String(year), data, month, categories)
  })
}

export function assetChartMax(bars: AssetChartBar[]): number {
  return bars.reduce((max, bar) => Math.max(max, bar.total), 0)
}

function chartBar(
  key: string,
  label: string,
  data: AssetBalanceData,
  month: Month,
  categories: MasterCategory[],
): AssetChartBar {
  const amounts = monthAssetAmounts(data, month)
  const segments: AssetChartSegment[] = []
  let total = 0
  for (const category of categories) {
    const amount = amounts[category.id]
    if (amount === undefined) {
      continue
    }
    segments.push({ categoryId: category.id, amount })
    total += amount
  }
  return { key, label, segments, total }
}

function yearsWithAmounts(
  data: AssetBalanceData,
  categories: MasterCategory[],
): number[] {
  const years = new Set<number>()
  for (const [key, amounts] of Object.entries(data.months)) {
    if (!monthHasAmount(amounts, categories)) {
      continue
    }
    years.add(Number(key.slice(0, 4)))
  }
  return [...years].sort((left, right) => left - right)
}

function lastMonthWithAmounts(
  data: AssetBalanceData,
  categories: MasterCategory[],
  year: number,
): Month | null {
  for (let month = 12; month >= 1; month -= 1) {
    const current = { year, month }
    if (monthHasAmount(monthAssetAmounts(data, current), categories)) {
      return current
    }
  }
  return null
}

function monthHasAmount(
  amounts: AssetMonthAmounts,
  categories: MasterCategory[],
): boolean {
  return categories.some((category) => amounts[category.id] !== undefined)
}

function isMonthKey(value: string): boolean {
  return /^\d{4}-\d{2}$/.test(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
