import { frameAssets } from '../config/screens.ts'

export default function CornerFrames() {
  return (
    <div className="corner-frames" aria-hidden="true">
      <img className="corner-frame corner-frame-top" src={frameAssets.top} alt="" />
      <img className="corner-frame corner-frame-bottom" src={frameAssets.bottom} alt="" />
    </div>
  )
}
