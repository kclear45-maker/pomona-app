import { useState } from 'react'
import MasterModal, { ModalDeleteButton } from '../components/MasterModal.tsx'
import type { AssetFormationData } from '../domain/assetFormation.ts'
import type { AssetGoal } from '../domain/assetGoal.ts'
import type { AssetBalanceData } from '../domain/assets.ts'
import { parseBudgetAmountInput, type BudgetData } from '../domain/budgets.ts'
import { carryoverAmount, type CarryoverData } from '../domain/carryover.ts'
import {
  currentMonth,
  formatYen,
  type ExpenseData,
} from '../domain/expenses.ts'
import {
  formatTodayLabel,
  homeBudgetItems,
  homeFigures,
  progressRatio,
  type HomeBudgetItem,
  type HomeCardFigures,
} from '../domain/home.ts'
import type { IncomeData } from '../domain/income.ts'
import type { MasterData } from '../domain/master.ts'
import '../styles/HomeScreen.css'

type HomeScreenProps = {
  master: MasterData
  expenses: ExpenseData
  income: IncomeData
  budgets: BudgetData
  assets: AssetBalanceData
  assetFormation: AssetFormationData
  carryovers: CarryoverData
  assetGoal: AssetGoal
  canEdit: boolean
  onAssetGoalChange: (assetGoal: AssetGoal) => void
}

type HomeDraft = {
  amount: string
  error: string | null
}

