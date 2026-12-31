export type MasterTabId = 'living' | 'assetBuilding'

export type MasterGroupId = 'fixed' | 'variable' | 'invest' | 'saving'

export type MasterOrigin = 'initial' | 'custom'

export type MasterSubItem = {
  id: string
  name: string
  paidByCard?: true
}

export type MasterCategory = {
  id: string
  groupId: MasterGroupId
  name: string
  origin: MasterOrigin
  selected: boolean
  deleted: boolean
  subItems: MasterSubItem[]
  /** 記録が残る月に名前を出すため、削除した小項目も保持する */
  deletedSubItems?: MasterSubItem[]
  paidByCard?: true
}

export const CARD_CATEGORY_ID = 'card'
export const CARD_CATEGORY_NAME = 'カード引き落とし（先月分の明細合計）'
export const CHARGE_CATEGORY_ID = 'charge'
export const CHARGE_CATEGORY_NAME = 'チャージ（電子マネーの合計）'

/** 変動費の末尾にこの順で並べる項目 */
const trailingVariableIds = [CHARGE_CATEGORY_ID, CARD_CATEGORY_ID]

/** 保存済みデータでも最新の説明文に揃える項目名 */
export function fixedCategoryName(categoryId: string): string | null {
  if (categoryId === CARD_CATEGORY_ID) {
    return CARD_CATEGORY_NAME
  }
  if (categoryId === CHARGE_CATEGORY_ID) {
    return CHARGE_CATEGORY_NAME
  }
  return null
}

export type MasterData = {
  categories: MasterCategory[]
}

export type MasterGroupDef = {
  id: MasterGroupId
  tabId: MasterTabId
  label: string
  addPlaceholder: string
}

export type MasterTabDef = {
  id: MasterTabId
  label: string
  groupIds: MasterGroupId[]
}

export const masterTabs: MasterTabDef[] = [
  { id: 'living', label: '生活費', groupIds: ['fixed', 'variable'] },
  { id: 'assetBuilding', label: '資産形成', groupIds: ['invest', 'saving'] },
]

export const masterGroups: Record<MasterGroupId, MasterGroupDef> = {
  fixed: {
    id: 'fixed',
    tabId: 'living',
    label: '固定費',
    addPlaceholder: '例：保険',
  },
  variable: {
    id: 'variable',
    tabId: 'living',
    label: '変動費',
    addPlaceholder: '例：食費',
  },
  invest: {
    id: 'invest',
    tabId: 'assetBuilding',
    label: '投資',
    addPlaceholder: '例：NISA',
  },
  saving: {
    id: 'saving',
    tabId: 'assetBuilding',
    label: '貯金',
    addPlaceholder: '例：銀行',
  },
}

