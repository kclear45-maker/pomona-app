import { useState } from 'react'
import MasterModal, { ModalDeleteButton } from '../components/MasterModal.tsx'
import {
  budgetAmount,
  budgetTabGroups,
  budgetTabLabel,
  categoryBudgetTotal,
  copyableBudgets,
  copyPreviousMonthBudgets,
  monthBudgetCategories,
  monthBudgetTargets,
  monthHasAnyBudget,
  parseBudgetAmountInput,
  setBudgetAmount,
  visibleBudgetTotal,
  type BudgetData,
  type BudgetTabId,
} from '../domain/budgets.ts'
import {
  currentMonth,
  formatMonthLabel,
  formatYen,
  shiftMonth,
} from '../domain/expenses.ts'
import {
  CARD_CATEGORY_ID,
  masterGroups,
  withInactiveLabel,
  type MasterCategory,
  type MasterData,
} from '../domain/master.ts'
import '../styles/BudgetScreen.css'

type BudgetScreenProps = {
  master: MasterData
  budgets: BudgetData
  canEdit: boolean
  onChange: (budgets: BudgetData) => void
}

type BudgetSection = {
  key: string
  label: string
  note: string | null
  categories: MasterCategory[]
}

type BudgetDraft = {
  categoryId: string
  title: string
  kindLabel: string
  amount: string
  error: string | null
}

