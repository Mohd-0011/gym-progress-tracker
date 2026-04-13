import { useState, useCallback, useRef, useEffect } from 'react'
import { useCamera } from '../../hooks/useCamera'
import { useMediaPipe } from '../../hooks/useMediaPipe'
import { useFormAnalysis } from '../../hooks/useFormAnalysis'
import CameraView from '../camera/CameraView'
import FeedbackBanner from '../camera/FeedbackBanner'
import type { ExerciseType } from '../../lib/formRules'
import type { PoseResult } from '../../types/mediapipe'

const exercises: { key: ExerciseType; label: string; desc: string }[] = [
  { key: 'squat', label: 'Back Squat', desc: 'Knee · Hip · Valgus' },
  { key: 'bench', label: 'Bench Press', desc: 'Bar path · Elbow flare' },
  { key: 'deadlift', label: 'Deadlift', desc: 'Hip hinge · Back angle' },
]

export default function FormCheckerPage() {
  const [selectedExercise, setSelectedExercise] = useState<ExerciseType>('squat')

  // poseResultRef — updated every frame without triggering re-renders
  const poseResultRef = useRef<PoseResult | null>(null)

  const { videoRef, active, error, start, stop } = useCamera()
  const { feedback, onPoseResult } = useFormAnalysis(selectedExercise)

  const handlePose = useCallback((result: PoseResult) => {
    poseResultRef.current = result
    onPoseResult(result)
  }, [onPoseResult])

  const { ready, initError } = useMediaPipe(videoRef, handlePose, active)

  // Auto-start camera when the page mounts
  useEffect(() => {
    start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-5">
        <h2 className="text-2xl font-bold text-white">Form Checker</h2>
        <p className="text-gray-400 text-sm mt-1">Real-time AI pose analysis — stand 2–3m from camera</p>
      </div>

      {/* Exercise selector */}
      <div className="flex gap-2 mb-5">
        {exercises.map(ex => (
          <button
            key={ex.key}
            onClick={() => setSelectedExercise(ex.key)}
            className={`flex-1 py-3 px-4 rounded-xl border text-left transition-all ${
              selectedExercise === ex.key
                ? 'bg-violet-600/25 border-violet-500/60 text-white'
                : 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20 hover:text-gray-300'
            }`}
          >
            <div className="font-semibold text-sm">{ex.label}</div>
            <div className="text-xs opacity-50 mt-0.5">{ex.desc}</div>
          </button>
        ))}
      </div>

      {/* Errors */}
      {error && (
        <div className="bg-red-900/40 border border-red-500/30 rounded-xl p-4 text-red-300 text-sm mb-4">
          {error}
        </div>
      )}
      {initError && (
        <div className="bg-yellow-900/40 border border-yellow-500/30 rounded-xl p-4 text-yellow-300 text-sm mb-4">
          <b>MediaPipe failed to load.</b> Make sure <code>public/mediapipe/</code> contains the WASM files and model, then refresh.
          <details className="mt-1 opacity-60 text-xs"><summary>Details</summary>{initError}</details>
        </div>
      )}

      {/* Main layout: camera left, feedback right */}
      <div className="grid grid-cols-3 gap-4">
        {/* Camera — takes 2/3 width */}
        <div className="col-span-2 space-y-3">
          <CameraView videoRef={videoRef} poseResultRef={poseResultRef} active={active} />

          {/* Camera controls */}
          <div className="flex gap-2 items-center">
            {!active ? (
              <button
                onClick={start}
                className="flex-1 bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
              >
                Start Camera
              </button>
            ) : (
              <button
                onClick={stop}
                className="flex-1 bg-white/10 hover:bg-white/15 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
              >
                Stop Camera
              </button>
            )}
            {active && (
              <div className={`flex items-center gap-1.5 text-xs px-3 py-2.5 rounded-xl border ${
                ready
                  ? 'bg-emerald-900/30 border-emerald-500/30 text-emerald-400'
                  : 'bg-yellow-900/30 border-yellow-500/30 text-yellow-400'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${ready ? 'bg-emerald-400 animate-pulse' : 'bg-yellow-400'}`} />
                {ready ? 'Tracking' : 'Loading model…'}
              </div>
            )}
          </div>
        </div>

        {/* Right panel: feedback + angles */}
        <div className="space-y-3">
          {/* Live feedback */}
          <div className="bg-white/5 rounded-xl p-4 min-h-[100px]">
            <div className="text-xs text-gray-500 font-medium mb-2 uppercase tracking-wider">Form Feedback</div>
            {feedback && active ? (
              <FeedbackBanner feedback={feedback} />
            ) : (
              <p className="text-gray-600 text-sm">Start camera and perform a {selectedExercise} to see feedback</p>
            )}
          </div>

          {/* Joint angles */}
          <div className="bg-white/5 rounded-xl p-4">
            <div className="text-xs text-gray-500 font-medium mb-3 uppercase tracking-wider">Joint Angles</div>
            {feedback && active && Object.keys(feedback.angles).length > 0 ? (
              <div className="space-y-2">
                {Object.entries(feedback.angles).map(([name, val]) => (
                  <div key={name} className="flex items-center justify-between">
                    <span className="text-xs text-gray-400">{name}</span>
                    <span className="text-sm font-bold text-violet-300">{val}°</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 text-xs">No pose detected yet</p>
            )}
          </div>

          {/* Tips */}
          <div className="bg-white/5 rounded-xl p-4">
            <div className="text-xs text-gray-500 font-medium mb-2 uppercase tracking-wider">Tips</div>
            <ul className="text-xs text-gray-500 space-y-1.5">
              {selectedExercise === 'squat' && <>
                <li>• Full body visible in frame</li>
                <li>• Side-on or front-facing</li>
                <li>• Squat to parallel for depth check</li>
              </>}
              {selectedExercise === 'bench' && <>
                <li>• Camera facing from the side</li>
                <li>• Keep wrists and elbows visible</li>
              </>}
              {selectedExercise === 'deadlift' && <>
                <li>• Side-on view works best</li>
                <li>• Full body in frame from head to feet</li>
              </>}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
