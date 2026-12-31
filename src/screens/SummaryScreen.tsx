import { useState } from 'react'
import { SummaryDonut, SummaryStackedBars, summaryColor } from '../components/SummaryCharts.tsx'
import {
  currentMonth,
  formatMonthLabel,
  formatYen,
  shiftMonth,
  type ExpenseData,
  type Month,
} from '../domain/expenses.ts'
import type { AssetFormationData } from '../domain/assetFormation.ts'
import type { IncomeData } from '../domain/income.ts'
import type { MasterData } from '../domain/master.ts'
import {
  formatYearLabel,
  monthFromYear,
  monthlySummaryBars,
  summaryCaption,
  summaryColorIndex,
  summaryItems,
  summaryTabLabel,
  summaryTotal,
  yearlySummaryBars,
  yearFromMonth,
  type SummaryPeriodMode,
  type SummarySource,
  type SummaryTabId,
} from '../domain/summary.ts'
import '../styles/SummaryScreen.css'

type SummaryScreenProps = {
  master: MasterData
  expenses: ExpenseData
  income: IncomeData
  assetFormation: AssetFormationData
}

const tabs: SummaryTabId[] = ['income', 'expense', 'assetFormation']

export default function SummaryScreen({
  master,
  expenses,
  income,
  assetFormation,
}: SummaryScreenProps) {
  const [tab, setTab] = useState<SummaryTabId>('expense')
  const [month, setMonth] = useState<Month>(() => currentMonth())
  const [year, setYear] = useState(() => currentMonth().year)
  const [mode, setMode] = useState<SummaryPeriodMode>('monthly')
  const source: SummarySource = { master, expenses, income, assetFormation }
  const period =
    mode === 'monthly'
      ? ({ mode: 'monthly', month } as const)
      : ({ mode: 'yearly', year } as const)
  const items = summaryItems(source, tab, period)
  const total = summaryTotal(source, tab, period)
  const caption = summaryCaption(tab)
  const colorByItem = Object.fromEntries(
    items.map((item) => [item.id, summaryColor(summaryColorIndex(source, tab, item.id))]),
  )
  const bars =
    mode === 'monthly'
      ? monthlySummaryBars(source, tab, month.year)
      : yearlySummaryBars(source, tab)

  function changePeriod(offset: number) {
    if (mode === 'monthly') {
      const next = shiftMonth(month, offset)
      setMonth(next)
      setYear(yearFromMonth(next))
      return
    }
    setYear((current) => current + offset)
  }

  function changeMode(next: SummaryPeriodMode) {
    if (next === mode) {
      return
    }
    if (next === 'yearly') {
      setYear(yearFromMonth(month))
    } else {
      setMonth((current) => monthFromYear(current, year))
    }
    setMode(next)
  }

  return (
    <section className="summary-screen" aria-label="集計">
      <div className="summary-tabs" role="tablist" aria-label="集計の区分">
        {tabs.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'summary-tab is-selected' : 'summary-tab'}
            onClick={() => setTab(id)}
          >
            {summaryTabLabel(id)}
          </button>
        ))}
      </div>

      <div className="summary-scroll">
        <div className="summary-period">
          <button
            type="button"
            className="summary-period-shift"
            onClick={() => changePeriod(-1)}
          >
            ＜
          </button>
          <p className="summary-period-label">
            {mode === 'monthly' ? formatMonthLabel(month) : formatYearLabel(year)}
          </p>
          <button
            type="button"
            className="summary-period-shift"
            onClick={() => changePeriod(1)}
          >
            ＞
          </button>
        </div>

        <section className="summary-card summary-breakdown-card">
          <SummaryDonut
            caption={caption}
            total={total}
            slices={items.map((item) => ({
              id: item.id,
              amount: item.amount,
              color: colorByItem[item.id] ?? summaryColor(0),
            }))}
          />
          {items.length === 0 ? (
            <p className="summary-empty">この期間の記録はありません。</p>
          ) : (
            <ul className="summary-legend">
              {items.map((item) => (
                <li key={item.id} className="summary-legend-item">
                  <span
                    className="summary-legend-swatch"
                    style={{ background: colorByItem[item.id] ?? summaryColor(0) }}
                  />
                  <span className="summary-legend-name">{item.name}</span>
                  <span className="summary-legend-amount">{formatYen(item.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="summary-mode-tabs" role="tablist" aria-label="集計期間">
          <ModeTab id="monthly" selected={mode} label="月別" onSelect={changeMode} />
          <ModeTab id="yearly" selected={mode} label="年別" onSelect={changeMode} />
        </div>

        <section className="summary-card summary-chart-card">
          <SummaryStackedBars
            bars={bars}
            colorByItem={barColors(source, tab, bars)}
            label={mode === 'monthly' ? `${month.year}年の${caption}` : `年ごとの${caption}`}
          />
        </section>
      </div>
    </section>
  )
}

function ModeTab({
  id,
  selected,
  label,
  onSelect,
}: {
  id: SummaryPeriodMode
  selected: SummaryPeriodMode
  label: string
  onSelect: (id: SummaryPeriodMode) => void
}) {
  const isSelected = id === selected
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isSelected}
      className={isSelected ? 'summary-mode-tab is-selected' : 'summary-mode-tab'}
      onClick={() => onSelect(id)}
    >
      {label}
    </button>
  )
}

function barColors(
  source: SummarySource,
  tab: SummaryTabId,
  bars: ReturnType<typeof monthlySummaryBars>,
): Record<string, string> {
  const colors: Record<string, string> = {}
  for (const bar of bars) {
    for (const segment of bar.segments) {
      colors[segment.id] = summaryColor(summaryColorIndex(source, tab, segment.id))
    }
  }
  return colors
}
