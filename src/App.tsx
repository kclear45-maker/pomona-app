import { useRef, useState } from 'react'
import AppShell from './components/AppShell.tsx'
import { StorageLoadError, StorageSaveError } from './components/StorageNotice.tsx'
import type { NavScreenId, ScreenId } from './config/screens.ts'
import type { MasterData } from './domain/master.ts'
import AssetsScreen from './screens/AssetsScreen.tsx'
import BudgetScreen from './screens/BudgetScreen.tsx'
import HelpScreen from './screens/HelpScreen.tsx'
import HomeScreen from './screens/HomeScreen.tsx'
import IncomeExpensesScreen from './screens/IncomeExpensesScreen.tsx'
import MasterScreen from './screens/MasterScreen.tsx'
import SummaryScreen from './screens/SummaryScreen.tsx'
import type { AssetFormationData } from './domain/assetFormation.ts'
import type { AssetGoal } from './domain/assetGoal.ts'
import type { AssetBalanceData } from './domain/assets.ts'
import type { BudgetData } from './domain/budgets.ts'
import type { CarryoverData } from './domain/carryover.ts'
import type { ExpenseData } from './domain/expenses.ts'
import type { IncomeData } from './domain/income.ts'
import {
  isBlockedStorage,
  loadStorage,
  persistStorage,
  withAssetFormation,
  withAssetGoal,
  withAssets,
  withBudgets,
  withCarryovers,
  withExpenses,
  withIncome,
  withMaster,
  type StorageState,
} from './storage/appStorage.ts'
import './styles/global.css'

export default function App() {
  const [storage, setStorage] = useState(() => loadStorage())
  const latestStorage = useRef(storage)
  const [screen, setScreen] = useState<NavScreenId>('home')
  const [masterFrom, setMasterFrom] = useState<NavScreenId | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)

  const showing: ScreenId = masterFrom === null ? screen : helpOpen ? 'help' : 'master'

  function toggleMaster() {
    if (masterFrom === null) {
      setMasterFrom(screen)
      return
    }
    if (helpOpen) {
      setHelpOpen(false)
      return
    }
    setScreen(masterFrom)
    setMasterFrom(null)
  }

  function navigate(next: NavScreenId) {
    setHelpOpen(false)
    setMasterFrom(null)
    setScreen(next)
  }

  function persist(next: StorageState) {
    const saved = persistStorage(next)
    latestStorage.current = saved
    setStorage(saved)
  }

  function update(change: (current: StorageState) => StorageState) {
    const current = latestStorage.current
    if (!current.canSave) {
      return
    }
    persist(change(current))
  }

  function updateMaster(master: MasterData) {
    update((current) => withMaster(current, master))
  }

  function updateExpenses(expenses: ExpenseData) {
    update((current) => withExpenses(current, expenses))
  }

  function updateIncome(income: IncomeData) {
    update((current) => withIncome(current, income))
  }

  function updateAssetFormation(assetFormation: AssetFormationData) {
    update((current) => withAssetFormation(current, assetFormation))
  }

  function updateBudgets(budgets: BudgetData) {
    update((current) => withBudgets(current, budgets))
  }

  function updateAssets(assets: AssetBalanceData) {
    update((current) => withAssets(current, assets))
  }

  function updateCarryovers(carryovers: CarryoverData) {
    update((current) => withCarryovers(current, carryovers))
  }

  function updateAssetGoal(assetGoal: AssetGoal) {
    update((current) => withAssetGoal(current, assetGoal))
  }

  if (isBlockedStorage(storage.kind)) {
    return (
      <AppShell
        screenId="home"
        selectedNavId={null}
        storageKind={storage.kind}
        onNavigate={navigate}
        onMasterToggle={toggleMaster}
        hideNavigation
      >
        <StorageLoadError kind={storage.kind} />
      </AppShell>
    )
  }

  return (
    <AppShell
      screenId={showing}
      selectedNavId={masterFrom === null ? screen : null}
      storageKind={storage.kind}
      onNavigate={navigate}
      onMasterToggle={toggleMaster}
      masterToggleLabel={helpOpen ? 'マスタ管理に戻る' : undefined}
    >
      {storage.saveFailed === true && (
        <StorageSaveError onRetry={() => persist(latestStorage.current)} />
      )}
      {showing === 'help' ? (
        <HelpScreen />
      ) : showing === 'master' ? (
        <MasterScreen
          master={storage.data.master}
          canEdit={storage.canSave}
          onChange={updateMaster}
          onOpenHelp={() => setHelpOpen(true)}
        />
      ) : showing === 'incomeExpenses' ? (
        <IncomeExpensesScreen
          master={storage.data.master}
          expenses={storage.data.expenses}
          income={storage.data.income}
          assetFormation={storage.data.assetFormation}
          budgets={storage.data.budgets}
          carryovers={storage.data.carryovers}
          canEdit={storage.canSave}
          onChange={updateExpenses}
          onIncomeChange={updateIncome}
          onAssetFormationChange={updateAssetFormation}
          onCarryoverChange={updateCarryovers}
        />
      ) : showing === 'budget' ? (
        <BudgetScreen
          master={storage.data.master}
          budgets={storage.data.budgets}
          canEdit={storage.canSave}
          onChange={updateBudgets}
        />
      ) : showing === 'assets' ? (
        <AssetsScreen
          master={storage.data.master}
          assets={storage.data.assets}
          canEdit={storage.canSave}
          onChange={updateAssets}
        />
      ) : showing === 'summary' ? (
        <SummaryScreen
          master={storage.data.master}
          expenses={storage.data.expenses}
          income={storage.data.income}
          assetFormation={storage.data.assetFormation}
        />
      ) : (
        <HomeScreen
          master={storage.data.master}
          expenses={storage.data.expenses}
          income={storage.data.income}
          budgets={storage.data.budgets}
          assets={storage.data.assets}
          assetFormation={storage.data.assetFormation}
          carryovers={storage.data.carryovers}
          assetGoal={storage.data.assetGoal}
          canEdit={storage.canSave}
          onAssetGoalChange={updateAssetGoal}
        />
      )}
    </AppShell>
  )
}