export default function BudgetScreen({
  master,
  budgets,
  canEdit,
  onChange,
}: BudgetScreenProps) {
  const [month, setMonth] = useState(() => currentMonth())
  const [tab, setTab] = useState<BudgetTabId>('living')
  const [draft, setDraft] = useState<BudgetDraft | null>(null)
  const groups = budgetTabGroups(tab)
  const total = visibleBudgetTotal(budgets, month, master, tab)
  const sections: BudgetSection[] = groups.map((groupId) => ({
    key: groupId,
    label: masterGroups[groupId].label,
    note: null,
    categories: monthBudgetCategories(budgets, month, master, [groupId]).filter(
      (category) => category.id !== CARD_CATEGORY_ID,
    ),
  }))
  sections.push({
    key: CARD_CATEGORY_ID,
    label: 'カード引き落とし予定',
    note: '予算合計には含めません',
    categories: monthBudgetCategories(budgets, month, master, groups).filter(
      (category) => category.id === CARD_CATEGORY_ID,
    ),
  })

  function changeMonth(offset: number) {
    setMonth((value) => shiftMonth(value, offset))
    setDraft(null)
  }

  function selectTab(next: BudgetTabId) {
    setTab(next)
    setDraft(null)
  }

  function openCategory(categoryId: string, name: string, parentId: string) {
    const amount = budgetAmount(budgets, month, categoryId)
    const kindLabel = parentId === CARD_CATEGORY_ID ? '予定' : '予算'
    setDraft({
      categoryId,
      title: `${name}(${kindLabel})`,
      kindLabel,
      amount: amount === null ? '' : String(amount),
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
    onChange(
      setBudgetAmount(
        budgets,
        month,
        draft.categoryId,
        parsed.kind === 'unset' ? null : parsed.amount,
      ),
    )
    setDraft(null)
  }

  function deleteDraft() {
    if (draft === null || !window.confirm(`この${draft.kindLabel}を削除しますか？`)) {
      return
    }
    onChange(setBudgetAmount(budgets, month, draft.categoryId, null))
    setDraft(null)
  }

  function copyPreviousMonth() {
    if (!canEdit) {
      return
    }
    if (Object.keys(copyableBudgets(budgets, month, master)).length === 0) {
      window.alert('前月の予算がありません')
      return
    }
    if (
      monthHasAnyBudget(budgets, month) &&
      !window.confirm('表示中の月の予算を上書きしますか？')
    ) {
      return
    }
    onChange(copyPreviousMonthBudgets(budgets, month, master))
    setDraft(null)
  }

  return (
    <section className="budget-screen" aria-label="予算">
      <div className="budget-month">
        <button
          type="button"
          className="budget-month-shift"
          onClick={() => changeMonth(-1)}
        >
          ＜
        </button>
        <p className="budget-month-label">{formatMonthLabel(month)}</p>
        <button
          type="button"
          className="budget-month-shift"
          onClick={() => changeMonth(1)}
        >
          ＞
        </button>
      </div>

      <button
        type="button"
        className="budget-copy"
        disabled={!canEdit}
        onClick={copyPreviousMonth}
      >
        前月の予算をコピー
      </button>

      <div className="budget-tabs" role="tablist" aria-label="予算の区分">
        <TabButton id="living" selected={tab} onSelect={selectTab} />
        <TabButton id="assetBuilding" selected={tab} onSelect={selectTab} />
      </div>

      <div className="budget-panel" role="tabpanel">
        <section className="budget-card budget-total-card">
          <div className="budget-total-heading">
            <h2 className="budget-total-title">
              {month.month}月 予算合計({budgetTabLabel(tab)})
            </h2>
          </div>
          <p className="budget-total-amount">{formatYen(total)}</p>
        </section>

        <div className="budget-scroll" key={`${month.year}-${month.month}-${tab}`}>
          <section className="budget-card budget-group-card">
            {sections.map(({ key, label, note, categories }) => {
              if (categories.length === 0) {
                return null
              }
              return (
                <div key={key} className="budget-group">
                  <h3 className="budget-group-title">{label}</h3>
                  {note !== null && <p className="budget-group-note">{note}</p>}
                  <ul className="budget-item-list">
                    {categories.map((category) => {
                      const targets = monthBudgetTargets(budgets, month, category)
                      const hasSubItems = targets.length > 0
                      const amount = categoryBudgetTotal(budgets, month, category)
                      const name = withInactiveLabel(category, category.name)
                      return (
                        <li key={category.id}>
                          {hasSubItems ? (
                            <div className="budget-item budget-item-summary">
                              <span className="budget-item-name">{name}</span>
                              <span className="budget-item-amount">
                                {amount === null ? '' : formatYen(amount)}
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="budget-item"
                              disabled={!canEdit}
                              onClick={() => openCategory(category.id, name, category.id)}
                            >
                              <span className="budget-item-name">{name}</span>
                              <span className="budget-item-amount">
                                {amount === null ? '' : formatYen(amount)}
                              </span>
                            </button>
                          )}
                          {hasSubItems && (
                            <ul className="budget-subitem-list">
                              {targets.map((target) => {
                                const subAmount = budgetAmount(budgets, month, target.budgetId)
                                return (
                                  <li key={target.budgetId}>
                                    <button
                                      type="button"
                                      className="budget-item budget-subitem"
                                      disabled={!canEdit}
                                      onClick={() =>
                                        openCategory(
                                          target.budgetId,
                                          `${name} / ${target.name}`,
                                          category.id,
                                        )
                                      }
                                    >
                                      <span className="budget-item-name">{target.name}</span>
                                      <span className="budget-item-amount">
                                        {subAmount === null ? '' : formatYen(subAmount)}
                                      </span>
                                    </button>
                                  </li>
                                )
                              })}
                            </ul>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )
            })}
          </section>
        </div>
      </div>

      {draft !== null && (
        <BudgetDialog
          draft={draft}
          onChange={setDraft}
          onClose={() => setDraft(null)}
          onSave={saveDraft}
          onDelete={budgetAmount(budgets, month, draft.categoryId) === null ? null : deleteDraft}
        />
      )}
    </section>
  )
}

function TabButton({
  id,
  selected,
  onSelect,
}: {
  id: BudgetTabId
  selected: BudgetTabId
  onSelect: (id: BudgetTabId) => void
}) {
  const isSelected = id === selected
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isSelected}
      className={isSelected ? 'budget-tab is-selected' : 'budget-tab'}
      onClick={() => onSelect(id)}
    >
      {budgetTabLabel(id)}
    </button>
  )
}

function BudgetDialog({
  draft,
  onChange,
  onClose,
  onSave,
  onDelete,
}: {
  draft: BudgetDraft
  onChange: (draft: BudgetDraft) => void
  onClose: () => void
  onSave: () => void
  onDelete: (() => void) | null
}) {
  return (
    <MasterModal title={draft.title} onClose={onClose}>
      <form
        className="budget-form"
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <label className="budget-field">
          金額
          <input
            inputMode="numeric"
            value={draft.amount}
            placeholder="金額を入力"
            onChange={(event) =>
              onChange({ ...draft, amount: event.target.value, error: null })
            }
          />
        </label>
        {draft.error !== null && <p className="budget-form-error">{draft.error}</p>}
        <div className="budget-actions">
          <button type="submit" className="budget-save">
            登録
          </button>
          {onDelete !== null && <ModalDeleteButton onClick={onDelete} />}
        </div>
      </form>
    </MasterModal>
  )
}