const initialCategories: Array<{
  id: string
  groupId: MasterGroupId
  name: string
  subPlaceholder: string
}> = [
  { id: 'housing', groupId: 'fixed', name: '住居費', subPlaceholder: '例：家賃' },
  { id: 'communication', groupId: 'fixed', name: '通信費', subPlaceholder: '例：スマホ' },
  { id: 'utilities', groupId: 'fixed', name: '光熱費', subPlaceholder: '例：電気' },
  { id: 'subscription', groupId: 'fixed', name: 'サブスクリプション', subPlaceholder: '例：動画配信' },
  { id: 'insurance', groupId: 'fixed', name: '保険', subPlaceholder: '例：生命保険' },
  { id: 'food', groupId: 'variable', name: '食費', subPlaceholder: '例：外食' },
  { id: 'daily', groupId: 'variable', name: '日用品', subPlaceholder: '例：洗剤' },
  { id: 'transport', groupId: 'variable', name: '交通費', subPlaceholder: '例：電車' },
  { id: 'medical', groupId: 'variable', name: '医療・健康', subPlaceholder: '例：病院' },
  { id: 'beauty', groupId: 'variable', name: '美容・衣服', subPlaceholder: '例：衣服' },
  { id: 'hobby', groupId: 'variable', name: '娯楽・趣味', subPlaceholder: '例：映画' },
  { id: 'social', groupId: 'variable', name: '交際費', subPlaceholder: '例：飲み会' },
  { id: 'temporary', groupId: 'variable', name: '臨時出費', subPlaceholder: '例：家電' },
  { id: 'charge', groupId: 'variable', name: CHARGE_CATEGORY_NAME, subPlaceholder: '例：交通系IC' },
  { id: 'card', groupId: 'variable', name: CARD_CATEGORY_NAME, subPlaceholder: '例：メインカード' },
  { id: 'nisa', groupId: 'invest', name: 'NISA', subPlaceholder: '例：積立' },
  { id: 'ideco', groupId: 'invest', name: 'iDeCo', subPlaceholder: '例：掛金' },
  { id: 'invest-other', groupId: 'invest', name: 'その他', subPlaceholder: '例：投資信託' },
  { id: 'bank', groupId: 'saving', name: '銀行', subPlaceholder: '例：普通預金' },
  { id: 'yucho', groupId: 'saving', name: 'ゆうちょ', subPlaceholder: '例：通常貯金' },
  { id: 'surplus', groupId: 'saving', name: '余剰資金', subPlaceholder: '例：生活防衛資金' },
  { id: 'saving-other', groupId: 'saving', name: 'その他', subPlaceholder: '例：へそくり' },
]

const customSubPlaceholders: Record<MasterGroupId, string> = {
  fixed: '例：内訳',
  variable: '例：内訳',
  invest: '例：積立',
  saving: '例：積立',
}

export function createInitialMasterData(): MasterData {
  return {
    categories: initialCategories.map((item) => ({
      id: item.id,
      groupId: item.groupId,
      name: item.name,
      origin: 'initial',
      selected: true,
      deleted: false,
      subItems: [],
    })),
  }
}

export function subItemPlaceholder(category: MasterCategory): string {
  const initial = initialCategories.find((item) => item.id === category.id)
  if (initial !== undefined) {
    return initial.subPlaceholder
  }
  return customSubPlaceholders[category.groupId]
}

export function visibleCategories(
  master: MasterData,
  groupId: MasterGroupId,
): MasterCategory[] {
  return orderCategories(
    master.categories.filter(
      (category) => category.groupId === groupId && !category.deleted,
    ),
    groupId,
  )
}

/** 選択中で、新しく入力できる項目か */
export function isActiveCategory(category: MasterCategory): boolean {
  return category.selected && !category.deleted
}

/** 選択を外した項目と削除済みの項目 */
export function inactiveCategories(
  master: MasterData,
  groupIds: MasterGroupId[],
): MasterCategory[] {
  return groupIds.flatMap((groupId) =>
    orderCategories(
      master.categories.filter(
        (category) => category.groupId === groupId && !isActiveCategory(category),
      ),
      groupId,
    ),
  )
}

export function withInactiveLabel(category: MasterCategory, name: string): string {
  if (isActiveCategory(category)) {
    return name
  }
  return `${name}（${category.deleted ? '削除済み' : '選択解除'}）`
}

export function orderCategories(
  categories: MasterCategory[],
  groupId: MasterGroupId,
): MasterCategory[] {
  if (groupId !== 'variable') {
    return categories
  }
  const rest = categories.filter((category) => !trailingVariableIds.includes(category.id))
  const trailing = trailingVariableIds.flatMap((id) =>
    categories.filter((category) => category.id === id),
  )
  return [...rest, ...trailing]
}

export function normalizeName(value: string): string {
  return value.trim()
}

/** 画面に出ている項目が未選択のまま残っているとき、その項目を選択済みにする */
export function selectUnselectedVisibleCategories(master: MasterData): MasterData {
  const visible = master.categories.filter((category) => !category.deleted)
  if (visible.length === 0 || visible.every((category) => category.selected)) {
    return master
  }

  return {
    categories: master.categories.map((category) =>
      category.deleted || category.selected
        ? category
        : { ...category, selected: true },
    ),
  }
}

