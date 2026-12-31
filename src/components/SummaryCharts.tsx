import { assetColor } from './AssetCharts.tsx'
import { formatYen } from '../domain/expenses.ts'
import type { SummaryChartBar } from '../domain/summary.ts'

type DonutSlice = {
  id: string
  amount: number
  color: string
}

export function summaryColor(index: number): string {
  return assetColor(index)
}

export function SummaryDonut({
  slices,
  total,
  caption,
}: {
  slices: DonutSlice[]
  total: number
  caption: string
}) {
  const size = 148
  const cx = size / 2
  const cy = size / 2
  const outer = 68
  const inner = 44
  const visible = slices.filter((slice) => slice.amount > 0)
  const sliceTotal = visible.reduce((sum, slice) => sum + slice.amount, 0)

  return (
    <svg
      className="summary-donut"
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${caption} ${formatYen(total)}`}
    >
      {sliceTotal === 0 ? (
        <circle
          cx={cx}
          cy={cy}
          r={(outer + inner) / 2}
          fill="none"
          stroke="#efe3b0"
          strokeWidth={outer - inner}
        />
      ) : (
        visible.map((slice, index) => {
          const start = visible
            .slice(0, index)
            .reduce((sum, item) => sum + item.amount, 0)
          const startAngle = (start / sliceTotal) * 360
          const endAngle = ((start + slice.amount) / sliceTotal) * 360
          return (
            <path
              key={slice.id}
              d={donutPath(cx, cy, outer, inner, startAngle, endAngle)}
              fill={slice.color}
            />
          )
        })
      )}
      <text className="summary-donut-caption" x={cx} y={cy - 8} textAnchor="middle">
        {caption}
      </text>
      <text className="summary-donut-total" x={cx} y={cy + 12} textAnchor="middle">
        {formatYen(total)}
      </text>
    </svg>
  )
}

export function SummaryStackedBars({
  bars,
  colorByItem,
  label,
}: {
  bars: SummaryChartBar[]
  colorByItem: Record<string, string>
  label: string
}) {
  const width = 320
  const height = 188
  const left = 42
  const right = 10
  const top = 12
  const bottom = 28
  const plotWidth = width - left - right
  const plotHeight = height - top - bottom
  const maxValue = niceMax(bars.reduce((max, bar) => Math.max(max, bar.total), 0))
  const ticks = uniqueTicks(maxValue)
  const slot = bars.length === 0 ? plotWidth : plotWidth / bars.length
  const barWidth = Math.min(16, slot * 0.62)

  return (
    <svg
      className="summary-bars"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
    >
      {ticks.map((tick) => {
        const y = top + plotHeight - (tick / maxValue) * plotHeight
        return (
          <g key={tick}>
            <line
              x1={left}
              y1={y}
              x2={width - right}
              y2={y}
              stroke="#efe6c4"
              strokeWidth="1"
            />
            <text className="summary-bars-tick" x={left - 6} y={y + 3} textAnchor="end">
              {formatAxisTick(tick)}
            </text>
          </g>
        )
      })}
      {bars.map((bar, index) => {
        const x = left + slot * index + (slot - barWidth) / 2
        let stacked = 0
        return (
          <g key={bar.key}>
            {bar.total > 0 &&
              bar.segments
                .filter((segment) => segment.amount > 0)
                .map((segment) => {
                  const segmentHeight = (segment.amount / maxValue) * plotHeight
                  stacked += segment.amount
                  const y = top + plotHeight - (stacked / maxValue) * plotHeight
                  return (
                    <rect
                      key={segment.id}
                      x={x}
                      y={y}
                      width={barWidth}
                      height={segmentHeight}
                      fill={colorByItem[segment.id] ?? summaryColor(0)}
                    />
                  )
                })}
            <text
              className="summary-bars-label"
              x={x + barWidth / 2}
              y={height - 8}
              textAnchor="middle"
            >
              {bar.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function donutPath(
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  startAngle: number,
  endAngle: number,
): string {
  const sweep = endAngle - startAngle
  if (sweep >= 359.99) {
    return [
      `M ${cx} ${cy - outer}`,
      `A ${outer} ${outer} 0 1 1 ${cx - 0.01} ${cy - outer}`,
      `L ${cx - 0.01} ${cy - inner}`,
      `A ${inner} ${inner} 0 1 0 ${cx} ${cy - inner}`,
      'Z',
    ].join(' ')
  }

  const startOuter = polar(cx, cy, outer, startAngle)
  const endOuter = polar(cx, cy, outer, endAngle)
  const startInner = polar(cx, cy, inner, endAngle)
  const endInner = polar(cx, cy, inner, startAngle)
  const largeArc = sweep > 180 ? 1 : 0

  return [
    `M ${startOuter.x} ${startOuter.y}`,
    `A ${outer} ${outer} 0 ${largeArc} 1 ${endOuter.x} ${endOuter.y}`,
    `L ${startInner.x} ${startInner.y}`,
    `A ${inner} ${inner} 0 ${largeArc} 0 ${endInner.x} ${endInner.y}`,
    'Z',
  ].join(' ')
}

function polar(cx: number, cy: number, radius: number, angle: number): { x: number; y: number } {
  const radians = ((angle - 90) * Math.PI) / 180
  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  }
}

function niceMax(value: number): number {
  if (value <= 0) {
    return 1
  }
  const exponent = 10 ** Math.floor(Math.log10(value))
  const normalized = value / exponent
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10
  return nice * exponent
}

function uniqueTicks(maxValue: number): number[] {
  const ticks = [0, 0.25, 0.5, 0.75, 1]
    .map((ratio) => Math.round(maxValue * ratio))
    .filter((tick, index, list) => list.indexOf(tick) === index)
  return ticks
}

function formatAxisTick(value: number): string {
  if (value >= 10000) {
    const man = value / 10000
    return `${Number.isInteger(man) ? man : man.toFixed(1)}万`
  }
  return String(value)
}