export default function HomeScreen({
  master,
  expenses,
  income,
  budgets,
  assets,
  assetFormation,
  carryovers,
  assetGoal,
  canEdit,
  onAssetGoalChange,
}: HomeScreenProps) {
  const month = currentMonth()
  const [draft, setDraft] = useState<HomeDraft | null>(null)
  const [expandedBudget, setExpandedBudget] = useState<'living' | 'asset' | null>(null)
  const figures = homeFigures({
    month,
    master,
    expenses,
    income,
    budgets,
    assets,
    carryovers,
    assetFormation,
  })
  const goalRatio = assetGoal === null ? null : progressRatio(figures.assets, assetGoal)
  const carryoverMissing = canEdit && carryoverAmount(carryovers, month) === null
  const inflow = figures.carryover + figures.income
  const outflow = figures.expense + figures.assetPaidOut
  const cardPlanned = figures.card !== null && figures.card.planned !== null
  const budgetItems = homeBudgetItems({
    month,
    master,
    expenses,
    assetFormation,
    budgets,
  })

  function openGoal() {
    setDraft({
      amount: assetGoal === null ? '' : String(assetGoal),
      error: null,
    })
  }

  function saveDraft() {
    if (draft === null) {
      return
    }
    const parsed = parseBudgetAmountInput(draft.amount)
    if (parsed === null) {
      setDraft({ ...draft, error: '金額は0以上の整数で入力してください' })
      return
    }
    onAssetGoalChange(parsed.kind === 'unset' ? null : parsed.amount)
    setDraft(null)
  }

  function deleteGoal() {
    if (!window.confirm('この目標を削除しますか？')) {
      return
    }
    onAssetGoalChange(null)
    setDraft(null)
  }

  return (
    <section className="home-screen" aria-label="ホーム">
      <p className="home-date">{formatTodayLabel()}</p>

      <section className="home-card home-remaining-card">
        <h2 className="home-card-title">自由に使える金額</h2>
        <p className="home-bar-caption home-remaining-caption">
          繰越と収入から、支出・資産形成・カードの未払い分を引いた額
        </p>
        {carryoverMissing && (
          <p className="home-carryover-notice">
            <strong>繰越が未入力です</strong>
            <span>収支の「収入」タブから入力できます</span>
          </p>
        )}
        <div className="home-calc">
          <div className="home-calc-row">
            <span className="home-calc-op" aria-hidden="true" />
            <span className="home-calc-label">繰越＋今月の収入</span>
            <span className="home-calc-amount">{formatYen(inflow)}</span>
          </div>
          <div
            className={
              cardPlanned ? 'home-calc-row' : 'home-calc-row home-calc-outflow'
            }
          >
            <span className="home-calc-op">－</span>
            <span className="home-calc-label">
              今月の支出＋
              <span className="home-flow-keep">資産形成の実績</span>
            </span>
            <span className="home-calc-amount">{formatYen(outflow)}</span>
          </div>
          {cardPlanned && (
            <div className="home-calc-row home-calc-outflow">
              <span className="home-calc-op">－</span>
              <span className="home-calc-label">カード引き落とし（未払い）</span>
              <span className="home-calc-amount">{formatYen(figures.cardUnpaid)}</span>
            </div>
          )}
        </div>
        <p className="home-remaining-amount">{formatYen(figures.free)}</p>
        <SurplusBreakdown
          inflow={inflow}
          expense={figures.expense}
          assetActual={figures.assetPaidOut}
          cardUnpaid={figures.cardUnpaid}
          surplus={figures.free}
        />
        {figures.card !== null && <CardWithdrawalRow card={figures.card} />}
      </section>

      <section className="home-card home-remaining-card">
        <h2 className="home-card-title">今月の予算の残り</h2>
        <p className="home-bar-caption">予算から、すでに使った額を引いた残り</p>
        <BudgetUseRow
          label="生活費"
          usedLabel="使った額"
          used={figures.expenseUsed}
          budget={figures.budget}
          budgetSet={figures.budgetSet}
          tone="expense"
          items={budgetItems.living}
          expanded={expandedBudget === 'living'}
          onToggle={() =>
            setExpandedBudget((current) => (current === 'living' ? null : 'living'))
          }
        />
        <BudgetUseRow
          label="資産形成"
          usedLabel="資産形成の実績"
          used={figures.assetActual}
          budget={figures.assetBudget}
          budgetSet={figures.assetBudgetSet}
          tone="asset"
          items={budgetItems.asset}
          expanded={expandedBudget === 'asset'}
          onToggle={() =>
            setExpandedBudget((current) => (current === 'asset' ? null : 'asset'))
          }
        />
      </section>

      <section className="home-card home-asset-card">
        <h2 className="home-card-title">資産の合計</h2>
        <p className="home-asset-amount">{formatYen(figures.assets)}</p>
        {goalRatio !== null && <ProgressBar ratio={goalRatio} />}
        <button
          type="button"
          className="home-goal-row"
          disabled={!canEdit}
          aria-label={assetGoal === null ? '資産の目標を入力' : '資産の目標を変更'}
          onClick={openGoal}
        >
          <span>{assetGoal === null ? '目標を入力' : '目標'}</span>
          {assetGoal !== null && <span>{formatYen(assetGoal)}</span>}
        </button>
      </section>

      {draft !== null && (
        <HomeDialog
          draft={draft}
          onChange={setDraft}
          onClose={() => setDraft(null)}
          onSave={saveDraft}
          onDelete={assetGoal === null ? null : deleteGoal}
        />
      )}
    </section>
  )
}

