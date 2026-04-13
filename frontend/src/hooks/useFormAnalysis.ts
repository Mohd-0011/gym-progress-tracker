import { useRef, useState, useCallback } from 'react'
import { smoothLandmarks } from '../lib/angles'
import { analyzeForm } from '../lib/formRules'
import type { FormFeedback, ExerciseType } from '../lib/formRules'
import type { PoseResult } from '../types/mediapipe'

export function useFormAnalysis(exercise: ExerciseType) {
  const [feedback, setFeedback] = useState<FormFeedback | null>(null)
  const frameKey = useRef(`form-${exercise}`)

  const onPoseResult = useCallback((result: PoseResult) => {
    if (!result.worldLandmarks[0]) return
    const smoothed = smoothLandmarks(result.worldLandmarks[0], frameKey.current)
    const fb = analyzeForm(exercise, smoothed)
    setFeedback(fb)
  }, [exercise])

  return { feedback, onPoseResult }
}
