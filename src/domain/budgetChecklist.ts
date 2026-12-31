import {
  budgetAmount,
  categoryBudgetTotal,
  monthBudgetTargets,
  type BudgetData,
  type BudgetTarget,
} from './budgets.ts'
import { isDateInMonth, type Month } from './expenses.ts'
import {
  inactiveCategories,
  isActiveCategory,
  visibleCategories,
  type MasterCategory,
  type MasterData,
  type MasterGroupId,
} from './master.ts'

export type ChecklistPayment = {
  date: string
  categoryId: string
  amount: number
  subItemId?: string
}

/** 選択中の項目に、その月の予算か記録が残っている選択解除・削除済みの項目を加える */
export function checklistCategories(
  master: MasterData,
  groupIds: MasterGroupId[],
  budgets: BudgetData,
  entries: ChecklistPayment[],
  month: Month,
): MasterCategory[] {
  const categories: MasterCategory[] = []
  for (const groupId of groupIds) {
    for (const category of visibleCategories(master, groupId)) {
      if (category.selected) {
        categories.push(category)
      }
    }
  }
  for (const category of inactiveCategories(master, groupIds)) {
    if (
      categoryBudgetTotal(budgets, month, category) !== null ||
      categoryMonthEntries(entries, month, category.id).length > 0
    ) {
      categories.push(category)
    }
  }
  return categories
}

export function checklistTargets(
  category: MasterCategory,
  budgets: BudgetData,
  entries: ChecklistPayment[],
  month: Month,
): BudgetTarget[] {
  return monthBudgetTargets(
    budgets,
    month,
    category,
    categoryMonthEntries(entries, month, category.id).map((entry) => entry.subItemId ?? null),
  )
}

/** 選択解除・削除済みなどの行は、その月の予算があるときだけ新しく記録できる */
export function canAddChecklistPayment(
  category: MasterCategory,
  budgets: BudgetData,
  month: Month,
  target: BudgetTarget | null,
): boolean {
  if (target === null) {
    return isActiveCategory(category) || budgetAmount(budgets, month, category.id) !== null
  }
  return target.open || budgetAmount(budgets, month, target.budgetId) !== null
}

export function categoryMonthTotal(
  entries: ChecklistPayment[],
  month: Month,
  categoryId: string,
  subItemId: string | null = null,
  includeSubItems = subItemId === null,
): number {
  let total = 0
  for (const entry of entries) {
    if (matchesPayment(entry, month, categoryId, subItemId, includeSubItems)) {
      total += entry.amount
    }
  }
  return total
}

export function categoryMonthEntries<T extends ChecklistPayment>(
  entries: T[],
  month: Month,
  categoryId: string,
  subItemId: string | null = null,
  includeSubItems = subItemId === null,
): T[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => matchesPayment(entry, month, categoryId, subItemId, includeSubItems))
    .sort(
      (left, right) =>
        left.entry.date.localeCompare(right.entry.date) || left.index - right.index,
    )
    .map(({ entry }) => entry)
}

function matchesPayment(
  entry: ChecklistPayment,
  month: Month,
  categoryId: string,
  subItemId: string | null,
  includeSubItems: boolean,
): boolean {
  if (entry.categoryId !== categoryId || !isDateInMonth(entry.date, month)) {
    return false
  }
  if (subItemId !== null) {
    return entry.subItemId === subItemId
  }
  return includeSubItems || entry.subItemId === undefined
}
