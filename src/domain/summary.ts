import {
  assetFormationDisplayName,
  type AssetFormationData,
} from './assetFormation.ts'
import {
  isDateInMonth,
  type ExpenseData,
  type Month,
} from './expenses.ts'
import { type IncomeData } from './income.ts'
import {
  CARD_CATEGORY_ID,
  orderCategories,
  type MasterCategory,
  type MasterData,
  type MasterGroupId,
} from './master.ts'

export type SummaryTabId = 'income' | 'expense' | 'assetFormation'

export type SummaryPeriodMode = 'monthly' | 'yearly'

export type SummaryItem = {
  id: string
  name: string
  amount: number
}

export type SummaryChartSegment = {
  id: string
  amount: number
}

export type SummaryChartBar = {
  key: string
  label: string
  segments: SummaryChartSegment[]
  total: number
}

export type SummarySource = {
  master: MasterData
  expenses: ExpenseData
  income: IncomeData
  assetFormation: AssetFormationData
}

type SummaryRecord = {
  date: string
  itemId: string
  amount: number
}

const livingGroups: MasterGroupId[] = ['fixed', 'variable']
const assetGroups: MasterGroupId[] = ['invest', 'saving']

export function summaryCaption(tab: SummaryTabId): string {
  if (tab === 'income') {
    return '収入合計'
  }
  if (tab === 'expense') {
    return '支出合計'
  }
  return '資産形成合計'
}

export function summaryTabLabel(tab: SummaryTabId): string {
  if (tab === 'income') {
    return '収入'
  }
  if (tab === 'expense') {
    return '支出'
  }
  return '資産形成'
}

export function formatYearLabel(year: number): string {
  return `${year}年`
}

export function summaryItems(
  source: SummarySource,
  tab: SummaryTabId,
  period: { mode: 'monthly'; month: Month } | { mode: 'yearly'; year: number },
): SummaryItem[] {
  const records = recordsInPeriod(source, tab, period)
  const amounts = sumByItem(records)
  return orderedItems(source, tab)
    .map((item) => ({
      ...item,
      amount: amounts.get(item.id) ?? 0,
    }))
    .filter((item) => item.amount > 0)
}

export function summaryTotal(
  source: SummarySource,
  tab: SummaryTabId,
  period: { mode: 'monthly'; month: Month } | { mode: 'yearly'; year: number },
): number {
  return recordsInPeriod(source, tab, period).reduce(
    (sum, record) => sum + record.amount,
    0,
  )
}

export function summaryColorIndex(
  source: SummarySource,
  tab: SummaryTabId,
  itemId: string,
): number {
  const index = orderedItems(source, tab).findIndex((item) => item.id === itemId)
  return index < 0 ? 0 : index
}

export function monthlySummaryBars(
  source: SummarySource,
  tab: SummaryTabId,
  year: number,
): SummaryChartBar[] {
  return Array.from({ length: 12 }, (_, index) => {
    const month = { year, month: index + 1 }
    return chartBar(String(month.month), String(month.month), source, tab, {
      mode: 'monthly',
      month,
    })
  })
}

export function yearlySummaryBars(
  source: SummarySource,
  tab: SummaryTabId,
): SummaryChartBar[] {
  return yearsWithRecords(source, tab).map((year) =>
    chartBar(String(year), String(year), source, tab, { mode: 'yearly', year }),
  )
}

function chartBar(
  key: string,
  label: string,
  source: SummarySource,
  tab: SummaryTabId,
  period: { mode: 'monthly'; month: Month } | { mode: 'yearly'; year: number },
): SummaryChartBar {
  const items = summaryItems(source, tab, period)
  const segments = items.map((item) => ({ id: item.id, amount: item.amount }))
  return {
    key,
    label,
    segments,
    total: segments.reduce((sum, segment) => sum + segment.amount, 0),
  }
}

function recordsInPeriod(
  source: SummarySource,
  tab: SummaryTabId,
  period: { mode: 'monthly'; month: Month } | { mode: 'yearly'; year: number },
): SummaryRecord[] {
  return recordsForTab(source, tab).filter((record) =>
    period.mode === 'monthly'
      ? isDateInMonth(record.date, period.month)
      : record.date.startsWith(`${period.year}-`),
  )
}

function recordsForTab(source: SummarySource, tab: SummaryTabId): SummaryRecord[] {
  if (tab === 'income') {
    return source.income.entries.map((entry) => ({
      date: entry.date,
      itemId: entry.sourceId,
      amount: entry.amount,
    }))
  }
  if (tab === 'expense') {
    return source.expenses.entries
      .filter((entry) => entry.categoryId !== CARD_CATEGORY_ID)
      .map((entry) => ({
        date: entry.date,
        itemId: entry.categoryId,
        amount: entry.amount,
      }))
  }
  return source.assetFormation.entries.map((entry) => ({
    date: entry.date,
    itemId: entry.categoryId,
    amount: entry.amount,
  }))
}

function orderedItems(
  source: SummarySource,
  tab: SummaryTabId,
): Array<{ id: string; name: string }> {
  const known =
    tab === 'income'
      ? source.income.sources.map((item) => ({ id: item.id, name: item.name }))
      : categoriesForTab(source.master, tab).map((category) => ({
          id: category.id,
          name:
            tab === 'assetFormation'
              ? assetFormationDisplayName(category)
              : category.name,
        }))

  const knownIds = new Set(known.map((item) => item.id))
  const extras: Array<{ id: string; name: string }> = []
  for (const record of recordsForTab(source, tab)) {
    if (knownIds.has(record.itemId) || extras.some((item) => item.id === record.itemId)) {
      continue
    }
    extras.push({ id: record.itemId, name: '（項目なし）' })
  }
  return [...known, ...extras]
}

function categoriesForTab(
  master: MasterData,
  tab: Exclude<SummaryTabId, 'income'>,
): MasterCategory[] {
  const groups = tab === 'expense' ? livingGroups : assetGroups
  const categories: MasterCategory[] = []
  for (const groupId of groups) {
    categories.push(
      ...orderCategories(
        master.categories.filter(
          (category) => category.groupId === groupId && category.id !== CARD_CATEGORY_ID,
        ),
        groupId,
      ),
    )
  }
  return categories
}

function sumByItem(records: SummaryRecord[]): Map<string, number> {
  const amounts = new Map<string, number>()
  for (const record of records) {
    amounts.set(record.itemId, (amounts.get(record.itemId) ?? 0) + record.amount)
  }
  return amounts
}

function yearsWithRecords(source: SummarySource, tab: SummaryTabId): number[] {
  const years = new Set<number>()
  for (const record of recordsForTab(source, tab)) {
    if (record.amount > 0) {
      years.add(Number(record.date.slice(0, 4)))
    }
  }
  return [...years].sort((left, right) => left - right)
}

export function monthFromYear(month: Month, year: number): Month {
  return { year, month: month.month }
}

export function yearFromMonth(month: Month): number {
  return month.year
}