export function createId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function parseMasterData(value: unknown): MasterData | null {
  if (!isRecord(value) || !Array.isArray(value.categories)) {
    return null
  }

  const categories: MasterCategory[] = []
  for (const entry of value.categories) {
    const category = parseCategory(entry)
    if (category === null) {
      return null
    }
    categories.push(category)
  }

  return {
    categories: categories.map((category) => {
      const name = fixedCategoryName(category.id)
      return name === null ? category : { ...category, name }
    }),
  }
}

export function toggleCategory(
  master: MasterData,
  categoryId: string,
): MasterData {
  return mapCategory(master, categoryId, (category) => ({
    ...category,
    selected: !category.selected,
  }))
}

export function addCategory(
  master: MasterData,
  groupId: MasterGroupId,
  rawName: string,
): { master: MasterData; error: string | null } {
  const name = normalizeName(rawName)
  const error = validateCategoryName(master, groupId, name, null)
  if (error !== null) {
    return { master, error }
  }

  return {
    master: {
      categories: [
        ...master.categories,
        {
          id: createId(),
          groupId,
          name,
          origin: 'custom',
          selected: true,
          deleted: false,
          subItems: [],
        },
      ],
    },
    error: null,
  }
}

export function renameCategory(
  master: MasterData,
  categoryId: string,
  rawName: string,
): { master: MasterData; error: string | null } {
  const category = findCategory(master, categoryId)
  if (category === null || category.deleted) {
    return { master, error: '項目が見つかりません' }
  }
  if (category.origin === 'initial') {
    return { master, error: '初期項目の名前は変えられません' }
  }

  const name = normalizeName(rawName)
  const error = validateCategoryName(master, category.groupId, name, categoryId)
  if (error !== null) {
    return { master, error }
  }

  return {
    master: mapCategory(master, categoryId, (current) => ({ ...current, name })),
    error: null,
  }
}

export function deleteCategory(
  master: MasterData,
  categoryId: string,
): { master: MasterData; error: string | null } {
  const category = findCategory(master, categoryId)
  if (category === null || category.deleted) {
    return { master, error: '項目が見つかりません' }
  }
  if (category.origin === 'initial') {
    return { master, error: '初期項目は削除できません' }
  }

  return {
    master: mapCategory(master, categoryId, (current) => ({
      ...current,
      deleted: true,
      selected: false,
    })),
    error: null,
  }
}

export function addSubItem(
  master: MasterData,
  categoryId: string,
  rawName: string,
): { master: MasterData; error: string | null } {
  const category = findCategory(master, categoryId)
  if (category === null || category.deleted) {
    return { master, error: '項目が見つかりません' }
  }

  const name = normalizeName(rawName)
  const error = validateSubItemName(category, name, null)
  if (error !== null) {
    return { master, error }
  }

  return {
    master: mapCategory(master, categoryId, (current) => ({
      ...current,
      subItems: [...current.subItems, { id: createId(), name }],
    })),
    error: null,
  }
}

export function renameSubItem(
  master: MasterData,
  categoryId: string,
  subItemId: string,
  rawName: string,
): { master: MasterData; error: string | null } {
  const category = findCategory(master, categoryId)
  if (category === null || category.deleted) {
    return { master, error: '項目が見つかりません' }
  }
  if (!category.subItems.some((item) => item.id === subItemId)) {
    return { master, error: '小項目が見つかりません' }
  }

  const name = normalizeName(rawName)
  const error = validateSubItemName(category, name, subItemId)
  if (error !== null) {
    return { master, error }
  }

  return {
    master: mapCategory(master, categoryId, (current) => ({
      ...current,
      subItems: current.subItems.map((item) =>
        item.id === subItemId ? { ...item, name } : item,
      ),
    })),
    error: null,
  }
}