function SurplusBreakdown({
  inflow,
  expense,
  assetActual,
  cardUnpaid,
  surplus,
}: {
  inflow: number
  expense: number
  assetActual: number
  cardUnpaid: number
  surplus: number
}) {
  const outflow = expense + assetActual + cardUnpaid
  const scale = surplus < 0 ? outflow : inflow
  if (scale <= 0) {
    return null
  }
  const expenseShare = shareOf(expense, scale)
  const assetShare = shareOf(assetActual, scale)
  const cardShare = shareOf(cardUnpaid, scale)
  const surplusShare = surplus < 0 ? 0 : shareOf(surplus, scale)

  return (
    <>
      <div
        className="home-stack-bar"
        role="img"
        aria-label={`合計の内訳 今月の支出 ${formatYen(expense)} 資産形成 ${formatYen(assetActual)} カード未払い ${formatYen(cardUnpaid)} 自由に使える金額 ${formatYen(surplus)}`}
      >
        {expenseShare > 0 && (
          <div className="home-stack-fill is-expense" style={{ width: `${expenseShare * 100}%` }} />
        )}
        {assetShare > 0 && (
          <div className="home-stack-fill is-asset" style={{ width: `${assetShare * 100}%` }} />
        )}
        {cardShare > 0 && (
          <div className="home-stack-fill is-card" style={{ width: `${cardShare * 100}%` }} />
        )}
        {surplusShare > 0 && (
          <div className="home-stack-fill is-surplus" style={{ width: `${surplusShare * 100}%` }} />
        )}
      </div>
      <div className="home-stack-legend">
        <span>
          <i className="home-stack-swatch is-expense" />
          今月の支出 {formatYen(expense)}
        </span>
        <span>
          <i className="home-stack-swatch is-asset" />
          資産形成 {formatYen(assetActual)}
        </span>
      </div>
      {surplus < 0 && (
        <p className="home-bar-caption">
          <span className="home-flow-keep">今月の支出・資産形成・</span>
          <span className="home-flow-keep">カードの未払い分が、合計を超えています</span>
        </p>
      )}
    </>
  )
}

function CardWithdrawalRow({ card }: { card: HomeCardFigures }) {
  if (card.planned === null) {
    return (
      <p className="home-card-withdrawal home-card-withdrawal-unset">
        カード引き落としの予定が未入力です
      </p>
    )
  }
  const unpaid = Math.max(0, card.planned - card.withdrawn)
  return (
    <p className="home-card-withdrawal">
      {unpaid > 0 && (
        <span>
          <i className="home-stack-swatch is-card" />
          カード未払い {formatYen(unpaid)}
        </span>
      )}
      <span>
        支払い済み {formatYen(card.withdrawn)}
        {card.withdrawn > card.planned && `（予定 ${formatYen(card.planned)}）`}
      </span>
    </p>
  )
}

function BudgetUseRow({
  label,
  usedLabel,
  used,
  budget,
  budgetSet,
  tone,
  items,
  expanded,
  onToggle,
}: {
  label: string
  usedLabel: string
  used: number
  budget: number
  budgetSet: boolean
  tone: 'expense' | 'asset'
  items: HomeBudgetItem[]
  expanded: boolean
  onToggle: () => void
}) {
  const remaining = budget - used
  const over = remaining < 0
  const ratio = budgetUseRatio(used, budget)
  const percent = budget <= 0 ? (used > 0 ? 100 : 0) : Math.round((used / budget) * 100)
  const canExpand = items.length > 0

  return (
    <div className="home-budget-use">
      <button
        type="button"
        className="home-budget-use-toggle"
        aria-expanded={canExpand ? expanded : undefined}
        disabled={!canExpand}
        onClick={onToggle}
      >
        <div className="home-budget-use-heading">
          <span>{label}</span>
          <span className="home-budget-use-heading-end">
            {budgetSet && <span>{percent}%</span>}
            {canExpand && <span className="home-budget-use-caret" aria-hidden="true" />}
          </span>
        </div>
        {budgetSet ? (
          <>
            <div className={`home-budget-use-rest${over ? ' is-over' : ''}`}>
              <span>{over ? '超過' : '残り'}</span>
              <strong>{formatYen(over ? -remaining : remaining)}</strong>
            </div>
            <div
              className="home-bar home-budget-use-bar"
              role="img"
              aria-label={`${label} ${usedLabel} ${formatYen(used)} 予算 ${formatYen(budget)} ${
                over ? `超過 ${formatYen(-remaining)}` : `残り ${formatYen(remaining)}`
              }`}
            >
              <div
                className={`home-bar-fill is-${tone}${over ? ' is-over' : ''}`}
                style={{ width: `${ratio * 100}%` }}
              />
            </div>
            <div className="home-budget-use-meta">
              <span>
                {usedLabel} {formatYen(used)}
              </span>
              <span>予算 {formatYen(budget)}</span>
            </div>
          </>
        ) : (
          <span className="home-bar-caption">予算が未設定です</span>
        )}
      </button>
      {expanded && canExpand && <HomeBudgetItemList items={items} tone={tone} />}
    </div>
  )
}

