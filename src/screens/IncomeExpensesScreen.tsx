import { useState, type ReactNode } from 'react'
import MasterModal from '../components/MasterModal.tsx'
import {
  addAssetFormation,
  assetFormationDisplayName,
  assetFormationEntriesInMonth,
  assetFormationTotal,
  deleteAssetFormation,
  updateAssetFormation,
  type AssetFormationData,
} from '../domain/assetFormation.ts'
import {
  addExpense,
  currentMonth,
  defaultEntryDate,
  deleteExpense,
  formatEntryDate,
  formatMonthLabel,
  formatYen,
  isDateInMonth,
  monthDateBounds,
  parseAmountInput,
  shiftMonth,
  updateExpense,
  type ExpenseData,
  type Month,
} from '../domain/expenses.ts'
import {
  addIncome,
  addIncomeSource,
  deleteIncome,
  deleteIncomeSource,
  incomeEntriesInMonth,
  incomeSourceChoices,
  incomeSourceName,
  incomeTotal,
  renameIncomeSource,
  updateIncome,
  type IncomeData,
  type IncomeEntry,
  type IncomeSource,
} from '../domain/income.ts'
import {
  carryoverAmount,
  carryoverParts,
  setCarryoverParts,
  type CarryoverData,
} from '../domain/carryover.ts'
import {
  budgetAmount,
  categoryBudgetTotal,
  parseBudgetAmountInput,
  type BudgetData,
  type BudgetTarget,
} from '../domain/budgets.ts'
import {
  canAddChecklistPayment,
  categoryMonthEntries,
  categoryMonthTotal,
  checklistCategories,
  checklistTargets,
} from '../domain/budgetChecklist.ts'
import { cardPaidTotal, paidOutExpenseTotal } from '../domain/cardSettlement.ts'
import {
  CARD_CATEGORY_ID,
  fixedCategoryName,
  withInactiveLabel,
  type MasterCategory,
  type MasterData,
} from '../domain/master.ts'
import '../styles/IncomeExpensesScreen.css'

type IncomeTab = 'income' | 'expense' | 'asset'

type IncomeExpensesScreenProps = {
  master: MasterData
  expenses: ExpenseData
  income: IncomeData
  assetFormation: AssetFormationData
  budgets: BudgetData
  carryovers: CarryoverData
  canEdit: boolean
  onChange: (expenses: ExpenseData) => void
  onIncomeChange: (income: IncomeData) => void
  onAssetFormationChange: (assetFormation: AssetFormationData) => void
  onCarryoverChange: (carryovers: CarryoverData) => void
}

type CarryoverDraft = {
  deposit: string
  cash: string
  error: string | null
}

type IncomeDraft = {
  entryId: string | null
  date: string
  sourceId: string
  amount: string
  error: string | null
  newSourceName: string
  sourceError: string | null
  renaming: boolean
  renameName: string
}

type PaymentDraft = {
  kind: 'expense' | 'asset'
  categoryId: string
  subItemId: string | null
  budgetId: string
  name: string
  groupId: MasterCategory['groupId']
  entryId: string | null
  date: string
  amount: string
  error: string | null
  composing: boolean
  canPayByCard: boolean
  paidByCard: boolean
  canAdd: boolean
}

