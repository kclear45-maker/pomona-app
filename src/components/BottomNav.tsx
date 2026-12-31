import { navScreens, screens, type NavScreenId } from '../config/screens.ts'
import '../styles/BottomNav.css'

type BottomNavProps = {
  selectedId: NavScreenId | null
  onNavigate: (screenId: NavScreenId) => void
}

export default function BottomNav({ selectedId, onNavigate }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="メイン">
      {navScreens.map((screenId) => {
        const screen = screens[screenId]
        const selected = selectedId === screenId
        if (screen.navFruitUrl === null || screen.navLabelUrl === null || screen.navLabelHeight === null) {
          return null
        }
        return (
          <button
            key={screenId}
            type="button"
            className={selected ? 'nav-button is-selected' : 'nav-button'}
            aria-label={screen.label}
            aria-current={selected ? 'page' : undefined}
            onClick={() => onNavigate(screenId)}
          >
            <img className="nav-fruit" src={screen.navFruitUrl} alt="" />
            <img
              className="nav-label"
              src={screen.navLabelUrl}
              alt=""
              style={{ height: `${screen.navLabelHeight}px` }}
            />
          </button>
        )
      })}
    </nav>
  )
}
