import { useState } from 'react'
import MasterModal, { MasterNameForm } from '../components/MasterModal.tsx'
import {
  addCategory,
  addSubItem,
  CARD_CATEGORY_ID,
  deleteCategory,
  deleteSubItem,
  masterGroups,
  masterTabs,
  renameCategory,
  renameSubItem,
  subItemPlaceholder,
  toggleCategory,
  visibleCategories,
  type MasterCategory,
  type MasterData,
  type MasterGroupId,
  type MasterTabId,
} from '../domain/master.ts'
import '../styles/MasterScreen.css'

type MasterScreenProps = {
  master: MasterData
  canEdit: boolean
  onChange: (master: MasterData) => void
  onOpenHelp: () => void
}

type AddDialog = {
  kind: 'add'
  groupId: MasterGroupId
}

type DetailDialog = {
  kind: 'detail'
  categoryId: string
}

type SubItemDialogState = {
  kind: 'subitem'
  categoryId: string
  subItemId: string
}

type DialogState = AddDialog | DetailDialog | SubItemDialogState | null

export default function MasterScreen({
  master,
  canEdit,
  onChange,
  onOpenHelp,
}: MasterScreenProps) {
  const [tabId, setTabId] = useState<MasterTabId>('living')
  const [dialog, setDialog] = useState<DialogState>(null)
  const tab = masterTabs.find((item) => item.id === tabId) ?? masterTabs[0]

  if (tab === undefined) {
    return <section className="screen master-screen" aria-label="マスタ管理" />
  }

  const sections: Array<{
    id: string
    label: string
    addGroupId: MasterGroupId | null
    items: MasterCategory[]
  }> = tab.groupIds.map((groupId) => ({
    id: groupId,
    label: masterGroups[groupId].label,
    addGroupId: groupId,
    items: visibleCategories(master, groupId).filter((item) => item.id !== CARD_CATEGORY_ID),
  }))
  const cardItems = tab.groupIds
    .flatMap((groupId) => visibleCategories(master, groupId))
    .filter((item) => item.id === CARD_CATEGORY_ID)
  if (cardItems.length > 0) {
    sections.push({
      id: CARD_CATEGORY_ID,
      label: 'カード引き落とし',
      addGroupId: null,
      items: cardItems,
    })
  }

  return (
    <section className="screen master-screen" aria-label="マスタ管理">
      <button type="button" className="master-help" onClick={onOpenHelp}>
        使い方
      </button>

      <div className="master-tabs" role="tablist" aria-label="マスタの区分">
        {masterTabs.map((item) => {
          const selected = item.id === tab.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`master-tab-${item.id}`}
              className={selected ? 'master-tab is-selected' : 'master-tab'}
              aria-selected={selected}
              aria-controls="master-panel"
              onClick={() => setTabId(item.id)}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      <div className="master-scroll" key={tab.id}>
      <div
        className="master-panel"
        id="master-panel"
        role="tabpanel"
        aria-labelledby={`master-tab-${tab.id}`}
      >
        {sections.map((group) => {
          const { items, addGroupId } = group
          return (
            <section
              key={group.id}
              className="master-group"
              aria-labelledby={`master-group-${group.id}`}
            >
              <div className="master-group-header">
                <h2 className="master-group-title" id={`master-group-${group.id}`}>
                  {group.label}
                </h2>
                {addGroupId !== null && (
                  <button
                    type="button"
                    className="master-add"
                    aria-label={`${group.label}を追加`}
                    disabled={!canEdit}
                    onClick={() => setDialog({ kind: 'add', groupId: addGroupId })}
                  >
                    ＋
                  </button>
                )}
              </div>
              <ul className="master-item-list">
                {items.map((item) => (
                  <li key={item.id}>
                    <div className="master-item-row">
                      <button
                        type="button"
                        className={
                          item.selected
                            ? 'master-select-mark is-selected'
                            : 'master-select-mark'
                        }
                        aria-pressed={item.selected}
                        aria-label={
                          item.selected
                            ? `${item.name}の選択を外す`
                            : `${item.name}を選択する`
                        }
                        disabled={!canEdit}
                        onClick={() => onChange(toggleCategory(master, item.id))}
                      />
                      <button
                        type="button"
                        className={
                          item.selected
                            ? 'master-item is-selected'
                            : 'master-item'
                        }
                        onClick={() =>
                          setDialog({ kind: 'detail', categoryId: item.id })
                        }
                      >
                        {item.name}
                      </button>
                    </div>
                    {item.subItems.length > 0 && (
                      <ul className="master-subentry-list">
                        {item.subItems.map((subItem) => (
                          <li key={subItem.id}>
                            <button
                              type="button"
                              className={
                                item.selected
                                  ? 'master-subentry is-selected'
                                  : 'master-subentry'
                              }
                              onClick={() =>
                                setDialog({
                                  kind: 'subitem',
                                  categoryId: item.id,
                                  subItemId: subItem.id,
                                })
                              }
                            >
                              {subItem.name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
      </div>

      {dialog?.kind === 'add' && (
        <AddCategoryDialog
          groupId={dialog.groupId}
          master={master}
          onChange={onChange}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'detail' && (
        <CategoryDetailDialog
          categoryId={dialog.categoryId}
          master={master}
          canEdit={canEdit}
          onChange={onChange}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'subitem' && (
        <SubItemDialog
          categoryId={dialog.categoryId}
          subItemId={dialog.subItemId}
          master={master}
          canEdit={canEdit}
          onChange={onChange}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  )
}

function AddCategoryDialog({
  groupId,
  master,
  onChange,
  onClose,
}: {
  groupId: MasterGroupId
  master: MasterData
  onChange: (master: MasterData) => void
  onClose: () => void
}) {
  const group = masterGroups[groupId]
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  function submit() {
    const result = addCategory(master, groupId, name)
    if (result.error !== null) {
      setError(result.error)
      return
    }
    onChange(result.master)
    onClose()
  }

  return (
    <MasterModal title={`${group.label}を追加`} onClose={onClose}>
      <MasterNameForm
        label={`${group.label}の名前`}
        placeholder={group.addPlaceholder}
        value={name}
        error={error}
        submitLabel="登録"
        onChange={(value) => {
          setName(value)
          setError(null)
        }}
        onSubmit={submit}
      />
    </MasterModal>
  )
}

function CategoryDetailDialog({
  categoryId,
  master,
  canEdit,
  onChange,
  onClose,
}: {
  categoryId: string
  master: MasterData
  canEdit: boolean
  onChange: (master: MasterData) => void
  onClose: () => void
}) {
  const category = master.categories.find(
    (item) => item.id === categoryId && !item.deleted,
  )
  const [categoryName, setCategoryName] = useState(category?.name ?? '')
  const [subName, setSubName] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (category === undefined) {
    return null
  }

  const current = category
  const editableName = canEdit && current.origin === 'custom'

  function masterWithSavedName(): MasterData | null {
    if (!editableName) {
      return master
    }
    const result = renameCategory(master, categoryId, categoryName)
    if (result.error !== null) {
      setError(result.error)
      return null
    }
    return result.master
  }

  function registerSub() {
    if (!canEdit) {
      return
    }
    const named = masterWithSavedName()
    if (named === null) {
      return
    }
    const result = addSubItem(named, categoryId, subName)
    if (result.error !== null) {
      setError(result.error)
      return
    }
    onChange(result.master)
    setSubName('')
    setError(null)
  }

  function finishSub() {
    if (!canEdit) {
      onClose()
      return
    }
    const named = masterWithSavedName()
    if (named === null) {
      return
    }
    if (subName.trim() !== '') {
      setError('小項目を追加するには「登録」を押してください')
      return
    }
    onChange(named)
    onClose()
  }

  function removeCategory() {
    if (!canEdit || current.origin !== 'custom') {
      return
    }
    if (
      !window.confirm(
        `「${current.name}」を削除しますか？過去の記録は残ります。`,
      )
    ) {
      return
    }
    const result = deleteCategory(master, categoryId)
    if (result.error !== null) {
      setError(result.error)
      return
    }
    onChange(result.master)
    onClose()
  }

  return (
    <MasterModal title={category.name} onClose={onClose}>
      {editableName && (
        <label className="master-field">
          <span>項目名</span>
          <input
            value={categoryName}
            onChange={(event) => {
              setCategoryName(event.target.value)
              setError(null)
            }}
          />
        </label>
      )}
      <p className="master-sub-heading">小項目を追加</p>
      <p className="master-sub-hint">入力して「登録」。終わったら「完了」</p>
      <label className="master-field">
        <span className="visually-hidden">小項目の名前</span>
        <input
          value={subName}
          placeholder={subItemPlaceholder(current)}
          disabled={!canEdit}
          onChange={(event) => {
            setSubName(event.target.value)
            setError(null)
          }}
        />
      </label>
      {error !== null && <p className="master-form-error">{error}</p>}
      <div className="master-modal-actions is-pair">
        <button
          type="button"
          className="master-btn master-btn-save"
          disabled={!canEdit}
          onClick={registerSub}
        >
          登録
        </button>
        <button
          type="button"
          className="master-btn master-btn-done"
          disabled={!canEdit}
          onClick={finishSub}
        >
          完了
        </button>
      </div>
      {category.origin === 'custom' && canEdit && (
        <button
          type="button"
          className="master-btn master-btn-delete master-category-delete"
          onClick={removeCategory}
        >
          この項目を削除
        </button>
      )}
    </MasterModal>
  )
}

function SubItemDialog({
  categoryId,
  subItemId,
  master,
  canEdit,
  onChange,
  onClose,
}: {
  categoryId: string
  subItemId: string
  master: MasterData
  canEdit: boolean
  onChange: (master: MasterData) => void
  onClose: () => void
}) {
  const category = master.categories.find(
    (item) => item.id === categoryId && !item.deleted,
  )
  const subItem = category?.subItems.find((item) => item.id === subItemId)
  const [name, setName] = useState(subItem?.name ?? '')
  const [error, setError] = useState<string | null>(null)

  if (category === undefined || subItem === undefined) {
    return null
  }

  const currentSubItem = subItem

  function save() {
    if (!canEdit) {
      onClose()
      return
    }
    const result = renameSubItem(master, categoryId, subItemId, name)
    if (result.error !== null) {
      setError(result.error)
      return
    }
    onChange(result.master)
    onClose()
  }

  function remove() {
    if (!canEdit) {
      return
    }
    if (!window.confirm(`小項目「${currentSubItem.name}」を削除しますか？過去の記録は残ります。`)) {
      return
    }
    const result = deleteSubItem(master, categoryId, subItemId)
    if (result.error !== null) {
      setError(result.error)
      return
    }
    onChange(result.master)
    onClose()
  }

  return (
    <MasterModal title={currentSubItem.name} onClose={onClose}>
      <label className="master-field">
        <span>小項目の名前</span>
        <input
          value={name}
          disabled={!canEdit}
          onChange={(event) => {
            setName(event.target.value)
            setError(null)
          }}
        />
      </label>
      {error !== null && <p className="master-form-error">{error}</p>}
      <div className="master-modal-actions is-pair">
        <button
          type="button"
          className="master-btn master-btn-save"
          disabled={!canEdit}
          onClick={save}
        >
          登録
        </button>
        <button
          type="button"
          className="master-btn master-btn-delete"
          disabled={!canEdit}
          onClick={remove}
        >
          削除
        </button>
      </div>
    </MasterModal>
  )
}
