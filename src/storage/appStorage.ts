import {
  emptyAssetFormationData,
  parseAssetFormationData,
  type AssetFormationData,
} from '../domain/assetFormation.ts'
import { parseAssetGoal, type AssetGoal } from '../domain/assetGoal.ts'
import {
  emptyAssetBalanceData,
  parseAssetBalanceData,
  type AssetBalanceData,
} from '../domain/assets.ts'
import { emptyBudgetData, parseBudgetData, type BudgetData } from '../domain/budgets.ts'
import {
  emptyCarryoverData,
  parseCarryoverData,
  type CarryoverData,
} from '../domain/carryover.ts'
import { emptyExpenseData, parseExpenseData, type ExpenseData } from '../domain/expenses.ts'
import { emptyIncomeData, parseIncomeData, type IncomeData } from '../domain/income.ts'
import {
  createInitialMasterData,
  parseMasterData,
  selectUnselectedVisibleCategories,
  type MasterData,
} from '../domain/master.ts'
import { APP_DATA_VERSION, type AppData } from '../domain/types.ts'

export const STORAGE_KEY = 'pomona-app-data'

export type StorageKind =
  | 'empty'
  | 'current'
  | 'invalid-json'
  | 'read-error'
  | 'future-version'
  | 'unsupported'

export type StorageState = {
  kind: StorageKind
  data: AppData
  /**
   * version 1 のときだけ、保存済みオブジェクト全体を持つ。
   * 未知のプロパティを保存時に落とさないために使う。
   */
  persisted: Record<string, unknown> | null
  /** 未保存または現行版のときだけ書き込みを許可する */
  canSave: boolean
  /** 直近の書き込みに失敗し、画面上の内容が保存されていない */
  saveFailed?: boolean
}

export type BlockedStorageKind = Exclude<StorageKind, 'empty' | 'current'>

export function isBlockedStorage(kind: StorageKind): kind is BlockedStorageKind {
  return kind !== 'empty' && kind !== 'current'
}

export type SaveResult = 'saved' | 'refused' | 'write-error'

