import type { BlockedStorageKind } from '../storage/appStorage.ts'
import '../styles/StorageNotice.css'

type LoadError = {
  /** 文節の途中で改行しないよう、区切りごとに持つ */
  title: string[]
  detail: string
}

const brokenData: LoadError = {
  title: ['保存されているデータを', '読み込めませんでした'],
  detail: 'データを守るため、書き込みを止めています。',
}

const loadErrors: Record<BlockedStorageKind, LoadError> = {
  'read-error': {
    title: ['データを', '読み込めませんでした'],
    detail: 'アプリを開き直すか、ブラウザの設定を確認してください。',
  },
  'invalid-json': brokenData,
  unsupported: brokenData,
  'future-version': {
    title: ['新しい版のアプリで', '保存されたデータです'],
    detail: '通信できる状態でアプリを開き直してください。',
  },
}

export function StorageLoadError({ kind }: { kind: BlockedStorageKind }) {
  const { title, detail } = loadErrors[kind]
  return (
    <section className="storage-load-error" role="alert">
      <h2 className="storage-load-error-title">
        {title.map((part) => (
          <span key={part}>{part}</span>
        ))}
      </h2>
      <p className="storage-notice-detail">{detail}</p>
      <button
        type="button"
        className="storage-notice-button"
        onClick={() => window.location.reload()}
      >
        再読み込み
      </button>
    </section>
  )
}

export function StorageSaveError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="storage-save-error" role="alert">
      <p className="storage-save-error-title">保存できませんでした</p>
      <p className="storage-notice-detail">
        このまま閉じると、入力した内容が消えます。端末の空き容量を確認してください。
      </p>
      <button type="button" className="storage-notice-button" onClick={onRetry}>
        もう一度保存
      </button>
    </div>
  )
}
