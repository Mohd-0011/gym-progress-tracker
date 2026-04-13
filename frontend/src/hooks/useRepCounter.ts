import { useRef, useState, useCallback } from 'react'
import { createRepMachine, stepRepMachine, EXERCISE_CONFIGS } from '../lib/repStateMachine'
import { createVelocityTracker, updateVelocity, onRepComplete } from '../lib/velocityTracker'
import { angle3D, smoothLandmarks } from '../lib/angles'
import { LANDMARKS } from '../lib/constants'
import type { PoseResult } from '../types/mediapipe'
import type { ExerciseType } from '../lib/formRules'

export function useRepCounter(exercise: ExerciseType) {
  const machineRef = useRef(createRepMachine())
  const velocityRef = useRef(createVelocityTracker())
  const [repCount, setRepCount] = useState(0)
  const [isGrinder, setIsGrinder] = useState(false)
  const frameKey = useRef(`rep-${exercise}`)

  const onPoseResult = useCallback((result: PoseResult) => {
    if (!result.worldLandmarks[0]) return
    const lm = smoothLandmarks(result.worldLandmarks[0], frameKey.current)
    const config = EXERCISE_CONFIGS[exercise] ?? EXERCISE_CONFIGS.squat

    // Primary angle: knee for squat/deadlift, elbow for bench
    let primaryAngle: number
    if (exercise === 'bench') {
      const left = angle3D(lm[LANDMARKS.LEFT_WRIST], lm[LANDMARKS.LEFT_ELBOW], lm[LANDMARKS.LEFT_SHOULDER])
      const right = angle3D(lm[LANDMARKS.RIGHT_WRIST], lm[LANDMARKS.RIGHT_ELBOW], lm[LANDMARKS.RIGHT_SHOULDER])
      primaryAngle = (left + right) / 2
    } else {
      const left = angle3D(lm[LANDMARKS.LEFT_HIP], lm[LANDMARKS.LEFT_KNEE], lm[LANDMARKS.LEFT_ANKLE])
      const right = angle3D(lm[LANDMARKS.RIGHT_HIP], lm[LANDMARKS.RIGHT_KNEE], lm[LANDMARKS.RIGHT_ANKLE])
      primaryAngle = (left + right) / 2
    }

    const prev = machineRef.current
    const next = stepRepMachine(prev, primaryAngle, config)

    // Track wrist velocity
    const wristY = (lm[LANDMARKS.LEFT_WRIST].y + lm[LANDMARKS.RIGHT_WRIST].y) / 2
    velocityRef.current = updateVelocity(velocityRef.current, wristY, performance.now())

    if (next.repCount !== prev.repCount) {
      velocityRef.current = onRepComplete(velocityRef.current)
      setIsGrinder(velocityRef.current.isGrinder)
      setRepCount(next.repCount)
    }

    machineRef.current = next
  }, [exercise])

  const reset = useCallback(() => {
    machineRef.current = createRepMachine()
    velocityRef.current = createVelocityTracker()
    setRepCount(0)
    setIsGrinder(false)
  }, [])

  return { repCount, isGrinder, onPoseResult, reset }
}
