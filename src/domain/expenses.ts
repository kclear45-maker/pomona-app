import {
  createId,
  visibleCategories,
  type MasterCategory,
  type MasterData,
  type MasterGroupId,
} from './master.ts'

export type ExpenseEntry = {
  id: string
  date: string
  categoryId: string
  amount: number
  fromBudget?: true
  subItemId?: string
  paidByCard?: true
}

export type ExpenseData = {
  entries: ExpenseEntry[]
}

export type Month = {
  year: number
  month: number
}

const livingGroups: MasterGroupId[] = ['fixed', 'variable']

export function emptyExpenseData(): ExpenseData {
  return { entries: [] }
}

export function parseExpenseData(value: unknown): ExpenseData | null {
  if (value === undefined) {
    return emptyExpenseData()
  }
  if (!isRecord(value) || !Array.isArray(value.entries)) {
    return null
  }

  const entries: ExpenseEntry[] = []
  for (const entry of value.entries) {
    const parsed = parseEntry(entry)
    if (parsed === null) {
      return null
    }
    entries.push(parsed)
  }
  return { entries }
}

export function currentMonth(now = new Date()): Month {
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

export function shiftMonth(month: Month, offset: number): Month {
  const date = new Date(month.year, month.month - 1 + offset, 1)
  return { year: date.getFullYear(), month: date.getMonth() + 1 }
}

export function monthKey(month: Month): string {
  return `${month.year}-${String(month.month).padStart(2, '0')}`
}

export function formatMonthLabel(month: Month): string {
  return `${month.year}年 ${month.month}月`
}

export function formatEntryDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (match === null) {
    return date
  }
  return `${Number(match[2])}/${Number(match[3])}`
}

export function defaultEntryDate(month: Month, now = new Date()): string {
  const today = currentMonth(now)
  if (today.year === month.year && today.month === month.month) {
    return formatIsoDate(now)
  }
  return `${monthKey(month)}-01`
}

export function isDateInMonth(date: string, month: Month): boolean {
  return isValidDate(date) && date.slice(0, 7) === monthKey(month)
}

export function monthDateBounds(month: Month): { min: string; max: string } {
  const lastDay = new Date(month.year, month.month, 0).getDate()
  const key = monthKey(month)
  return {
    min: `${key}-01`,
    max: `${key}-${String(lastDay).padStart(2, '0')}`,
  }
}

export function expenseCategoryChoices(
  master: MasterData,
  keepCategoryId: string | null,
  groupIds: MasterGroupId[] = livingGroups,
): MasterCategory[] {
  const choices: MasterCategory[] = []
  for (const groupId of groupIds) {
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
    if (kept !== undefined) {
      choices.unshift(kept)
    }
  }

  return choices
}

export function expenseCategoryName(master: MasterData, categoryId: string): string {
  const category = master.categories.find((item) => item.id === categoryId)
  return category?.name ?? '（項目なし）'
}

export function entriesInMonth(data: ExpenseData, month: Month): ExpenseEntry[] {
  return data.entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => isDateInMonth(entry.date, month))
    .sort(
      (left, right) =>
        left.entry.date.localeCompare(right.entry.date) || left.index - right.index,
    )
    .map(({ entry }) => entry)
}

export function expenseTotal(entries: ExpenseEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.amount, 0)
}

export function formatYen(amount: number): string {
  return `¥${amount.toLocaleString('ja-JP')}`
}

export function parseAmountInput(raw: string): number | null {
  const digits = raw.replace(/[,，]/g, '')
  if (!/^\d+$/.test(digits)) {
    return null
  }
  const amount = Number(digits)
  if (!Number.isSafeInteger(amount)) {
    return null
  }
  return amount
}

export function addExpense(
  data: ExpenseData,
  input: {
    date: string
    categoryId: string
    amount: number
    fromBudget?: true
    subItemId?: string
    paidByCard?: true
  },
): ExpenseData {
  const entry: ExpenseEntry = {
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

export function updateExpense(
  data: ExpenseData,
  entryId: string,
  input: { date: string; categoryId: string; amount: number; paidByCard?: true },
): ExpenseData {
  return {
    entries: data.entries.map((entry) => {
      if (entry.id !== entryId) {
        return entry
      }
      const next: ExpenseEntry = {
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

export function deleteExpense(data: ExpenseData, entryId: string): ExpenseData {
  return {
    entries: data.entries.filter((entry) => entry.id !== entryId),
  }
}

function parseEntry(value: unknown): ExpenseEntry | null {
  if (!isRecord(value)) {
    return null
  }
  if (typeof value.id !== 'string' || value.id.length === 0) {
    return null
  }
  if (typeof value.date !== 'string' || !isValidDate(value.date)) {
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
  const entry: ExpenseEntry = {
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

function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (match === null) {
    return false
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

function formatIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
