import { formatYen } from '../domain/expenses.ts'
import type { AssetChartBar } from '../domain/assets.ts'

const chartColors = [
  '#c9a6ef',
  '#f3d56b',
  '#8ed9a8',
  '#f5b4c8',
  '#8ec4f0',
  '#f6c08a',
  '#b8e08a',
  '#e0b0f0',
  '#8eddd4',
  '#f5c4a0',
  '#8f8fd8',
  '#ef9a8f',
  '#7fae6a',
  '#d8b98f',
  '#e58fc4',
  '#5fa8d3',
  '#c9c25a',
  '#a77fd0',
  '#e8964f',
  '#a9b4c2',
]

export function assetColor(index: number): string {
  return chartColors[index % chartColors.length] ?? '#c9a6ef'
}

type DonutSlice = {
  categoryId: string
  amount: number
  color: string
}

export function AssetDonut({
  slices,
  total,
}: {
  slices: DonutSlice[]
  total: number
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
      className="assets-donut"
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`資産合計 ${formatYen(total)}`}
    >
      {sliceTotal === 0 ? (
        <circle cx={cx} cy={cy} r={(outer + inner) / 2} fill="none" stroke="#e4d7ef" strokeWidth={outer - inner} />
      ) : (
        visible.map((slice, index) => {
          const start = visible
            .slice(0, index)
            .reduce((sum, item) => sum + item.amount, 0)
          const startAngle = (start / sliceTotal) * 360
          const endAngle = ((start + slice.amount) / sliceTotal) * 360
          return (
            <path
              key={slice.categoryId}
              d={donutPath(cx, cy, outer, inner, startAngle, endAngle)}
              fill={slice.color}
            />
          )
        })
      )}
      <text className="assets-donut-caption" x={cx} y={cy - 8} textAnchor="middle">
        資産合計
      </text>
      <text className="assets-donut-total" x={cx} y={cy + 12} textAnchor="middle">
        {formatYen(total)}
      </text>
    </svg>
  )
}

export function AssetStackedBars({
  bars,
  colorByCategory,
}: {
  bars: AssetChartBar[]
  colorByCategory: Record<string, string>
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
      className="assets-bars"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="資産の推移"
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
              stroke="#eadff3"
              strokeWidth="1"
            />
            <text className="assets-bars-tick" x={left - 6} y={y + 3} textAnchor="end">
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
                      key={segment.categoryId}
                      x={x}
                      y={y}
                      width={barWidth}
                      height={segmentHeight}
                      fill={colorByCategory[segment.categoryId] ?? '#c9a6ef'}
                    />
                  )
                })}
            <text
              className="assets-bars-label"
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
