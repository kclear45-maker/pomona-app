import { monthKey, parseAmountInput, shiftMonth, type Month } from './expenses.ts'
import {
  CARD_CATEGORY_ID,
  inactiveCategories,
  isActiveCategory,
  masterTabs,
  visibleCategories,
  type MasterCategory,
  type MasterData,
  type MasterGroupId,
  type MasterTabId,
} from './master.ts'

export type BudgetMonthAmounts = Record<string, number>

export type BudgetData = {
  months: Record<string, BudgetMonthAmounts>
}

export type BudgetTabId = MasterTabId

const tabGroups: Record<BudgetTabId, MasterGroupId[]> = {
  living: ['fixed', 'variable'],
  assetBuilding: ['invest', 'saving'],
}

export function emptyBudgetData(): BudgetData {
  return { months: {} }
}

export function parseBudgetData(value: unknown): BudgetData | null {
  if (value === undefined) {
    return emptyBudgetData()
  }
  if (!isRecord(value) || !isRecord(value.months)) {
    return null
  }

  const months: Record<string, BudgetMonthAmounts> = {}
  for (const [key, amounts] of Object.entries(value.months)) {
    if (!isMonthKey(key) || !isRecord(amounts)) {
      return null
    }
    const parsed: BudgetMonthAmounts = {}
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

export function budgetTabGroups(tabId: BudgetTabId): MasterGroupId[] {
  return tabGroups[tabId]
}

export function budgetTabLabel(tabId: BudgetTabId): string {
  return masterTabs.find((tab) => tab.id === tabId)?.label ?? tabId
}

export function selectedBudgetCategories(
  master: MasterData,
  groupId: MasterGroupId,
): MasterCategory[] {
  return visibleCategories(master, groupId).filter((category) => category.selected)
}

/** 選択中の項目に、その月の予算が残っている選択解除・削除済みの項目を加える */
export function monthBudgetCategories(
  data: BudgetData,
  month: Month,
  master: MasterData,
  groupIds: MasterGroupId[],
): MasterCategory[] {
  return [
    ...groupIds.flatMap((groupId) => selectedBudgetCategories(master, groupId)),
    ...inactiveCategories(master, groupIds).filter(
      (category) => categoryBudgetTotal(data, month, category) !== null,
    ),
  ]
}

/** 小項目に分けた項目の内訳の1行。subItemId が null の行は大項目に直接入れた分 */
export type BudgetTarget = {
  budgetId: string
  subItemId: string | null
  name: string
  /** 予算がなくても新しく入力できる行か */
  open: boolean
}

/**
 * その月に表示する内訳の行。空の配列なら、大項目を1行のまま扱う。
 * recordedSubItemIds には、その月に記録がある小項目（直接の記録は null）を渡す。
 */
export function monthBudgetTargets(
  data: BudgetData,
  month: Month,
  category: MasterCategory,
  recordedSubItemIds: Array<string | null> = [],
): BudgetTarget[] {
  const active = isActiveCategory(category)
  const hasBudget = (id: string) => budgetAmount(data, month, id) !== null
  const used = (subItemId: string | null) =>
    hasBudget(subItemId ?? category.id) || recordedSubItemIds.includes(subItemId)

  const targets: BudgetTarget[] = []
  for (const item of category.subItems) {
    if (active || used(item.id)) {
      targets.push({ budgetId: item.id, subItemId: item.id, name: item.name, open: active })
    }
  }
  for (const item of category.deletedSubItems ?? []) {
    if (used(item.id)) {
      targets.push({
        budgetId: item.id,
        subItemId: item.id,
        name: `${item.name}（削除済み）`,
        open: false,
      })
    }
  }
  for (const id of new Set(recordedSubItemIds)) {
    if (id !== null && !targets.some((target) => target.subItemId === id)) {
      targets.push({ budgetId: id, subItemId: id, name: '（削除済みの小項目）', open: false })
    }
  }

  if (category.subItems.length === 0 && targets.length === 0) {
    return []
  }

  const directOpen = active && category.subItems.length === 0
  if (directOpen || used(null)) {
    const taken = category.subItems.some((item) => item.name === 'その他')
    targets.push({
      budgetId: category.id,
      subItemId: null,
      name: taken ? '内訳なし' : 'その他',
      open: directOpen,
    })
  }
  return targets
}

export function categoryBudgetTotal(
  data: BudgetData,
  month: Month,
  category: MasterCategory,
): number | null {
  let total = 0
  let set = false
  const targetIds = [
    category.id,
    ...category.subItems.map((item) => item.id),
    ...(category.deletedSubItems ?? []).map((item) => item.id),
  ]
  for (const targetId of targetIds) {
    const amount = budgetAmount(data, month, targetId)
    if (amount !== null) {
      total += amount
      set = true
    }
  }
  return set ? total : null
}

export function monthBudgetAmounts(data: BudgetData, month: Month): BudgetMonthAmounts {
  return data.months[monthKey(month)] ?? {}
}

export function budgetAmount(
  data: BudgetData,
  month: Month,
  categoryId: string,
): number | null {
  const amount = monthBudgetAmounts(data, month)[categoryId]
  return amount === undefined ? null : amount
}

export function monthHasAnyBudget(data: BudgetData, month: Month): boolean {
  return Object.keys(monthBudgetAmounts(data, month)).length > 0
}

export function visibleBudgetTotal(
  data: BudgetData,
  month: Month,
  master: MasterData,
  tabId: BudgetTabId,
): number {
  let total = 0
  for (const category of monthBudgetCategories(data, month, master, tabGroups[tabId])) {
    // カード引き落としの予定額は、使った月の予算とは別枠
    if (category.id === CARD_CATEGORY_ID) {
      continue
    }
    total += categoryBudgetTotal(data, month, category) ?? 0
  }
  return total
}

export function setBudgetAmount(
  data: BudgetData,
  month: Month,
  categoryId: string,
  amount: number | null,
): BudgetData {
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

/** 前月の予算のうち、いま選択中の項目の分だけを返す */
export function copyableBudgets(
  data: BudgetData,
  destination: Month,
  master: MasterData,
): BudgetMonthAmounts {
  const source = monthBudgetAmounts(data, shiftMonth(destination, -1))
  const copyable: BudgetMonthAmounts = {}
  for (const category of master.categories) {
    if (!isActiveCategory(category)) {
      continue
    }
    for (const targetId of [category.id, ...category.subItems.map((item) => item.id)]) {
      const amount = source[targetId]
      if (amount !== undefined) {
        copyable[targetId] = amount
      }
    }
  }
  return copyable
}

export function copyPreviousMonthBudgets(
  data: BudgetData,
  destination: Month,
  master: MasterData,
): BudgetData {
  const source = copyableBudgets(data, destination, master)
  const destKey = monthKey(destination)
  const months = { ...data.months }

  if (Object.keys(source).length === 0) {
    delete months[destKey]
  } else {
    months[destKey] = { ...source }
  }

  return { months }
}

export function parseBudgetAmountInput(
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

function isMonthKey(value: string): boolean {
  return /^\d{4}-\d{2}$/.test(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