export default function IncomeExpensesScreen({
  master,
  expenses,
  income,
  assetFormation,
  budgets,
  carryovers,
  canEdit,
  onChange,
  onIncomeChange,
  onAssetFormationChange,
  onCarryoverChange,
}: IncomeExpensesScreenProps) {
  const [month, setMonth] = useState(() => currentMonth())
  const [tab, setTab] = useState<IncomeTab>('expense')
  const [incomeDraft, setIncomeDraft] = useState<IncomeDraft | null>(null)
  const [carryoverDraft, setCarryoverDraft] = useState<CarryoverDraft | null>(null)
  const [paymentDraft, setPaymentDraft] = useState<PaymentDraft | null>(null)
  const [expandedPaymentKeys, setExpandedPaymentKeys] = useState<string[]>([])
  const visibleCarryover = carryoverAmount(carryovers, month)
  const visibleCarryoverParts = carryoverParts(carryovers, month)
  const visibleIncome = incomeEntriesInMonth(income, month)
  const visibleAssetFormation = assetFormationEntriesInMonth(assetFormation, month)
  const carryoverAndIncome = (visibleCarryover ?? 0) + incomeTotal(visibleIncome)
  const expenseItems = checklistCategories(
    master,
    ['fixed', 'variable'],
    budgets,
    expenses.entries,
    month,
  )
  const expenseBudgetItems = expenseItems.filter((item) => item.id !== CARD_CATEGORY_ID)
  const cardItems = expenseItems.filter((item) => item.id === CARD_CATEGORY_ID)
  const assetBudgetItems = checklistCategories(
    master,
    ['invest', 'saving'],
    budgets,
    assetFormation.entries,
    month,
  )
  const monthExpenseTotal = paidOutExpenseTotal(expenses, month)
  const monthCardPaid = cardPaidTotal(expenses.entries, month)
  const monthAssetCardPaid = cardPaidTotal(assetFormation.entries, month)
  const previousMonth = shiftMonth(month, -1)
  const previousCardPaid =
    cardPaidTotal(expenses.entries, previousMonth) +
    cardPaidTotal(assetFormation.entries, previousMonth)

  function selectTab(next: IncomeTab) {
    setTab(next)
    setIncomeDraft(null)
    setCarryoverDraft(null)
    setPaymentDraft(null)
    setExpandedPaymentKeys([])
  }

  function openCarryover() {
    setCarryoverDraft({
      deposit: visibleCarryoverParts === null ? '' : String(visibleCarryoverParts.deposit),
      cash: visibleCarryoverParts === null ? '' : String(visibleCarryoverParts.cash),
      error: null,
    })
  }

  function saveCarryover() {
    if (carryoverDraft === null) {
      return
    }
    const deposit = parseBudgetAmountInput(carryoverDraft.deposit)
    const cash = parseBudgetAmountInput(carryoverDraft.cash)
    if (deposit === null || cash === null) {
      setCarryoverDraft({ ...carryoverDraft, error: '金額は0以上の整数で入力してください' })
      return
    }
    if (deposit.kind === 'unset' && cash.kind === 'unset') {
      if (visibleCarryover !== null) {
        setCarryoverDraft({ ...carryoverDraft, error: '預金と現金を入力してください' })
        return
      }
      setCarryoverDraft(null)
      return
    }
    onCarryoverChange(
      setCarryoverParts(carryovers, month, {
        deposit: deposit.kind === 'unset' ? 0 : deposit.amount,
        cash: cash.kind === 'unset' ? 0 : cash.amount,
      }),
    )
    setCarryoverDraft(null)
  }

  function deleteCarryover() {
    if (!window.confirm('この繰越を削除しますか？')) {
      return
    }
    onCarryoverChange(setCarryoverParts(carryovers, month, null))
    setCarryoverDraft(null)
  }

  function openNewIncome() {
    const choices = incomeSourceChoices(income, null)
    setIncomeDraft({
      entryId: null,
      date: defaultEntryDate(month),
      sourceId: choices[0]?.id ?? '',
      amount: '',
      error: null,
      newSourceName: '',
      sourceError: null,
      renaming: false,
      renameName: '',
    })
  }

  function openIncome(entry: IncomeEntry) {
    setIncomeDraft({
      entryId: entry.id,
      date: entry.date,
      sourceId: entry.sourceId,
      amount: String(entry.amount),
      error: null,
      newSourceName: '',
      sourceError: null,
      renaming: false,
      renameName: '',
    })
  }

  function saveIncomeDraft() {
    if (incomeDraft === null) {
      return
    }
    const keepSourceId = keptIncomeSourceId(income, incomeDraft)
    const error = validateIncomeDraft(incomeDraft, month, income, keepSourceId)
    if (error !== null) {
      setIncomeDraft({ ...incomeDraft, error })
      return
    }
    const amount = parseAmountInput(incomeDraft.amount)
    if (amount === null) {
      return
    }
    const input = { date: incomeDraft.date, sourceId: incomeDraft.sourceId, amount }
    onIncomeChange(
      incomeDraft.entryId === null
        ? addIncome(income, input)
        : updateIncome(income, incomeDraft.entryId, input),
    )
    setIncomeDraft(null)
  }

  function deleteIncomeDraft() {
    if (incomeDraft?.entryId === null || incomeDraft === null) {
      return
    }
    if (!window.confirm('この収入を削除しますか？')) {
      return
    }
    onIncomeChange(deleteIncome(income, incomeDraft.entryId))
    setIncomeDraft(null)
  }

  function addSourceFromDraft() {
    if (incomeDraft === null) {
      return
    }
    const next = addIncomeSource(income, incomeDraft.newSourceName)
    if (typeof next === 'string') {
      setIncomeDraft({ ...incomeDraft, sourceError: next })
      return
    }
    onIncomeChange(next)
    const created = next.sources[next.sources.length - 1]
    setIncomeDraft({
      ...incomeDraft,
      sourceId: created?.id ?? incomeDraft.sourceId,
      newSourceName: '',
      sourceError: null,
      renaming: false,
      error: null,
    })
  }

  function renameSourceFromDraft() {
    if (incomeDraft === null) {
      return
    }
    const next = renameIncomeSource(income, incomeDraft.sourceId, incomeDraft.renameName)
    if (typeof next === 'string') {
      setIncomeDraft({ ...incomeDraft, sourceError: next })
      return
    }
    onIncomeChange(next)
    setIncomeDraft({
      ...incomeDraft,
      renaming: false,
      renameName: '',
      sourceError: null,
    })
  }

  function deleteSourceFromDraft() {
    if (incomeDraft === null) {
      return
    }
    const source = income.sources.find((item) => item.id === incomeDraft.sourceId)
    if (source === undefined || source.origin !== 'custom' || source.deleted) {
      return
    }
    if (!window.confirm('この収入源を削除しますか？登録済みの収入は一覧と合計に残ります。')) {
      return
    }
    const next = deleteIncomeSource(income, source.id)
    if (typeof next === 'string') {
      setIncomeDraft({ ...incomeDraft, sourceError: next })
      return
    }
    onIncomeChange(next)
    const keepSourceId = keptIncomeSourceId(next, incomeDraft)
    const choices = incomeSourceChoices(next, keepSourceId)
    const stillAvailable = choices.some((item) => item.id === incomeDraft.sourceId)
    setIncomeDraft({
      ...incomeDraft,
      sourceId: stillAvailable ? incomeDraft.sourceId : (choices[0]?.id ?? ''),
      renaming: false,
      renameName: '',
      sourceError: null,
    })
  }

  function openCategoryPayment(
    kind: 'expense' | 'asset',
    category: MasterCategory,
    target: BudgetTarget | null = null,
  ) {
    const entries = kind === 'expense' ? expenses.entries : assetFormation.entries
    const subItemId = target?.subItemId ?? null
    const payments = categoryMonthEntries(entries, month, category.id, subItemId, false)
    const onlyPayment = payments.length === 1 ? payments[0] : undefined
    const repeat = isRepeatPaymentGroup(category.groupId)
    const editSingle = onlyPayment !== undefined && !repeat
    const canAdd = canAddChecklistPayment(category, budgets, month, target)
    if (!canAdd && !editSingle) {
      if (payments.length > 0) {
        togglePaymentAccordion(paymentAccordionKey(category.id, subItemId))
      }
      return
    }
    const categoryName = paymentCategoryName(kind, category)
    const budgetId = target?.budgetId ?? category.id
    const canPayByCard = category.id !== CARD_CATEGORY_ID
    setPaymentDraft({
      kind,
      categoryId: category.id,
      subItemId,
      budgetId,
      name: target === null ? categoryName : `${categoryName} / ${target.name}`,
      groupId: category.groupId,
      entryId: editSingle ? onlyPayment.id : null,
      date: editSingle ? onlyPayment.date : defaultEntryDate(month),
      amount: editSingle
        ? String(onlyPayment.amount)
        : repeat || payments.length === 0
          ? initialPaymentAmount(budgetId, budgets, month)
          : '',
      error: null,
      composing: repeat || payments.length === 0 || editSingle,
      canPayByCard,
      paidByCard: editSingle ? onlyPayment.paidByCard === true : false,
      canAdd,
    })
  }

  function openPaymentEntry(
    kind: 'expense' | 'asset',
    category: MasterCategory,
    target: BudgetTarget | null,
    entry: { id: string; date: string; amount: number; paidByCard?: true },
  ) {
    const categoryName = paymentCategoryName(kind, category)
    const subItemId = target?.subItemId ?? null
    const budgetId = target?.budgetId ?? category.id
    const canPayByCard = category.id !== CARD_CATEGORY_ID
    setPaymentDraft({
      kind,
      categoryId: category.id,
      subItemId,
      budgetId,
      name: target === null ? categoryName : `${categoryName} / ${target.name}`,
      groupId: category.groupId,
      entryId: entry.id,
      date: entry.date,
      amount: String(entry.amount),
      error: null,
      composing: true,
      canPayByCard,
      paidByCard: entry.paidByCard === true,
      canAdd: canAddChecklistPayment(category, budgets, month, target),
    })
  }

  function togglePaymentAccordion(key: string) {
    setExpandedPaymentKeys((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    )
  }

  function startAddPayment() {
    if (paymentDraft === null) {
      return
    }
    setPaymentDraft({
      ...paymentDraft,
      entryId: null,
      date: defaultEntryDate(month),
      amount: initialPaymentAmount(paymentDraft.budgetId, budgets, month),
      error: null,
      composing: true,
      paidByCard: false,
    })
  }

  function startEditPayment(entry: { id: string; date: string; amount: number; paidByCard?: true }) {
    if (paymentDraft === null) {
      return
    }
    setPaymentDraft({
      ...paymentDraft,
      entryId: entry.id,
      date: entry.date,
      amount: String(entry.amount),
      error: null,
      composing: true,
      paidByCard: entry.paidByCard === true,
    })
  }

  function savePaymentDraft() {
    if (paymentDraft === null) {
      return
    }
    if (!isDateInMonth(paymentDraft.date, month)) {
      setPaymentDraft({ ...paymentDraft, error: '表示中の月の日付にしてください' })
      return
    }
    const amount = parseAmountInput(paymentDraft.amount)
    if (amount === null) {
      setPaymentDraft({ ...paymentDraft, error: '金額は0以上の整数で入力してください' })
      return
    }
    const paidByCard = paymentDraft.canPayByCard && paymentDraft.paidByCard
    const nextExpenses =
      paymentDraft.kind === 'expense'
        ? paymentDraft.entryId === null
          ? addExpense(expenses, {
              date: paymentDraft.date,
              categoryId: paymentDraft.categoryId,
              amount,
              fromBudget: true,
              ...(paymentDraft.subItemId === null ? {} : { subItemId: paymentDraft.subItemId }),
              ...(paidByCard ? { paidByCard: true as const } : {}),
            })
          : updateExpense(expenses, paymentDraft.entryId, {
              date: paymentDraft.date,
              categoryId: paymentDraft.categoryId,
              amount,
              ...(paidByCard ? { paidByCard: true as const } : {}),
            })
        : expenses
    const nextAssetFormation =
      paymentDraft.kind === 'asset'
        ? paymentDraft.entryId === null
          ? addAssetFormation(assetFormation, {
              date: paymentDraft.date,
              categoryId: paymentDraft.categoryId,
              amount,
              fromBudget: true,
              ...(paymentDraft.subItemId === null ? {} : { subItemId: paymentDraft.subItemId }),
              ...(paidByCard ? { paidByCard: true as const } : {}),
            })
          : updateAssetFormation(assetFormation, paymentDraft.entryId, {
              date: paymentDraft.date,
              categoryId: paymentDraft.categoryId,
              amount,
              ...(paidByCard ? { paidByCard: true as const } : {}),
            })
        : assetFormation
    if (paymentDraft.kind === 'expense') {
      onChange(nextExpenses)
    } else {
      onAssetFormationChange(nextAssetFormation)
    }
    if (isRepeatPaymentGroup(paymentDraft.groupId) || !paymentDraft.canAdd) {
      const key = paymentAccordionKey(paymentDraft.categoryId, paymentDraft.subItemId)
      setExpandedPaymentKeys((current) =>
        current.includes(key) ? current : [...current, key],
      )
    }
    setPaymentDraft(null)
  }

  function deletePaymentEntry() {
    if (paymentDraft === null || paymentDraft.entryId === null) {
      return
    }
    const label = paymentDraft.kind === 'asset' ? '積立' : '支払い'
    if (!window.confirm(`この${label}を削除しますか？`)) {
      return
    }
    const nextExpenses =
      paymentDraft.kind === 'expense'
        ? deleteExpense(expenses, paymentDraft.entryId)
        : expenses
    const nextAssetFormation =
      paymentDraft.kind === 'asset'
        ? deleteAssetFormation(assetFormation, paymentDraft.entryId)
        : assetFormation
    if (paymentDraft.kind === 'expense') {
      onChange(nextExpenses)
    } else {
      onAssetFormationChange(nextAssetFormation)
    }
    if (isRepeatPaymentGroup(paymentDraft.groupId) || !paymentDraft.canAdd) {
      const remaining = categoryMonthEntries(
        paymentDraft.kind === 'expense' ? expenses.entries : assetFormation.entries,
        month,
        paymentDraft.categoryId,
        paymentDraft.subItemId,
        false,
      ).filter((entry) => entry.id !== paymentDraft.entryId)
      if (remaining.length === 0) {
        const key = paymentAccordionKey(paymentDraft.categoryId, paymentDraft.subItemId)
        setExpandedPaymentKeys((current) => current.filter((item) => item !== key))
      }
      setPaymentDraft(null)
      return
    }
    setPaymentDraft({
      ...paymentDraft,
      entryId: null,
      amount: '',
      error: null,
      composing: false,
    })
  }

  function revertCategoryPayments() {
    if (paymentDraft === null) {
      return
    }
    const label = paymentDraft.kind === 'asset' ? '積立' : '支払い'
    if (!window.confirm(`「${paymentDraft.name}」の${label}を取り消しますか？`)) {
      return
    }
    const nextExpenses =
      paymentDraft.kind === 'expense'
        ? {
            entries: expenses.entries.filter(
              (entry) =>
                !(
                  entry.categoryId === paymentDraft.categoryId &&
                  isDateInMonth(entry.date, month) &&
                  (paymentDraft.subItemId === null
                    ? entry.subItemId === undefined
                    : entry.subItemId === paymentDraft.subItemId)
                ),
            ),
          }
        : expenses
    const nextAssetFormation =
      paymentDraft.kind === 'asset'
        ? {
            entries: assetFormation.entries.filter(
              (entry) =>
                !(
                  entry.categoryId === paymentDraft.categoryId &&
                  isDateInMonth(entry.date, month) &&
                  (paymentDraft.subItemId === null
                    ? entry.subItemId === undefined
                    : entry.subItemId === paymentDraft.subItemId)
                ),
            ),
          }
        : assetFormation
    if (paymentDraft.kind === 'expense') {
      onChange(nextExpenses)
    } else {
      onAssetFormationChange(nextAssetFormation)
    }
    setPaymentDraft(null)
  }

  return (
    <section className="income-screen" aria-label="収支">
      <div className="income-month">
        <button
          type="button"
          className="income-month-shift"
          onClick={() => {
            setMonth((value) => shiftMonth(value, -1))
            setCarryoverDraft(null)
            setPaymentDraft(null)
            setExpandedPaymentKeys([])
          }}
        >
          ＜
        </button>
        <p className="income-month-label">{formatMonthLabel(month)}</p>
        <button
          type="button"
          className="income-month-shift"
          onClick={() => {
            setMonth((value) => shiftMonth(value, 1))
            setCarryoverDraft(null)
            setPaymentDraft(null)
            setExpandedPaymentKeys([])
          }}
        >
          ＞
        </button>
      </div>

      <div className="income-tabs" role="tablist" aria-label="収支の区分">
        <TabButton id="income" selected={tab} label="収入" onSelect={selectTab} />
        <TabButton id="expense" selected={tab} label="支出" onSelect={selectTab} />
        <TabButton id="asset" selected={tab} label="資産" onSelect={selectTab} />
      </div>

      {tab === 'income' && (
        <div className="income-panel" role="tabpanel">
          <section className="income-card income-carryover-card">
            <button
              type="button"
              className="income-carryover-row"
              disabled={!canEdit}
              onClick={openCarryover}
            >
              <span className="income-carryover-main">
                <span>前月からの繰越</span>
                <span>{formatYen(visibleCarryover ?? 0)}</span>
              </span>
              {visibleCarryoverParts !== null && (
                <span className="income-carryover-parts">
                  <span className="income-carryover-part">
                    <span>預金</span>
                    <span>{formatYen(visibleCarryoverParts.deposit)}</span>
                  </span>
                  <span className="income-carryover-part">
                    <span>現金</span>
                    <span>{formatYen(visibleCarryoverParts.cash)}</span>
                  </span>
                </span>
              )}
            </button>
          </section>

          <section className="income-card income-total-card">
            <div className="income-total-heading">
              <h2 className="income-total-title">{month.month}月 合計収入</h2>
              <button
                type="button"
                className="income-add"
                aria-label="収入を追加"
                disabled={!canEdit}
                onClick={openNewIncome}
              >
                ＋
              </button>
            </div>
            <p className="income-total-amount">{formatYen(incomeTotal(visibleIncome))}</p>
            <p className="income-total-sub">
              <span>繰越＋今月の収入</span>
              <span>{formatYen(carryoverAndIncome)}</span>
            </p>
          </section>

          {visibleIncome.length > 0 && (
            <ul className="income-card income-entry-list">
              {visibleIncome.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    className="income-entry"
                    disabled={!canEdit}
                    onClick={() => openIncome(entry)}
                  >
                    <span className="income-entry-name">
                      {formatEntryDate(entry.date)} {incomeSourceName(income, entry.sourceId)}
                    </span>
                    <span className="income-entry-amount">{formatYen(entry.amount)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'asset' && (
        <div className="income-panel" role="tabpanel">
          <section className="income-card income-total-card">
            <div className="income-total-heading">
              <h2 className="income-total-title">{month.month}月 合計資産形成</h2>
            </div>
            <p className="income-total-amount">{formatYen(assetFormationTotal(visibleAssetFormation))}</p>
            {monthAssetCardPaid > 0 && (
              <p className="income-total-sub">
                <span>うちカード払い</span>
                <span>{formatYen(monthAssetCardPaid)}</span>
              </p>
            )}
          </section>

          <BudgetPaymentList
            title="予算"
            categories={assetBudgetItems}
            budgets={budgets}
            month={month}
            entries={assetFormation.entries}
            nameOf={assetFormationDisplayName}
            unpaidLabel="未積立"
            expandedKeys={expandedPaymentKeys}
            onOpen={(category, subItem) => openCategoryPayment('asset', category, subItem)}
            onToggle={togglePaymentAccordion}
            onEditEntry={(category, subItem, entry) =>
              openPaymentEntry('asset', category, subItem, entry)
            }
          />
        </div>
      )}

      {tab === 'expense' && (
        <div className="income-expense" role="tabpanel">
          <section className="income-card income-total-card">
            <div className="income-total-heading">
              <h2 className="income-total-title">{month.month}月 合計支出</h2>
            </div>
            <p className="income-total-amount">{formatYen(monthExpenseTotal)}</p>
            {monthCardPaid > 0 && (
              <p className="income-total-sub">
                <span>別途カード払い（翌月以降）</span>
                <span>{formatYen(monthCardPaid)}</span>
              </p>
            )}
          </section>

          <BudgetPaymentList
            title="予算"
            categories={expenseBudgetItems}
            budgets={budgets}
            month={month}
            entries={expenses.entries}
            nameOf={(category) => category.name}
            unpaidLabel="未払い"
            expandedKeys={expandedPaymentKeys}
            onOpen={(category, subItem) => openCategoryPayment('expense', category, subItem)}
            onToggle={togglePaymentAccordion}
            onEditEntry={(category, subItem, entry) =>
              openPaymentEntry('expense', category, subItem, entry)
            }
          />

          {cardItems.length > 0 && (
            <BudgetPaymentList
              title="カード引き落とし"
              note={
                previousCardPaid > 0
                  ? `${previousMonth.month}月にカード払いで記録した額 ${formatYen(previousCardPaid)}`
                  : null
              }
              plannedLabel="予定"
              categories={cardItems}
              budgets={budgets}
              month={month}
              entries={expenses.entries}
              nameOf={(category) => category.name}
              unpaidLabel="未払い"
              expandedKeys={expandedPaymentKeys}
              onOpen={(category, subItem) => openCategoryPayment('expense', category, subItem)}
              onToggle={togglePaymentAccordion}
              onEditEntry={(category, subItem, entry) =>
                openPaymentEntry('expense', category, subItem, entry)
              }
            />
          )}
        </div>
      )}

      {carryoverDraft !== null && (
        <CarryoverDialog
          draft={carryoverDraft}
          previousTotal={visibleCarryoverParts === null ? visibleCarryover : null}
          onChange={setCarryoverDraft}
          onClose={() => setCarryoverDraft(null)}
          onSave={saveCarryover}
          onDelete={visibleCarryover === null ? null : deleteCarryover}
        />
      )}

      {paymentDraft !== null && (
        <CategoryPaymentDialog
          draft={paymentDraft}
          month={month}
          budget={budgetAmount(budgets, month, paymentDraft.budgetId)}
          payments={categoryMonthEntries(
            paymentDraft.kind === 'expense' ? expenses.entries : assetFormation.entries,
            month,
            paymentDraft.categoryId,
            paymentDraft.subItemId,
            false,
          )}
          canEdit={canEdit}
          onChange={setPaymentDraft}
          onClose={() => setPaymentDraft(null)}
          onSave={savePaymentDraft}
          onAdd={startAddPayment}
          onEdit={startEditPayment}
          onDelete={deletePaymentEntry}
          onRevert={revertCategoryPayments}
        />
      )}

      {incomeDraft !== null && (
        <IncomeDialog
          income={income}
          month={month}
          draft={incomeDraft}
          keepSourceId={keptIncomeSourceId(income, incomeDraft)}
          onChange={setIncomeDraft}
          onClose={() => setIncomeDraft(null)}
          onSave={saveIncomeDraft}
          onDelete={incomeDraft.entryId === null ? null : deleteIncomeDraft}
          onAddSource={addSourceFromDraft}
          onRenameSource={renameSourceFromDraft}
          onDeleteSource={deleteSourceFromDraft}
        />
      )}
    </section>
  )
}

function TabButton({
  id,
  selected,
  label,
  onSelect,
}: {
  id: IncomeTab
  selected: IncomeTab
  label: string
  onSelect: (id: IncomeTab) => void
}) {
  const isSelected = id === selected
  return (
    <button
      type="button"
      className={isSelected ? 'income-tab is-selected' : 'income-tab'}
      role="tab"
      aria-selected={isSelected}
      onClick={() => onSelect(id)}
    >
      {label}
    </button>
  )
}

function CarryoverDialog({
  draft,
  previousTotal,
  onChange,
  onClose,
  onSave,
  onDelete,
}: {
  draft: CarryoverDraft
  previousTotal: number | null
  onChange: (draft: CarryoverDraft) => void
  onClose: () => void
  onSave: () => void
  onDelete: (() => void) | null
}) {
  const totalLabel = carryoverDraftTotal(draft.deposit, draft.cash)
  return (
    <MasterModal title="前月からの繰越" onClose={onClose}>
      <form
        className="expense-form"
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        {previousTotal !== null && (
          <p className="income-carryover-previous">
            これまでの繰越 {formatYen(previousTotal)}
          </p>
        )}
        <label className="expense-field">
          預金
          <input
            inputMode="numeric"
            value={draft.deposit}
            placeholder="金額を入力"
            onChange={(event) => onChange({ ...draft, deposit: event.target.value, error: null })}
          />
        </label>
        <label className="expense-field">
          現金
          <input
            inputMode="numeric"
            value={draft.cash}
            placeholder="金額を入力"
            onChange={(event) => onChange({ ...draft, cash: event.target.value, error: null })}
          />
        </label>
        <p className="income-carryover-total">
          <span>合計</span>
          <span>{totalLabel}</span>
        </p>
        {draft.error !== null && <p className="expense-form-error">{draft.error}</p>}
        <div className="expense-actions">
          <button type="submit" className="expense-save">
            登録
          </button>
          {onDelete !== null && (
            <button type="button" className="expense-delete" onClick={onDelete}>
              削除
            </button>
          )}
        </div>
      </form>
    </MasterModal>
  )
}

function carryoverDraftTotal(deposit: string, cash: string): string {
  const parsedDeposit = parseBudgetAmountInput(deposit)
  const parsedCash = parseBudgetAmountInput(cash)
  if (parsedDeposit === null || parsedCash === null) {
    return '—'
  }
  if (parsedDeposit.kind === 'unset' && parsedCash.kind === 'unset') {
    return '—'
  }
  const depositAmount = parsedDeposit.kind === 'unset' ? 0 : parsedDeposit.amount
  const cashAmount = parsedCash.kind === 'unset' ? 0 : parsedCash.amount
  return formatYen(depositAmount + cashAmount)
}

function IncomeDialog({
  income,
  month,
  draft,
  keepSourceId,
  onChange,
  onClose,
  onSave,
  onDelete,
  onAddSource,
  onRenameSource,
  onDeleteSource,
}: {
  income: IncomeData
  month: Month
  draft: IncomeDraft
  keepSourceId: string | null
  onChange: (draft: IncomeDraft) => void
  onClose: () => void
  onSave: () => void
  onDelete: (() => void) | null
  onAddSource: () => void
  onRenameSource: () => void
  onDeleteSource: () => void
}) {
  const choices = incomeSourceChoices(income, keepSourceId)
  const selectedSource = choices.find((source) => source.id === draft.sourceId) ?? null
  const canManageSelected =
    selectedSource !== null && selectedSource.origin === 'custom' && !selectedSource.deleted
  const bounds = monthDateBounds(month)

  return (
    <MasterModal title={draft.entryId === null ? '収入入力' : '収入の変更'} onClose={onClose}>
      <form
        className="expense-form"
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <label className="expense-field">
          日付
          <input
            type="date"
            value={draft.date}
            min={bounds.min}
            max={bounds.max}
            required
            onChange={(event) => onChange({ ...draft, date: event.target.value, error: null })}
          />
        </label>

        <fieldset className="expense-categories">
          <legend>収入源</legend>
          <div className="expense-category-list">
            {choices.map((source) => {
              const selected = source.id === draft.sourceId
              return (
                <button
                  key={source.id}
                  type="button"
                  className={selected ? 'expense-category is-selected' : 'expense-category'}
                  aria-pressed={selected}
                  onClick={() =>
                    onChange({
                      ...draft,
                      sourceId: source.id,
                      error: null,
                      sourceError: null,
                      renaming: false,
                      renameName: '',
                    })
                  }
                >
                  {sourceLabel(source)}
                </button>
              )
            })}
          </div>
        </fieldset>

        {canManageSelected && !draft.renaming && (
          <div className="income-source-actions">
            <button
              type="button"
              className="income-source-action"
              onClick={() =>
                onChange({
                  ...draft,
                  renaming: true,
                  renameName: selectedSource.name,
                  sourceError: null,
                })
              }
            >
              名前を変更
            </button>
            <button type="button" className="income-source-action" onClick={onDeleteSource}>
              収入源を削除
            </button>
          </div>
        )}

        {canManageSelected && draft.renaming && (
          <div className="income-source-rename">
            <label className="expense-field">
              新しい名前
              <input
                value={draft.renameName}
                onChange={(event) =>
                  onChange({ ...draft, renameName: event.target.value, sourceError: null })
                }
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    onRenameSource()
                  }
                }}
              />
            </label>
            <div className="income-source-actions">
              <button type="button" className="income-source-action" onClick={onRenameSource}>
                変更する
              </button>
              <button
                type="button"
                className="income-source-action"
                onClick={() =>
                  onChange({ ...draft, renaming: false, renameName: '', sourceError: null })
                }
              >
                やめる
              </button>
            </div>
          </div>
        )}

        <div className="income-source-add">
          <label className="expense-field">
            収入源を追加
              <input
                value={draft.newSourceName}
                placeholder="収入源の名前"
                onChange={(event) =>
                  onChange({ ...draft, newSourceName: event.target.value, sourceError: null })
                }
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    onAddSource()
                  }
                }}
              />
          </label>
          <button type="button" className="income-source-add-button" onClick={onAddSource}>
            追加
          </button>
        </div>

        {draft.sourceError !== null && <p className="expense-form-error">{draft.sourceError}</p>}

        <label className="expense-field">
          金額
          <input
            inputMode="numeric"
            value={draft.amount}
            placeholder="金額を入力"
            onChange={(event) =>
              onChange({
                ...draft,
                amount: event.target.value,
                error: null,
              })
            }
          />
        </label>

        {draft.error !== null && <p className="expense-form-error">{draft.error}</p>}

        <div className="expense-actions">
          <button type="submit" className="expense-save">
            登録
          </button>
          {onDelete !== null && (
            <button type="button" className="expense-delete" onClick={onDelete}>
              削除
            </button>
          )}
        </div>
      </form>
    </MasterModal>
  )
}

