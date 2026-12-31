export type AssetGoal = number | null

export function parseAssetGoal(value: unknown): { goal: AssetGoal } | null {
  if (value === undefined || value === null) {
    return { goal: null }
  }
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    return null
  }
  return { goal: value }
}