const emptyData = (): AppData => ({
  version: APP_DATA_VERSION,
  master: createInitialMasterData(),
  expenses: emptyExpenseData(),
  income: emptyIncomeData(),
  assetFormation: emptyAssetFormationData(),
  budgets: emptyBudgetData(),
  assets: emptyAssetBalanceData(),
  carryovers: emptyCarryoverData(),
  assetGoal: null,
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function classifyStoredText(
  rawText: string | null,
  readFailed: boolean,
): StorageState {
  if (readFailed) {
    return blocked('read-error')
  }
  if (rawText === null) {
    return {
      kind: 'empty',
      data: emptyData(),
      persisted: null,
      canSave: true,
    }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return blocked('invalid-json')
  }

  if (!isRecord(parsed)) {
    return blocked('unsupported')
  }

  const version = parsed.version
  if (version === APP_DATA_VERSION) {
    const master = readMaster(parsed.master)
    const expenses = parseExpenseData(parsed.expenses)
    const income = parseIncomeData(parsed.income)
    const assetFormation = parseAssetFormationData(parsed.assetFormation)
    const budgets = parseBudgetData(parsed.budgets)
    const assets = parseAssetBalanceData(parsed.assets)
    const carryovers = parseCarryoverData(parsed.carryovers)
    const assetGoal = parseAssetGoal(parsed.assetGoal)
    if (
      master === null ||
      expenses === null ||
      income === null ||
      assetFormation === null ||
      budgets === null ||
      assets === null ||
      carryovers === null ||
      assetGoal === null
    ) {
      return blocked('unsupported')
    }
    return {
      kind: 'current',
      data: {
        version: APP_DATA_VERSION,
        master,
        expenses,
        income,
        assetFormation,
        budgets,
        assets,
        carryovers,
        assetGoal: assetGoal.goal,
      },
      persisted: parsed,
      canSave: true,
    }
  }

  if (typeof version === 'number' && version > APP_DATA_VERSION) {
    return blocked('future-version')
  }

  return blocked('unsupported')
}

function readMaster(value: unknown): MasterData | null {
  if (value === undefined) {
    return createInitialMasterData()
  }
  return parseMasterData(value)
}

function blocked(kind: BlockedStorageKind): StorageState {
  return {
    kind,
    data: emptyData(),
    persisted: null,
    canSave: false,
  }
}

/** 既知の項目を整え、それ以外のプロパティはそのまま残す */
export function buildSavePayload(state: StorageState): Record<string, unknown> {
  return {
    ...(state.persisted ?? {}),
    version: APP_DATA_VERSION,
    master: state.data.master,
    expenses: state.data.expenses,
    income: state.data.income,
    assetFormation: state.data.assetFormation,
    budgets: state.data.budgets,
    assets: state.data.assets,
    carryovers: state.data.carryovers,
    assetGoal: state.data.assetGoal,
  }
}

export function loadStorage(): StorageState {
  let state: StorageState
  try {
    state = classifyStoredText(localStorage.getItem(STORAGE_KEY), false)
  } catch {
    state = classifyStoredText(null, true)
  }

  const next =
    state.canSave && !hasInitialSelectionMigration(state)
      ? persistMaster(
          withInitialSelectionMigration(state),
          needsMasterSeed(state)
            ? state.data.master
            : selectUnselectedVisibleCategories(state.data.master),
        )
      : state
  return next
}

function persistMaster(state: StorageState, master: MasterData): StorageState {
  const next = withMaster(state, master)
  if (saveStorage(next) === 'saved') {
    return {
      ...next,
      kind: 'current',
      persisted: buildSavePayload(next),
    }
  }
  return { ...next, saveFailed: true }
}

/** 書き込みを行い、成否を反映した状態を返す */
export function persistStorage(state: StorageState): StorageState {
  return { ...state, saveFailed: saveStorage(state) === 'write-error' }
}

export function saveStorage(state: StorageState): SaveResult {
  if (!state.canSave) {
    return 'refused'
  }

  const payload = buildSavePayload(state)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    return 'saved'
  } catch {
    return 'write-error'
  }
}

export function withMaster(state: StorageState, master: MasterData): StorageState {
  return {
    ...state,
    data: {
      ...state.data,
      master,
    },
    persisted: {
      ...(state.persisted ?? {}),
      version: APP_DATA_VERSION,
      master,
    },
  }
}

export function withExpenses(state: StorageState, expenses: ExpenseData): StorageState {
  return {
    ...state,
    data: {
      ...state.data,
      expenses,
    },
    persisted: {
      ...(state.persisted ?? {}),
      version: APP_DATA_VERSION,
      expenses,
    },
  }
}

export function withIncome(state: StorageState, income: IncomeData): StorageState {
  return {
    ...state,
    data: {
      ...state.data,
      income,
    },
    persisted: {
      ...(state.persisted ?? {}),
      version: APP_DATA_VERSION,
      income,
    },
  }
}

export function withAssetFormation(
  state: StorageState,
  assetFormation: AssetFormationData,
): StorageState {
  return {
    ...state,
    data: {
      ...state.data,
      assetFormation,
    },
    persisted: {
      ...(state.persisted ?? {}),
      version: APP_DATA_VERSION,
      assetFormation,
    },
  }
}

export function withBudgets(state: StorageState, budgets: BudgetData): StorageState {
  return {
    ...state,
    data: {
      ...state.data,
      budgets,
    },
    persisted: {
      ...(state.persisted ?? {}),
      version: APP_DATA_VERSION,
      budgets,
    },
  }
}

export function withAssets(state: StorageState, assets: AssetBalanceData): StorageState {
  return {
    ...state,
    data: {
      ...state.data,
      assets,
    },
    persisted: {
      ...(state.persisted ?? {}),
      version: APP_DATA_VERSION,
      assets,
    },
  }
}

export function withCarryovers(state: StorageState, carryovers: CarryoverData): StorageState {
  return {
    ...state,
    data: {
      ...state.data,
      carryovers,
    },
    persisted: {
      ...(state.persisted ?? {}),
      version: APP_DATA_VERSION,
      carryovers,
    },
  }
}

export function withAssetGoal(state: StorageState, assetGoal: AssetGoal): StorageState {
  return {
    ...state,
    data: {
      ...state.data,
      assetGoal,
    },
    persisted: {
      ...(state.persisted ?? {}),
      version: APP_DATA_VERSION,
      assetGoal,
    },
  }
}

const initialSelectionMigratedKey = 'masterInitialSelectionMigrated'
const initialSelectionMigratedVersion = 3

function hasInitialSelectionMigration(state: StorageState): boolean {
  return state.persisted?.[initialSelectionMigratedKey] === initialSelectionMigratedVersion
}

function withInitialSelectionMigration(state: StorageState): StorageState {
  return {
    ...state,
    persisted: {
      ...(state.persisted ?? {}),
      [initialSelectionMigratedKey]: initialSelectionMigratedVersion,
    },
  }
}

function needsMasterSeed(state: StorageState): boolean {
  return state.persisted === null || state.persisted.master === undefined
}
