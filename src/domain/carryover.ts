import { monthKey, type Month } from './expenses.ts'

export type CarryoverParts = {
  deposit: number
  cash: number
}

export type CarryoverData = {
  months: Record<string, number>
  parts: Record<string, CarryoverParts>
}

export function emptyCarryoverData(): CarryoverData {
  return { months: {}, parts: {} }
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
    if (!isMonthKey(key) || !isCarryoverAmount(amount)) {
      return null
    }
    months[key] = amount
  }

  const parts: Record<string, CarryoverParts> = {}
  if (value.parts !== undefined) {
    if (!isRecord(value.parts)) {
      return null
    }
    for (const [key, part] of Object.entries(value.parts)) {
      if (!isMonthKey(key) || !isRecord(part)) {
        return null
      }
      if (!isCarryoverAmount(part.deposit) || !isCarryoverAmount(part.cash)) {
        return null
      }
      const total = part.deposit + part.cash
      if (!Number.isSafeInteger(total)) {
        return null
      }
      parts[key] = { deposit: part.deposit, cash: part.cash }
      months[key] = total
    }
  }

  return { months, parts }
}

export function carryoverAmount(data: CarryoverData, month: Month): number | null {
  const amount = data.months[monthKey(month)]
  return amount === undefined ? null : amount
}

export function carryoverParts(data: CarryoverData, month: Month): CarryoverParts | null {
  const parts = data.parts[monthKey(month)]
  return parts === undefined ? null : parts
}

export function setCarryoverParts(
  data: CarryoverData,
  month: Month,
  parts: CarryoverParts | null,
): CarryoverData {
  const key = monthKey(month)
  const months = { ...data.months }
  const nextParts = { ...data.parts }
  if (parts === null) {
    delete months[key]
    delete nextParts[key]
  } else {
    months[key] = parts.deposit + parts.cash
    nextParts[key] = parts
  }
  return { months, parts: nextParts }
}

function isCarryoverAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isMonthKey(value: string): boolean {
  return /^\d{4}-\d{2}$/.test(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
