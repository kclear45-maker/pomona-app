import type { AssetBalanceData } from './assets.ts'
import { allAssetCategories } from './assets.ts'
import {
  assetFormationDisplayName,
  assetFormationEntriesInMonth,
  assetFormationTotal,
  type AssetFormationData,
} from './assetFormation.ts'
import {
  budgetAmount,
  categoryBudgetTotal,
  monthBudgetCategories,
  selectedBudgetCategories,
  visibleBudgetTotal,
  type BudgetData,
} from './budgets.ts'
import {
  categoryMonthTotal,
  checklistTargets,
  type ChecklistPayment,
} from './budgetChecklist.ts'
import {
  cardStatementTotal,
  paidOutExpenseTotal,
  paidOutTotal,
  usedExpenseTotal,
} from './cardSettlement.ts'
import { carryoverAmount, type CarryoverData } from './carryover.ts'
import {
  entriesInMonth,
  monthKey,
  type ExpenseData,
  type Month,
} from './expenses.ts'
import { incomeEntriesInMonth, incomeTotal, type IncomeData } from './income.ts'
import {
  CARD_CATEGORY_ID,
  inactiveCategories,
  isActiveCategory,
  withInactiveLabel,
  type MasterCategory,
  type MasterData,
} from './master.ts'

export type HomeBudgetItem = {
  key: string
  name: string
  parentName: string | null
  budget: number | null
  used: number
}

export type HomeFigures = {
  carryover: number
  income: number
  /** 手元から出た生活費 */
  expense: number
  /** 使った生活費 */
  expenseUsed: number
  budget: number
  budgetSet: boolean
  assetBudget: number
  assetBudgetSet: boolean
  /** 手元から出た資産形成 */
  assetPaidOut: number
  assetActual: number
  surplus: number
  assets: number
  /** カード項目を使っていないときは null */
  card: HomeCardFigures | null
  /** カード引き落としの未払い分。予定が未入力なら 0 */
  cardUnpaid: number
  /** 繰越と収入から、支出・資産形成・カードの未払い分を引いた額 */
  free: number
}

export type HomeCardFigures = {
  /** 今月のカード引き落とし予定。未入力なら null */
  planned: number | null
  /** 今月入力したカード引き落とし */
  withdrawn: number
}

export function homeFigures(input: {
  month: Month
  master: MasterData
  expenses: ExpenseData
  income: IncomeData
  budgets: BudgetData
  assets: AssetBalanceData
  carryovers: CarryoverData
  assetFormation: AssetFormationData
}): HomeFigures {
  const carryover = carryoverAmount(input.carryovers, input.month) ?? 0
  const income = incomeTotal(incomeEntriesInMonth(input.income, input.month))
  const expense = paidOutExpenseTotal(input.expenses, input.month)
  const expenseUsed = usedExpenseTotal(input.expenses, input.month)
  const budget = visibleBudgetTotal(input.budgets, input.month, input.master, 'living')
  const budgetSet = budgetGroupsAreSet(input.budgets, input.month, input.master, ['fixed', 'variable'])
  const assetBudget = visibleBudgetTotal(input.budgets, input.month, input.master, 'assetBuilding')
  const assetBudgetSet = budgetGroupsAreSet(input.budgets, input.month, input.master, ['invest', 'saving'])
  const assetActual = assetFormationTotal(assetFormationEntriesInMonth(input.assetFormation, input.month))
  const assetPaidOut = paidOutTotal(input.assetFormation.entries, input.month)
  const surplus = carryover + income - expense - assetPaidOut
  const assets = latestAssetTotal(input.assets, input.master, input.month)
  const card = homeCardFigures(input.master, input.budgets, input.expenses, input.month)
  const cardUnpaid =
    card === null || card.planned === null ? 0 : Math.max(0, card.planned - card.withdrawn)

  return {
    carryover,
    income,
    expense,
    expenseUsed,
    budget,
    budgetSet,
    assetBudget,
    assetBudgetSet,
    assetPaidOut,
    assetActual,
    surplus,
    assets,
    card,
    cardUnpaid,
    free: surplus - cardUnpaid,
  }
}

