import { monthKey, type Month } from './expenses.ts'

export type CarryoverData = {
  months: Record<string, number>
}

export function emptyCarryoverData(): CarryoverData {
  return { months: {} }
}

export function parseCarryoverData(value: unknown): CarryoverData | null {
  if (value === undefined) {
    return emptyCarryoverData()
  }
  if (!isRecord(value) || !isRecord(value.months)) {
    return null
  }

  const months: Record<string, number> = {}
  for (const [key, amount] of Object.entries(value.months)) {
    if (!isMonthKey(key)) {
      return null
    }
    if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount < 0) {
      return null
    }
    months[key] = amount
  }

  return { months }
}

export function carryoverAmount(data: CarryoverData, month: Month): number | null {
  const amount = data.months[monthKey(month)]
  return amount === undefined ? null : amount
}

export function setCarryoverAmount(
  data: CarryoverData,
  month: Month,
  amount: number | null,
): CarryoverData {
  const key = monthKey(month)
  const months = { ...data.months }
  if (amount === null) {
    delete months[key]
  } else {
    months[key] = amount
  }
  return { months }
}

function isMonthKey(value: string): boolean {
  return /^\d{4}-\d{2}$/.test(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
