import { frameAssets, screens, type ScreenId } from '../config/screens.ts'
import '../styles/AppHeader.css'

type AppHeaderProps = {
  screenId: ScreenId
  onMasterToggle: (() => void) | null
  masterToggleLabel?: string
}

export default function AppHeader({
  screenId,
  onMasterToggle,
  masterToggleLabel,
}: AppHeaderProps) {
  const screen = screens[screenId]
  const masterOpen = screenId === 'master' || screenId === 'help'

  return (
    <header className={masterOpen ? 'app-header is-master' : 'app-header'}>
      {screen.titleUrl === null ? (
        <div className="app-title-block">
          <h1 className="app-title-text">{screen.label}</h1>
          {screen.titleEn !== null && (
            <p className="app-title-en">{screen.titleEn}</p>
          )}
        </div>
      ) : (
        <img
          className="app-title"
          src={screen.titleUrl}
          alt={screen.label}
          style={{ ['--kanji-ratio' as string]: screen.titleKanjiRatio }}
        />
      )}
      {onMasterToggle !== null && (
        <button
          type="button"
          className="leaf-button"
          aria-label={masterToggleLabel ?? (masterOpen ? '前の画面に戻る' : 'マスタ管理')}
          aria-pressed={masterOpen}
          onClick={onMasterToggle}
        >
          <img src={frameAssets.leaf} alt="" />
        </button>
      )}
    </header>
  )
}
