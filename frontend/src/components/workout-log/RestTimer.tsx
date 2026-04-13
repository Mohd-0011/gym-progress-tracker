import { useWorkoutStore } from '../../store/workoutStore'

export default function RestTimer() {
  const { restTimerActive, restTimerSeconds, stopRestTimer } = useWorkoutStore()

  if (!restTimerActive) return null

  const pct = (restTimerSeconds / 90) * 100
  const color = restTimerSeconds > 60 ? '#10b981' : restTimerSeconds > 30 ? '#f59e0b' : '#ef4444'

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-4 flex items-center gap-4">
      <div className="relative w-12 h-12 shrink-0">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="15" fill="none" stroke="#ffffff10" strokeWidth="3" />
          <circle
            cx="18" cy="18" r="15"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeDasharray={`${2 * Math.PI * 15 * pct / 100} ${2 * Math.PI * 15}`}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
          {restTimerSeconds}
        </div>
      </div>
      <div className="flex-1">
        <div className="text-sm font-medium text-white">Rest Timer</div>
        <div className="text-xs text-gray-500">{restTimerSeconds}s remaining</div>
      </div>
      <button
        onClick={stopRestTimer}
        className="text-xs text-gray-500 hover:text-gray-300 px-3 py-1.5 bg-white/5 rounded-lg"
      >
        Skip
      </button>
    </div>
  )
}
