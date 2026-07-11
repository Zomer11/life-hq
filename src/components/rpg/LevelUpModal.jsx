import { useApp } from '../../context/AppContext'
import { STAT_LABELS } from '../../utils/rpg'
import Modal from '../ui/Modal'

export default function LevelUpModal() {
  const { state, dispatch } = useApp()
  const stat = state.ui.levelUpStat

  if (!stat) return null

  return (
    <Modal
      open={!!stat}
      onClose={() => dispatch({ type: 'DISMISS_LEVEL_UP' })}
      title="Level Up!"
    >
      <div className="text-center py-4">
        <div className="text-4xl mb-3">🎉</div>
        <p className="text-lg font-semibold text-accent">
          {STAT_LABELS[stat]} leveled up!
        </p>
        <p className="text-sm text-text-muted mt-2">Keep building your life stats.</p>
        <button
          onClick={() => dispatch({ type: 'DISMISS_LEVEL_UP' })}
          className="neon-btn neon-btn-primary mt-4 w-full justify-center"
        >
          Nice!
        </button>
      </div>
    </Modal>
  )
}
