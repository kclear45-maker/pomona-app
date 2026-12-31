import type { AssetFormationData } from './assetFormation.ts'
import type { AssetGoal } from './assetGoal.ts'
import type { AssetBalanceData } from './assets.ts'
import type { BudgetData } from './budgets.ts'
import type { CarryoverData } from './carryover.ts'
import type { ExpenseData } from './expenses.ts'
import type { IncomeData } from './income.ts'
import type { MasterData } from './master.ts'

export const APP_DATA_VERSION = 1

export type AppData = {
  version: typeof APP_DATA_VERSION
  master: MasterData
  expenses: ExpenseData
  income: IncomeData
  assetFormation: AssetFormationData
  budgets: BudgetData
  assets: AssetBalanceData
  carryovers: CarryoverData
  assetGoal: AssetGoal
}
