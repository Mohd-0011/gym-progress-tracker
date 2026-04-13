import { useState, useCallback, useRef, useEffect } from 'react'
import { useCamera } from '../../hooks/useCamera'
import { useMediaPipe } from '../../hooks/useMediaPipe'
import { useRepCounter } from '../../hooks/useRepCounter'
import CameraView from '../camera/CameraView'
import type { ExerciseType } from '../../lib/formRules'
import type { PoseResult } from '../../types/mediapipe'

const exercises: ExerciseType[] = ['squat', 'bench', 'deadlift']

export default function AutoDetectPage() {
  const [exercise, setExercise] = useState<ExerciseType>('squat')
  const poseResultRef = useRef<PoseResult | null>(null)
  const { videoRef, active, error, start, stop } = useCamera()
  const { repCount, isGrinder, onPoseResult, reset } = useRepCounter(exercise)

  const handlePose = useCallback((result: PoseResult) => {
    poseResultRef.current = result
    onPoseResult(result)
  }, [onPoseResult])

  const { ready } = useMediaPipe(videoRef, handlePose, active)

  useEffect(() => {
    start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">Auto Detect</h2>
        <p className="text-gray-400 text-sm mt-1">Automatic rep counting + grinder detection</p>
      </div>

      {/* Exercise tabs */}
      <div className="flex gap-2 mb-4">
        {exercises.map(ex => (
          <button
            key={ex}
            onClick={() => { setExercise(ex); reset() }}
            className={`px-5 py-2 rounded-full text-sm font-medium transition-colors capitalize ${
              exercise === ex
                ? 'bg-violet-600 text-white'
                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            {ex}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Camera */}
        <div className="col-span-2 space-y-3">
          <CameraView videoRef={videoRef} poseResultRef={poseResultRef} active={active} />
          <div className="flex gap-2">
            {!active ? (
              <button onClick={start} className="flex-1 bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors">
                Start Camera
              </button>
            ) : (
              <button onClick={stop} className="flex-1 bg-white/10 hover:bg-white/15 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors">
                Stop Camera
              </button>
            )}
            {active && (
              <div className={`flex items-center gap-1.5 text-xs px-3 rounded-xl border ${
                ready ? 'bg-emerald-900/30 border-emerald-500/30 text-emerald-400' : 'bg-yellow-900/30 border-yellow-500/30 text-yellow-400'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${ready ? 'bg-emerald-400 animate-pulse' : 'bg-yellow-400'}`} />
                {ready ? 'Tracking' : 'Loading…'}
              </div>
            )}
          </div>
        </div>

        {/* Rep counter panel */}
        <div className="space-y-3">
          <div className={`rounded-2xl border p-6 text-center ${
            isGrinder ? 'bg-red-900/20 border-red-500/30' : 'bg-white/5 border-white/10'
          }`}>
            <div className="text-[72px] font-black text-white leading-none">{repCount}</div>
            <div className="text-gray-400 text-sm mt-1">reps</div>
            {isGrinder && (
              <div className="mt-3 text-red-400 font-semibold text-xs animate-pulse">
                ⚡ GRINDER REP
              </div>
            )}
          </div>

          <button
            onClick={reset}
            className="w-full bg-white/5 hover:bg-white/10 text-gray-300 font-semibold py-2.5 rounded-xl text-sm transition-colors"
          >
            Reset
          </button>

          {error && (
            <div className="bg-red-900/40 border border-red-500/30 rounded-xl p-3 text-red-300 text-xs">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