function HomeBudgetItemList({
  items,
  tone,
}: {
  items: HomeBudgetItem[]
  tone: 'expense' | 'asset'
}) {
  return (
    <ul className="home-budget-item-list">
      {items.map((item, index) => {
        const showParent =
          item.parentName !== null && items[index - 1]?.parentName !== item.parentName
        return (
          <li key={item.key}>
            {showParent && <p className="home-budget-item-parent">{item.parentName}</p>}
            <HomeBudgetItemRow item={item} tone={tone} />
          </li>
        )
      })}
    </ul>
  )
}

function HomeBudgetItemRow({
  item,
  tone,
}: {
  item: HomeBudgetItem
  tone: 'expense' | 'asset'
}) {
  if (item.budget === null) {
    return (
      <div className="home-budget-item">
        <div className="home-budget-item-heading">
          <span className="home-budget-item-name">{item.name}</span>
          <span>予算未設定</span>
        </div>
        <div className="home-budget-item-meta">使った額 {formatYen(item.used)}</div>
      </div>
    )
  }

  const remaining = item.budget - item.used
  const over = remaining < 0
  const ratio = budgetUseRatio(item.used, item.budget)

  return (
    <div className="home-budget-item">
      <div className="home-budget-item-heading">
        <span className="home-budget-item-name">{item.name}</span>
        <span className={over ? 'is-over' : undefined}>
          {over ? `超過 ${formatYen(-remaining)}` : `残り ${formatYen(remaining)}`}
        </span>
      </div>
      <div
        className="home-bar home-budget-item-bar"
        role="img"
        aria-label={`${item.name} 使った額 ${formatYen(item.used)} 予算 ${formatYen(item.budget)} ${
          over ? `超過 ${formatYen(-remaining)}` : `残り ${formatYen(remaining)}`
        }`}
      >
        <div
          className={`home-bar-fill is-${tone}${over ? ' is-over' : ''}`}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  )
}

function budgetUseRatio(used: number, budget: number): number {
  if (budget <= 0) {
    return used > 0 ? 1 : 0
  }
  if (used <= 0) {
    return 0
  }
  if (used >= budget) {
    return 1
  }
  return used / budget
}

function shareOf(part: number, whole: number): number {
  if (whole <= 0 || part <= 0) {
    return 0
  }
  if (part >= whole) {
    return 1
  }
  return part / whole
}

function ProgressBar({ ratio }: { ratio: number }) {
  return (
    <div className="home-bar" aria-hidden="true">
      <div className="home-bar-fill" style={{ width: `${ratio * 100}%` }} />
    </div>
  )
}

function HomeDialog({
  draft,
  onChange,
  onClose,
  onSave,
  onDelete,
}: {
  draft: HomeDraft
  onChange: (draft: HomeDraft) => void
  onClose: () => void
  onSave: () => void
  onDelete: (() => void) | null
}) {
  return (
    <MasterModal title="目標" onClose={onClose}>
      <form
        className="home-form"
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <label className="home-field">
          金額
          <span className="home-amount-input">
            <span aria-hidden="true">¥</span>
            <input
              inputMode="numeric"
              value={draft.amount}
              placeholder="金額を入力"
              onChange={(event) =>
                onChange({ ...draft, amount: event.target.value, error: null })
              }
            />
          </span>
        </label>
        {draft.error !== null && <p className="home-form-error">{draft.error}</p>}
        <div className="home-actions">
          <button type="submit" className="home-save">
            登録
          </button>
          {onDelete !== null && <ModalDeleteButton onClick={onDelete} />}
        </div>
      </form>
    </MasterModal>
  )
}
