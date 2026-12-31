import { CARD_CATEGORY_ID } from './master.ts'
import { isDateInMonth, type ExpenseData, type Month } from './expenses.ts'

/*
 * 予算と項目ごとの実績は「使った月」、手元のお金は「引き落とし月」で数える。
 * カード払いの記録は使った月の実績に入れ、手元からはカード引き落としの明細で引く。
 */

type Payment = {
  date: string
  categoryId: string
  amount: number
  paidByCard?: true
}

function sumInMonth(
  entries: Payment[],
  month: Month,
  include: (entry: Payment) => boolean,
): number {
  let total = 0
  for (const entry of entries) {
    if (isDateInMonth(entry.date, month) && include(entry)) {
      total += entry.amount
    }
  }
  return total
}

function isCardStatement(entry: Payment): boolean {
  return entry.categoryId === CARD_CATEGORY_ID
}

function isCardPayment(entry: Payment): boolean {
  return !isCardStatement(entry) && entry.paidByCard === true
}

/** その月に使った生活費。カード払いを含み、カード引き落としは含まない */
export function usedExpenseTotal(expenses: ExpenseData, month: Month): number {
  return sumInMonth(expenses.entries, month, (entry) => !isCardStatement(entry))
}

/** その月に手元から出た生活費。カード払いを除き、カード引き落としの全額を含む */
export function paidOutExpenseTotal(expenses: ExpenseData, month: Month): number {
  return sumInMonth(expenses.entries, month, (entry) => !isCardPayment(entry))
}

/** その月に手元から出た資産形成。カード払いを除く */
export function paidOutTotal(entries: Payment[], month: Month): number {
  return sumInMonth(entries, month, (entry) => !isCardPayment(entry))
}

/** その月に入力したカード引き落としの合計 */
export function cardStatementTotal(expenses: ExpenseData, month: Month): number {
  return sumInMonth(expenses.entries, month, isCardStatement)
}

export function cardPaidTotal(entries: Payment[], month: Month): number {
  return sumInMonth(entries, month, isCardPayment)
}
