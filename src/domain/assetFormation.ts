import {
  createId,
  visibleCategories,
  type MasterCategory,
  type MasterData,
  type MasterGroupId,
} from './master.ts'
import { isDateInMonth, type Month } from './expenses.ts'

export type AssetFormationEntry = {
  id: string
  date: string
  categoryId: string
  amount: number
  fromBudget?: true
  subItemId?: string
  paidByCard?: true
}

export type AssetFormationData = {
  entries: AssetFormationEntry[]
}

const assetGroups: MasterGroupId[] = ['invest', 'saving']

export function emptyAssetFormationData(): AssetFormationData {
  return { entries: [] }
}

export function parseAssetFormationData(value: unknown): AssetFormationData | null {
  if (value === undefined) {
    return emptyAssetFormationData()
  }
  if (!isRecord(value) || !Array.isArray(value.entries)) {
    return null
  }

  const entries: AssetFormationEntry[] = []
  for (const entry of value.entries) {
    const parsed = parseEntry(entry)
    if (parsed === null) {
      return null
    }
    entries.push(parsed)
  }
  return { entries }
}

export function assetFormationCategoryChoices(
  master: MasterData,
  keepCategoryId: string | null,
): MasterCategory[] {
  const choices: MasterCategory[] = []
  for (const groupId of assetGroups) {
    for (const category of visibleCategories(master, groupId)) {
      if (category.selected || category.id === keepCategoryId) {
        choices.push(category)
      }
    }
  }

  if (
    keepCategoryId !== null &&
    !choices.some((category) => category.id === keepCategoryId)
  ) {
    const kept = master.categories.find((category) => category.id === keepCategoryId)
    if (kept !== undefined && assetGroups.includes(kept.groupId)) {
      choices.unshift(kept)
    }
  }

  return choices
}

export function assetFormationDisplayName(category: MasterCategory): string {
  if (category.id === 'invest-other') {
    return 'その他（投資）'
  }
  if (category.id === 'saving-other') {
    return 'その他（貯金）'
  }
  return category.name
}

export function assetFormationCategoryName(master: MasterData, categoryId: string): string {
  const category = master.categories.find((item) => item.id === categoryId)
  if (category === undefined) {
    return '（項目なし）'
  }
  return assetFormationDisplayName(category)
}

export function assetFormationEntriesInMonth(
  data: AssetFormationData,
  month: Month,
): AssetFormationEntry[] {
  return data.entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => isDateInMonth(entry.date, month))
    .sort(
      (left, right) =>
        left.entry.date.localeCompare(right.entry.date) || left.index - right.index,
    )
    .map(({ entry }) => entry)
}

export function assetFormationTotal(entries: AssetFormationEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.amount, 0)
}

export function addAssetFormation(
  data: AssetFormationData,
  input: {
    date: string
    categoryId: string
    amount: number
    fromBudget?: true
    subItemId?: string
    paidByCard?: true
  },
): AssetFormationData {
  const entry: AssetFormationEntry = {
    id: createId(),
    date: input.date,
    categoryId: input.categoryId,
    amount: input.amount,
  }
  if (input.fromBudget === true) {
    entry.fromBudget = true
  }
  if (input.subItemId !== undefined) {
    entry.subItemId = input.subItemId
  }
  if (input.paidByCard === true) {
    entry.paidByCard = true
  }
  return {
    entries: [...data.entries, entry],
  }
}

export function updateAssetFormation(
  data: AssetFormationData,
  entryId: string,
  input: { date: string; categoryId: string; amount: number; paidByCard?: true },
): AssetFormationData {
  return {
    entries: data.entries.map((entry) => {
      if (entry.id !== entryId) {
        return entry
      }
      const next: AssetFormationEntry = {
        ...entry,
        date: input.date,
        categoryId: input.categoryId,
        amount: input.amount,
      }
      if (input.paidByCard === true) {
        next.paidByCard = true
      } else {
        delete next.paidByCard
      }
      return next
    }),
  }
}

export function deleteAssetFormation(
  data: AssetFormationData,
  entryId: string,
): AssetFormationData {
  return {
    entries: data.entries.filter((entry) => entry.id !== entryId),
  }
}

function parseEntry(value: unknown): AssetFormationEntry | null {
  if (!isRecord(value)) {
    return null
  }
  if (typeof value.id !== 'string' || value.id.length === 0) {
    return null
  }
  if (typeof value.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.date)) {
    return null
  }
  if (typeof value.categoryId !== 'string' || value.categoryId.length === 0) {
    return null
  }
  if (typeof value.amount !== 'number' || !Number.isSafeInteger(value.amount) || value.amount < 0) {
    return null
  }
  if (value.fromBudget !== undefined && value.fromBudget !== true) {
    return null
  }
  if (value.subItemId !== undefined && (typeof value.subItemId !== 'string' || value.subItemId.length === 0)) {
    return null
  }
  if (value.paidByCard !== undefined && value.paidByCard !== true) {
    return null
  }
  const entry: AssetFormationEntry = {
    id: value.id,
    date: value.date,
    categoryId: value.categoryId,
    amount: value.amount,
  }
  if (value.fromBudget === true) {
    entry.fromBudget = true
  }
  if (typeof value.subItemId === 'string') {
    entry.subItemId = value.subItemId
  }
  if (value.paidByCard === true) {
    entry.paidByCard = true
  }
  return entry
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