function paymentCategoryName(kind: 'expense' | 'asset', category: MasterCategory): string {
  return withInactiveLabel(
    category,
    kind === 'asset' ? assetFormationDisplayName(category) : category.name,
  )
}

function paymentAccordionKey(categoryId: string, subItemId: string | null): string {
  return `${categoryId}:${subItemId ?? ''}`
}

function BudgetPaymentList({
  title,
  note = null,
  plannedLabel = '予算',
  categories,
  budgets,
  month,
  entries,
  nameOf,
  unpaidLabel,
  expandedKeys = [],
  onOpen,
  onToggle,
  onEditEntry,
}: {
  title: string
  note?: string | null
  plannedLabel?: string
  categories: MasterCategory[]
  budgets: BudgetData
  month: Month
  entries: {
    id: string
    date: string
    categoryId: string
    amount: number
    subItemId?: string
    paidByCard?: true
  }[]
  nameOf: (category: MasterCategory) => string
  unpaidLabel: string
  expandedKeys?: string[]
  onOpen: (category: MasterCategory, subItem: BudgetTarget | null) => void
  onToggle?: (key: string) => void
  onEditEntry?: (
    category: MasterCategory,
    subItem: BudgetTarget | null,
    entry: { id: string; date: string; amount: number; paidByCard?: true },
  ) => void
}) {
  if (categories.length === 0) {
    return <p className="income-section-label">表示できる項目がありません</p>
  }

  return (
    <section className="income-card income-checklist">
      <h3 className="income-checklist-title">{title}</h3>
      {note !== null && <p className="income-checklist-note">{note}</p>}
      <ul className="income-checklist-list">
        {categories.map((category) => {
          const planned = categoryBudgetTotal(budgets, month, category)
          const targets = checklistTargets(category, budgets, entries, month)
          return (
            <li key={category.id}>
              <PaymentListRow
                category={category}
                target={null}
                split={targets.length > 0}
                name={withInactiveLabel(category, nameOf(category))}
                canAdd={canAddChecklistPayment(category, budgets, month, null)}
                planned={planned}
                entries={entries}
                month={month}
                unpaidLabel={unpaidLabel}
                expandedKeys={expandedKeys}
                plannedLabel={plannedLabel}
                onOpen={onOpen}
                onToggle={onToggle}
                onEditEntry={onEditEntry}
              />
              {targets.map((target) => (
                <PaymentListRow
                  key={target.budgetId}
                  category={category}
                  target={target}
                  split={false}
                  name={target.name}
                  canAdd={canAddChecklistPayment(category, budgets, month, target)}
                  planned={budgetAmount(budgets, month, target.budgetId)}
                  entries={entries}
                  month={month}
                  unpaidLabel={unpaidLabel}
                  expandedKeys={expandedKeys}
                  plannedLabel={plannedLabel}
                  onOpen={onOpen}
                  onToggle={onToggle}
                  onEditEntry={onEditEntry}
                />
              ))}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function PaymentListRow({
  category,
  target,
  split,
  name,
  canAdd,
  planned,
  entries,
  month,
  unpaidLabel,
  expandedKeys,
  plannedLabel,
  onOpen,
  onToggle,
  onEditEntry,
}: {
  category: MasterCategory
  target: BudgetTarget | null
  split: boolean
  name: string
  canAdd: boolean
  planned: number | null
  entries: {
    id: string
    date: string
    categoryId: string
    amount: number
    subItemId?: string
    paidByCard?: true
  }[]
  month: Month
  unpaidLabel: string
  expandedKeys: string[]
  plannedLabel: string
  onOpen: (category: MasterCategory, subItem: BudgetTarget | null) => void
  onToggle?: (key: string) => void
  onEditEntry?: (
    category: MasterCategory,
    subItem: BudgetTarget | null,
    entry: { id: string; date: string; amount: number; paidByCard?: true },
  ) => void
}) {
  const subItemId = target?.subItemId ?? null
  const payments = categoryMonthEntries(entries, month, category.id, subItemId, false)
  const paidEntries = categoryMonthEntries(entries, month, category.id, subItemId, split)
  const actual = categoryMonthTotal(entries, month, category.id, subItemId, split)
  const paid = actual > 0 || payments.length > 0
  const amountLabel = paidAmountLabel(paid, actual, unpaidLabel, paidEntries)
  const historyOnly =
    !canAdd && (isRepeatPaymentGroup(category.groupId) || payments.length > 1)
  const accordion =
    (isRepeatPaymentGroup(category.groupId) || historyOnly) && onToggle !== undefined
  const summaryOnly = split || (!canAdd && payments.length === 0)
  const key = paymentAccordionKey(category.id, subItemId)
  const expanded = expandedKeys.includes(key)
  const rowClass = target === null
    ? 'income-checklist-row'
    : 'income-checklist-row income-checklist-subitem'

  if (summaryOnly) {
    return (
      <div className="income-accordion">
        <div className={`${rowClass} income-checklist-summary`}>
          <span>
            <span className="income-checklist-name">
              {renderCategoryName(category.id, name)}
            </span>
            <span className="income-checklist-budget">
              {plannedLabel} {planned === null ? '未設定' : formatYen(planned)}
            </span>
          </span>
          <span className="income-checklist-amount">
            {amountLabel}
          </span>
        </div>
      </div>
    )
  }

  if (!accordion) {
    return (
      <button
        type="button"
        className={`${rowClass} income-checklist-button`}
        onClick={() => onOpen(category, target)}
      >
        <span>
          <span className="income-checklist-name">
            {renderCategoryName(category.id, name)}
          </span>
          <span className="income-checklist-budget">
            {plannedLabel} {planned === null ? '未設定' : formatYen(planned)}
          </span>
        </span>
        <span className="income-checklist-amount">
          {amountLabel}
        </span>
      </button>
    )
  }

  return (
    <div className="income-accordion">
      <div className={rowClass}>
        <button
          type="button"
          className="income-checklist-main"
          onClick={() => onOpen(category, target)}
        >
          <span className="income-checklist-name">
            {renderCategoryName(category.id, name)}
          </span>
          <span className="income-checklist-budget">
            {plannedLabel} {planned === null ? '未設定' : formatYen(planned)}
          </span>
        </button>
        <button
          type="button"
          className="income-checklist-amount income-accordion-toggle"
          aria-expanded={expanded}
          disabled={payments.length === 0}
          onClick={() => onToggle(key)}
        >
          {amountLabel}
          {payments.length > 0 && (
            <span className="income-accordion-caret" aria-hidden="true" />
          )}
        </button>
      </div>
      {expanded && payments.length > 0 && (
        <PaymentHistoryList
          payments={payments}
          onEdit={(entry) => onEditEntry?.(category, target, entry)}
        />
      )}
    </div>
  )
}

function PaymentHistoryList({
  payments,
  onEdit,
}: {
  payments: { id: string; date: string; amount: number; paidByCard?: true }[]
  onEdit: (entry: { id: string; date: string; amount: number; paidByCard?: true }) => void
}) {
  return (
    <ul className="income-accordion-list">
      {payments.map((entry) => (
        <li key={entry.id}>
          <button
            type="button"
            className="income-accordion-entry"
            onClick={() => onEdit(entry)}
          >
            <span>{formatEntryDate(entry.date)}</span>
            <span className="income-card-pay-mark">
              {entry.paidByCard === true && <CardPayIcon />}
              {formatYen(entry.amount)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function CategoryPaymentDialog({
  draft,
  month,
  budget,
  payments,
  canEdit,
  onChange,
  onClose,
  onSave,
  onAdd,
  onEdit,
  onDelete,
  onRevert,
}: {
  draft: PaymentDraft
  month: Month
  budget: number | null
  payments: { id: string; date: string; amount: number; paidByCard?: true }[]
  canEdit: boolean
  onChange: (draft: PaymentDraft) => void
  onClose: () => void
  onSave: () => void
  onAdd: () => void
  onEdit: (entry: { id: string; date: string; amount: number; paidByCard?: true }) => void
  onDelete: () => void
  onRevert: () => void
}) {
  const bounds = monthDateBounds(month)
  const paidTotal = payments.reduce((sum, entry) => sum + entry.amount, 0)
  const repeat = isRepeatPaymentGroup(draft.groupId)
  const saveLabel = draft.entryId !== null
    ? '登録'
    : draft.kind === 'asset'
      ? '積立済み'
      : '支払い済み'
  const paidLabel = draft.kind === 'asset' ? '積立済' : '支払済'
  const addLabel = draft.kind === 'asset' ? '積立を追加' : '支払いを追加'
  const showDelete = draft.entryId !== null && (payments.length > 1 || repeat)

  return (
    <MasterModal title={draft.name} onClose={onClose}>
      <div className="expense-form">
        <p className="income-payment-summary">
          {draft.categoryId === CARD_CATEGORY_ID ? '予定' : '予算'}{' '}
          {budget === null ? '未設定' : formatYen(budget)}
          {' / '}
          {paidLabel} {formatYen(paidTotal)}
        </p>
        {!repeat && payments.length > 0 && (!draft.composing || payments.length > 1) && (
          <ul className="income-payment-list">
            {payments.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  className="income-entry"
                  disabled={!canEdit}
                  onClick={() => onEdit(entry)}
                >
                  <span>{formatEntryDate(entry.date)}</span>
                  <span className="income-card-pay-mark">
                    {entry.paidByCard === true && <CardPayIcon />}
                    {formatYen(entry.amount)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {draft.composing && (
          <form
            className="expense-form"
            onSubmit={(event) => {
              event.preventDefault()
              onSave()
            }}
          >
            <label className="expense-field">
              日付
              <input
                type="date"
                value={draft.date}
                min={bounds.min}
                max={bounds.max}
                required
                disabled={!canEdit}
                onChange={(event) => onChange({ ...draft, date: event.target.value, error: null })}
              />
            </label>
            <label className="expense-field">
              {draft.categoryId === CARD_CATEGORY_ID ? '明細の合計' : '金額'}
              <input
                inputMode="numeric"
                value={draft.amount}
                placeholder="金額を入力"
                disabled={!canEdit}
                onChange={(event) =>
                  onChange({
                    ...draft,
                    amount: event.target.value,
                    error: null,
                  })
                }
              />
            </label>
            {draft.canPayByCard && (
              <label className="income-card-pay">
                <input
                  type="checkbox"
                  checked={draft.paidByCard}
                  disabled={!canEdit}
                  onChange={(event) =>
                    onChange({ ...draft, paidByCard: event.target.checked, error: null })
                  }
                />
                カード払い（翌月以降の引き落とし）
              </label>
            )}
            {draft.error !== null && <p className="expense-form-error">{draft.error}</p>}
            <div className="expense-actions">
              <button type="submit" className="expense-save" disabled={!canEdit}>
                {saveLabel}
              </button>
              {canEdit && draft.entryId !== null && payments.length === 1 && !showDelete && (
                <button type="button" className="expense-revert" onClick={onRevert}>
                  未払いに戻す
                </button>
              )}
              {showDelete && (
                <button type="button" className="expense-remove" disabled={!canEdit} onClick={onDelete}>
                  削除
                </button>
              )}
            </div>
          </form>
        )}

        {canEdit && draft.canAdd && !draft.composing && !repeat && (
          <div className="expense-actions">
            <button type="button" className="expense-save" onClick={onAdd}>
              {addLabel}
            </button>
            {payments.length === 1 && (
              <button type="button" className="expense-revert" onClick={onRevert}>
                未払いに戻す
              </button>
            )}
          </div>
        )}
      </div>
    </MasterModal>
  )
}

function isRepeatPaymentGroup(groupId: MasterCategory['groupId']): boolean {
  return groupId === 'variable' || groupId === 'invest' || groupId === 'saving'
}

function paidAmountLabel(
  paid: boolean,
  actual: number,
  unpaidLabel: string,
  entries: { paidByCard?: true }[],
): ReactNode {
  if (!paid) {
    return unpaidLabel
  }
  const amount = formatYen(actual)
  if (entries.length > 0 && entries.every((entry) => entry.paidByCard === true)) {
    return (
      <>
        <CardPayIcon />
        {amount}
      </>
    )
  }
  return amount
}

function CardPayIcon() {
  return (
    <svg
      className="income-card-icon"
      viewBox="0 0 24 16"
      role="img"
      aria-label="カード払い"
    >
      <rect
        x="1.2"
        y="1.2"
        width="21.6"
        height="13.6"
        rx="2.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <rect x="1.2" y="4.4" width="21.6" height="3.2" fill="currentColor" />
      <rect x="4.2" y="10.1" width="7.2" height="1.7" rx="0.7" fill="currentColor" />
    </svg>
  )
}

function initialPaymentAmount(
  budgetId: string,
  budgets: BudgetData,
  month: Month,
): string {
  const planned = budgetAmount(budgets, month, budgetId)
  return planned === null ? '' : String(planned)
}

function sourceLabel(source: IncomeSource): string {
  return source.deleted ? `${source.name}（削除済み）` : source.name
}

function keptIncomeSourceId(income: IncomeData, draft: IncomeDraft): string | null {
  if (draft.entryId === null) {
    return null
  }
  return income.entries.find((entry) => entry.id === draft.entryId)?.sourceId ?? draft.sourceId
}

function validateIncomeDraft(
  draft: IncomeDraft,
  month: Month,
  income: IncomeData,
  keepSourceId: string | null,
): string | null {
  if (!isDateInMonth(draft.date, month)) {
    return '表示中の月の日付にしてください'
  }
  const choices = incomeSourceChoices(income, keepSourceId)
  if (!choices.some((source) => source.id === draft.sourceId)) {
    return '収入源を選んでください'
  }
  if (draft.amount === '') {
    return '金額を入力してください'
  }
  if (parseAmountInput(draft.amount) === null) {
    return '金額は0以上の整数にしてください'
  }
  return null
}

function renderCategoryName(categoryId: string, name: string) {
  const fixedName = fixedCategoryName(categoryId)
  if (fixedName === null || !name.startsWith(fixedName)) {
    return name
  }
  const noteStart = name.indexOf('（')
  return (
    <>
      {name.slice(0, noteStart)}
      <span className="income-card-note">{name.slice(noteStart)}</span>
    </>
  )
}
