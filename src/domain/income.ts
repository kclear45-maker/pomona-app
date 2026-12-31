import { createId } from './master.ts'
import { isDateInMonth, type Month } from './expenses.ts'

export type IncomeSourceOrigin = 'initial' | 'custom'

export type IncomeSource = {
  id: string
  name: string
  origin: IncomeSourceOrigin
  deleted: boolean
}

export type IncomeEntry = {
  id: string
  date: string
  sourceId: string
  amount: number
}

export type IncomeData = {
  sources: IncomeSource[]
  entries: IncomeEntry[]
}

const initialSources: IncomeSource[] = [
  { id: 'salary', name: '給与', origin: 'initial', deleted: false },
  { id: 'other', name: 'その他', origin: 'initial', deleted: false },
]

export function emptyIncomeData(): IncomeData {
  return {
    sources: initialSources.map((source) => ({ ...source })),
    entries: [],
  }
}

export function parseIncomeData(value: unknown): IncomeData | null {
  if (value === undefined) {
    return emptyIncomeData()
  }
  if (!isRecord(value) || !Array.isArray(value.sources) || !Array.isArray(value.entries)) {
    return null
  }

  const sources: IncomeSource[] = []
  for (const source of value.sources) {
    const parsed = parseSource(source)
    if (parsed === null) {
      return null
    }
    sources.push(parsed)
  }

  const entries: IncomeEntry[] = []
  for (const entry of value.entries) {
    const parsed = parseEntry(entry)
    if (parsed === null) {
      return null
    }
    entries.push(parsed)
  }

  return { sources: withInitialSources(sources), entries }
}

export function incomeSourceChoices(data: IncomeData, keepSourceId: string | null): IncomeSource[] {
  const choices = data.sources.filter((source) => !source.deleted || source.id === keepSourceId)
  if (keepSourceId !== null && !choices.some((source) => source.id === keepSourceId)) {
    const kept = data.sources.find((source) => source.id === keepSourceId)
    if (kept !== undefined) {
      choices.unshift(kept)
    }
  }
  return choices
}

export function incomeSourceName(data: IncomeData, sourceId: string): string {
  return data.sources.find((source) => source.id === sourceId)?.name ?? '（項目なし）'
}

export function incomeEntriesInMonth(data: IncomeData, month: Month): IncomeEntry[] {
  return data.entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => isDateInMonth(entry.date, month))
    .sort(
      (left, right) =>
        left.entry.date.localeCompare(right.entry.date) || left.index - right.index,
    )
    .map(({ entry }) => entry)
}

export function incomeTotal(entries: IncomeEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.amount, 0)
}

export function addIncome(
  data: IncomeData,
  input: { date: string; sourceId: string; amount: number },
): IncomeData {
  return {
    ...data,
    entries: [
      ...data.entries,
      {
        id: createId(),
        date: input.date,
        sourceId: input.sourceId,
        amount: input.amount,
      },
    ],
  }
}

export function updateIncome(
  data: IncomeData,
  entryId: string,
  input: { date: string; sourceId: string; amount: number },
): IncomeData {
  return {
    ...data,
    entries: data.entries.map((entry) =>
      entry.id === entryId
        ? { ...entry, date: input.date, sourceId: input.sourceId, amount: input.amount }
        : entry,
    ),
  }
}

export function deleteIncome(data: IncomeData, entryId: string): IncomeData {
  return {
    ...data,
    entries: data.entries.filter((entry) => entry.id !== entryId),
  }
}

export function addIncomeSource(data: IncomeData, name: string): IncomeData | string {
  const trimmed = name.trim()
  const error = sourceNameError(data, trimmed, null)
  if (error !== null) {
    return error
  }
  return {
    ...data,
    sources: [
      ...data.sources,
      { id: createId(), name: trimmed, origin: 'custom', deleted: false },
    ],
  }
}

export function renameIncomeSource(data: IncomeData, sourceId: string, name: string): IncomeData | string {
  const source = data.sources.find((item) => item.id === sourceId)
  if (source === undefined || source.origin !== 'custom' || source.deleted) {
    return 'この収入源は変更できません'
  }
  const trimmed = name.trim()
  const error = sourceNameError(data, trimmed, sourceId)
  if (error !== null) {
    return error
  }
  return {
    ...data,
    sources: data.sources.map((item) => (item.id === sourceId ? { ...item, name: trimmed } : item)),
  }
}

export function deleteIncomeSource(data: IncomeData, sourceId: string): IncomeData | string {
  const source = data.sources.find((item) => item.id === sourceId)
  if (source === undefined || source.origin !== 'custom' || source.deleted) {
    return 'この収入源は削除できません'
  }
  return {
    ...data,
    sources: data.sources.map((item) => (item.id === sourceId ? { ...item, deleted: true } : item)),
  }
}

function sourceNameError(data: IncomeData, name: string, ignoreId: string | null): string | null {
  if (name === '') {
    return '収入源の名前を入力してください'
  }
  const duplicated = data.sources.some(
    (source) => !source.deleted && source.id !== ignoreId && source.name === name,
  )
  if (duplicated) {
    return '同じ名前の収入源があります'
  }
  return null
}

function withInitialSources(sources: IncomeSource[]): IncomeSource[] {
  const next = [...sources]
  for (const initial of initialSources) {
    if (!next.some((source) => source.id === initial.id)) {
      next.unshift({ ...initial })
    }
  }
  return next
}

function parseSource(value: unknown): IncomeSource | null {
  if (!isRecord(value)) {
    return null
  }
  if (typeof value.id !== 'string' || value.id.length === 0) {
    return null
  }
  if (typeof value.name !== 'string' || value.name.trim() === '') {
    return null
  }
  if (value.origin !== 'initial' && value.origin !== 'custom') {
    return null
  }
  if (typeof value.deleted !== 'boolean') {
    return null
  }
  return {
    id: value.id,
    name: value.name,
    origin: value.origin,
    deleted: value.deleted,
  }
}

function parseEntry(value: unknown): IncomeEntry | null {
  if (!isRecord(value)) {
    return null
  }
  if (typeof value.id !== 'string' || value.id.length === 0) {
    return null
  }
  if (typeof value.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.date)) {
    return null
  }
  if (typeof value.sourceId !== 'string' || value.sourceId.length === 0) {
    return null
  }
  if (typeof value.amount !== 'number' || !Number.isSafeInteger(value.amount) || value.amount < 0) {
    return null
  }
  return {
    id: value.id,
    date: value.date,
    sourceId: value.sourceId,
    amount: value.amount,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