function homeCardFigures(
  master: MasterData,
  budgets: BudgetData,
  expenses: ExpenseData,
  month: Month,
): HomeCardFigures | null {
  const category = master.categories.find((item) => item.id === CARD_CATEGORY_ID)
  if (category === undefined) {
    return null
  }
  const planned = categoryBudgetTotal(budgets, month, category)
  const withdrawn = cardStatementTotal(expenses, month)
  if (!isActiveCategory(category) && planned === null && withdrawn === 0) {
    return null
  }
  return { planned, withdrawn }
}

export function homeBudgetItems(input: {
  month: Month
  master: MasterData
  expenses: ExpenseData
  assetFormation: AssetFormationData
  budgets: BudgetData
}): { living: HomeBudgetItem[]; asset: HomeBudgetItem[] } {
  return {
    living: budgetItemsForGroups(
      input.month,
      input.master,
      input.budgets,
      entriesInMonth(input.expenses, input.month),
      ['fixed', 'variable'],
      (category) => category.name,
    ),
    asset: budgetItemsForGroups(
      input.month,
      input.master,
      input.budgets,
      assetFormationEntriesInMonth(input.assetFormation, input.month),
      ['invest', 'saving'],
      assetFormationDisplayName,
    ),
  }
}

export function latestAssetTotal(
  data: AssetBalanceData,
  master: MasterData,
  asOf: Month,
): number {
  const limit = monthKey(asOf)
  let total = 0
  for (const category of allAssetCategories(master)) {
    const amount = latestAssetAmount(data, category.id, limit)
    if (amount !== null) {
      total += amount
    }
  }
  return total
}

export function progressRatio(value: number, limit: number): number | null {
  if (limit <= 0) {
    return null
  }
  if (value <= 0) {
    return 0
  }
  if (value >= limit) {
    return 1
  }
  return value / limit
}

export function formatTodayLabel(now = new Date()): string {
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'] as const
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}/${month}/${day}(${weekdays[now.getDay()]})`
}

function budgetItemsForGroups(
  month: Month,
  master: MasterData,
  budgets: BudgetData,
  entries: ChecklistPayment[],
  groupIds: Array<'fixed' | 'variable' | 'invest' | 'saving'>,
  nameOf: (category: MasterCategory) => string,
): HomeBudgetItem[] {
  const items: HomeBudgetItem[] = []
  const categories = [
    ...groupIds.flatMap((groupId) => selectedBudgetCategories(master, groupId)),
    ...inactiveCategories(master, groupIds),
  ]
  for (const category of categories) {
    if (category.id === CARD_CATEGORY_ID) {
      continue
    }
    const categoryName = withInactiveLabel(category, nameOf(category))
    const targets = checklistTargets(category, budgets, entries, month)
    if (targets.length > 0) {
      for (const target of targets) {
        const budget = budgetAmount(budgets, month, target.budgetId)
        const used = categoryMonthTotal(entries, month, category.id, target.subItemId, false)
        if (budget === null && used <= 0) {
          continue
        }
        items.push({
          key: target.budgetId,
          name: target.name,
          parentName: categoryName,
          budget,
          used,
        })
      }
      continue
    }
    const budget = budgetAmount(budgets, month, category.id)
    const used = categoryMonthTotal(entries, month, category.id, null)
    if (budget === null && used <= 0) {
      continue
    }
    items.push({
      key: category.id,
      name: categoryName,
      parentName: null,
      budget,
      used,
    })
  }
  return items
}

function budgetGroupsAreSet(
  budgets: BudgetData,
  month: Month,
  master: MasterData,
  groupIds: Array<'fixed' | 'variable' | 'invest' | 'saving'>,
): boolean {
  return monthBudgetCategories(budgets, month, master, groupIds).some(
    (category) =>
      category.id !== CARD_CATEGORY_ID && categoryBudgetTotal(budgets, month, category) !== null,
  )
}

function latestAssetAmount(
  data: AssetBalanceData,
  categoryId: string,
  limit: string,
): number | null {
  let latestKey: string | null = null
  let latestAmount: number | null = null
  for (const [key, amounts] of Object.entries(data.months)) {
    if (key > limit) {
      continue
    }
    const amount = amounts[categoryId]
    if (amount === undefined) {
      continue
    }
    if (latestKey === null || key > latestKey) {
      latestKey = key
      latestAmount = amount
    }
  }
  return latestAmount
}
