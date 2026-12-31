import { useEffect, useRef, useState, type ReactNode } from 'react'
import { screens, type NavScreenId, type ScreenId } from '../config/screens.ts'
import type { StorageKind } from '../storage/appStorage.ts'
import AppHeader from './AppHeader.tsx'
import BottomNav from './BottomNav.tsx'
import CornerFrames from './CornerFrames.tsx'
import '../styles/AppShell.css'

type AppShellProps = {
  screenId: ScreenId
  selectedNavId: NavScreenId | null
  storageKind: StorageKind
  onNavigate: (screenId: NavScreenId) => void
  onMasterToggle: () => void
  masterToggleLabel?: string
  hideNavigation?: boolean
  children: ReactNode
}

export default function AppShell({
  screenId,
  selectedNavId,
  storageKind,
  onNavigate,
  onMasterToggle,
  masterToggleLabel,
  hideNavigation = false,
  children,
}: AppShellProps) {
  return (
    <div className="app-viewport" data-storage-kind={storageKind}>
      <div className="app-frame">
        <ScreenBackgrounds screenId={screenId} />
        {screenId !== 'master' && screenId !== 'help' && <CornerFrames />}
        <AppHeader
          screenId={screenId}
          onMasterToggle={hideNavigation ? null : onMasterToggle}
          masterToggleLabel={masterToggleLabel}
        />
        <main className="app-main">{children}</main>
        {!hideNavigation && <BottomNav selectedId={selectedNavId} onNavigate={onNavigate} />}
      </div>
    </div>
  )
}

const backgroundScreens = Object.values(screens)

function ScreenBackgrounds({ screenId }: { screenId: ScreenId }) {
  const loadedRef = useRef(new Set<ScreenId>())
  const [shownId, setShownId] = useState(screenId)

  useEffect(() => {
    if (loadedRef.current.has(screenId)) {
      setShownId(screenId)
    }
  }, [screenId])

  return backgroundScreens.map((item) => (
    <img
      key={item.id}
      className={item.id === shownId ? 'screen-background is-active' : 'screen-background'}
      src={item.backgroundUrl}
      alt=""
      draggable={false}
      onLoad={() => {
        loadedRef.current.add(item.id)
        if (item.id === screenId) {
          setShownId(item.id)
        }
      }}
    />
  ))
}