export function deleteSubItem(
  master: MasterData,
  categoryId: string,
  subItemId: string,
): { master: MasterData; error: string | null } {
  const category = findCategory(master, categoryId)
  if (category === null || category.deleted) {
    return { master, error: '項目が見つかりません' }
  }
  const target = category.subItems.find((item) => item.id === subItemId)
  if (target === undefined) {
    return { master, error: '小項目が見つかりません' }
  }

  return {
    master: mapCategory(master, categoryId, (current) => ({
      ...current,
      subItems: current.subItems.filter((item) => item.id !== subItemId),
      deletedSubItems: [...(current.deletedSubItems ?? []), target],
    })),
    error: null,
  }
}

function validateCategoryName(
  master: MasterData,
  groupId: MasterGroupId,
  name: string,
  excludeId: string | null,
): string | null {
  if (name === '') {
    return '名前を入力してください'
  }
  const duplicated = master.categories.some(
    (category) =>
      category.groupId === groupId &&
      !category.deleted &&
      category.id !== excludeId &&
      category.name === name,
  )
  return duplicated ? '同じ名前の項目があります' : null
}

function validateSubItemName(
  category: MasterCategory,
  name: string,
  excludeId: string | null,
): string | null {
  if (name === '') {
    return '名前を入力してください'
  }
  const duplicated = category.subItems.some(
    (item) => item.id !== excludeId && item.name === name,
  )
  return duplicated ? '同じ名前の小項目があります' : null
}

function findCategory(
  master: MasterData,
  categoryId: string,
): MasterCategory | null {
  return master.categories.find((category) => category.id === categoryId) ?? null
}

function mapCategory(
  master: MasterData,
  categoryId: string,
  update: (category: MasterCategory) => MasterCategory,
): MasterData {
  return {
    categories: master.categories.map((category) =>
      category.id === categoryId ? update(category) : category,
    ),
  }
}

function parseCategory(value: unknown): MasterCategory | null {
  if (!isRecord(value)) {
    return null
  }
  if (
    typeof value.id !== 'string' ||
    !isGroupId(value.groupId) ||
    typeof value.name !== 'string' ||
    (value.origin !== 'initial' && value.origin !== 'custom') ||
    typeof value.selected !== 'boolean' ||
    typeof value.deleted !== 'boolean' ||
    !Array.isArray(value.subItems)
  ) {
    return null
  }

  const subItems = parseSubItems(value.subItems)
  const deletedSubItems =
    value.deletedSubItems === undefined ? [] : parseSubItems(value.deletedSubItems)
  if (subItems === null || deletedSubItems === null) {
    return null
  }

  if (value.paidByCard !== undefined && value.paidByCard !== true) {
    return null
  }

  const category: MasterCategory = {
    id: value.id,
    groupId: value.groupId,
    name: value.name,
    origin: value.origin,
    selected: value.selected,
    deleted: value.deleted,
    subItems,
  }
  if (deletedSubItems.length > 0) {
    category.deletedSubItems = deletedSubItems
  }
  if (value.paidByCard === true) {
    category.paidByCard = true
  }
  return category
}

function parseSubItems(value: unknown): MasterSubItem[] | null {
  if (!Array.isArray(value)) {
    return null
  }
  const subItems: MasterSubItem[] = []
  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || typeof entry.name !== 'string') {
      return null
    }
    if (entry.paidByCard !== undefined && entry.paidByCard !== true) {
      return null
    }
    const subItem: MasterSubItem = { id: entry.id, name: entry.name }
    if (entry.paidByCard === true) {
      subItem.paidByCard = true
    }
    subItems.push(subItem)
  }
  return subItems
}

function isGroupId(value: unknown): value is MasterGroupId {
  return (
    value === 'fixed' ||
    value === 'variable' ||
    value === 'invest' ||
    value === 'saving'
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
