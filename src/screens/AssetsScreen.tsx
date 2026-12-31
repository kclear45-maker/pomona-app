import { useState } from 'react'
import { AssetDonut, AssetStackedBars, assetColor } from '../components/AssetCharts.tsx'
import MasterModal, { ModalDeleteButton } from '../components/MasterModal.tsx'
import { assetFormationDisplayName } from '../domain/assetFormation.ts'
import {
  allAssetCategories,
  assetAmount,
  monthAssetCategories,
  monthlyAssetBars,
  parseAssetAmountInput,
  setAssetAmount,
  visibleAssetTotal,
  yearlyAssetBars,
  type AssetBalanceData,
  type AssetChartMode,
} from '../domain/assets.ts'
import {
  currentMonth,
  formatMonthLabel,
  formatYen,
  shiftMonth,
} from '../domain/expenses.ts'
import { withInactiveLabel, type MasterData } from '../domain/master.ts'
import '../styles/AssetsScreen.css'

type AssetsScreenProps = {
  master: MasterData
  assets: AssetBalanceData
  canEdit: boolean
  onChange: (assets: AssetBalanceData) => void
}

type AssetDraft = {
  categoryId: string
  name: string
  amount: string
  error: string | null
}

export default function AssetsScreen({
  master,
  assets,
  canEdit,
  onChange,
}: AssetsScreenProps) {
  const [month, setMonth] = useState(() => currentMonth())
  const [chartYear, setChartYear] = useState(() => currentMonth().year)
  const [chartMode, setChartMode] = useState<AssetChartMode>('monthly')
  const [draft, setDraft] = useState<AssetDraft | null>(null)
  const categories = monthAssetCategories(assets, month, master)
  const total = visibleAssetTotal(assets, month, master)
  const colorByCategory: Record<string, string> = Object.fromEntries(
    allAssetCategories(master).map((category, index) => [category.id, assetColor(index)]),
  )
  const colorOf = (categoryId: string) => colorByCategory[categoryId] ?? assetColor(0)
  const bars =
    chartMode === 'monthly'
      ? monthlyAssetBars(assets, master, chartYear)
      : yearlyAssetBars(assets, master)

  function changeMonth(offset: number) {
    setMonth((value) => shiftMonth(value, offset))
    setDraft(null)
  }

  function changeChartYear(offset: number) {
    setChartYear((value) => value + offset)
  }

  function openCategory(categoryId: string, name: string) {
    const amount = assetAmount(assets, month, categoryId)
    setDraft({
      categoryId,
      name,
      amount: amount === null ? '' : String(amount),
      error: null,
    })
  }

  function saveDraft() {
    if (draft === null) {
      return
    }
    const parsed = parseAssetAmountInput(draft.amount)
    if (parsed === null) {
      setDraft({ ...draft, error: '金額は0以上の整数で入力してください' })
      return
    }
    onChange(
      setAssetAmount(
        assets,
        month,
        draft.categoryId,
        parsed.kind === 'unset' ? null : parsed.amount,
      ),
    )
    setDraft(null)
  }

  function deleteDraft() {
    if (draft === null || !window.confirm('この月の金額を削除しますか？')) {
      return
    }
    onChange(setAssetAmount(assets, month, draft.categoryId, null))
    setDraft(null)
  }

  return (
    <section className="assets-screen" aria-label="資産">
      <div className="assets-month">
        <button
          type="button"
          className="assets-month-shift"
          onClick={() => changeMonth(-1)}
        >
          ＜
        </button>
        <p className="assets-month-label">{formatMonthLabel(month)}</p>
        <button
          type="button"
          className="assets-month-shift"
          onClick={() => changeMonth(1)}
        >
          ＞
        </button>
      </div>

      <div className="assets-scroll">
      <section className="assets-card assets-breakdown-card">
        <AssetDonut
          total={total}
          slices={categories.map((category) => ({
            categoryId: category.id,
            amount: assetAmount(assets, month, category.id) ?? 0,
            color: colorOf(category.id),
          }))}
        />
        {categories.length === 0 ? (
          <p className="assets-empty">使える項目がありません。マスタで資産形成を選択してください。</p>
        ) : (
          <ul className="assets-legend">
            {categories.map((category) => {
              const amount = assetAmount(assets, month, category.id)
              const name = withInactiveLabel(category, assetFormationDisplayName(category))
              return (
                <li key={category.id}>
                  <button
                    type="button"
                    className="assets-legend-item"
                    disabled={!canEdit}
                    onClick={() => openCategory(category.id, name)}
                  >
                    <span
                      className="assets-legend-swatch"
                      style={{ background: colorOf(category.id) }}
                    />
                    <span className="assets-legend-name">{name}</span>
                    <span className="assets-legend-amount">
                      {amount === null ? '' : formatYen(amount)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <div className="assets-chart-tabs" role="tablist" aria-label="推移の区分">
        <ChartTab id="monthly" selected={chartMode} label="月別" onSelect={setChartMode} />
        <ChartTab id="yearly" selected={chartMode} label="年別" onSelect={setChartMode} />
      </div>

      <section className="assets-card assets-chart-card">
        {chartMode === 'monthly' && (
          <div className="assets-month assets-chart-year">
            <button
              type="button"
              className="assets-month-shift"
              onClick={() => changeChartYear(-1)}
            >
              ＜
            </button>
            <p className="assets-month-label">{chartYear}年</p>
            <button
              type="button"
              className="assets-month-shift"
              onClick={() => changeChartYear(1)}
            >
              ＞
            </button>
          </div>
        )}
        <AssetStackedBars bars={bars} colorByCategory={colorByCategory} />
      </section>
      </div>

      {draft !== null && (
        <AssetDialog
          draft={draft}
          onChange={setDraft}
          onClose={() => setDraft(null)}
          onSave={saveDraft}
          onDelete={assetAmount(assets, month, draft.categoryId) === null ? null : deleteDraft}
        />
      )}
    </section>
  )
}

function ChartTab({
  id,
  selected,
  label,
  onSelect,
}: {
  id: AssetChartMode
  selected: AssetChartMode
  label: string
  onSelect: (id: AssetChartMode) => void
}) {
  const isSelected = id === selected
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isSelected}
      className={isSelected ? 'assets-chart-tab is-selected' : 'assets-chart-tab'}
      onClick={() => onSelect(id)}
    >
      {label}
    </button>
  )
}

function AssetDialog({
  draft,
  onChange,
  onClose,
  onSave,
  onDelete,
}: {
  draft: AssetDraft
  onChange: (draft: AssetDraft) => void
  onClose: () => void
  onSave: () => void
  onDelete: (() => void) | null
}) {
  return (
    <MasterModal title={draft.name} onClose={onClose}>
      <form
        className="assets-form"
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <label className="assets-field">
          金額
          <span className="assets-amount-input">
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
        {draft.error !== null && <p className="assets-form-error">{draft.error}</p>}
        <div className="assets-actions">
          <button type="submit" className="assets-save">
            登録
          </button>
          {onDelete !== null && <ModalDeleteButton onClick={onDelete} />}
        </div>
      </form>
    </MasterModal>
  )
}
