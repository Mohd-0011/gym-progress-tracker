import type { Landmark } from '../types/mediapipe'
import { angle3D, angleToVertical, midpoint } from './angles'
import { LANDMARKS } from './constants'

export interface FormFeedback {
  severity: 'good' | 'warning' | 'error'
  message: string
  angles: Record<string, number>
}

export type ExerciseType = 'squat' | 'bench' | 'deadlift'

function L(lm: Landmark[], idx: number): Landmark {
  return lm[idx]
}

export function analyzeSquat(lm: Landmark[]): FormFeedback {
  const leftKneeAngle = angle3D(L(lm, LANDMARKS.LEFT_HIP), L(lm, LANDMARKS.LEFT_KNEE), L(lm, LANDMARKS.LEFT_ANKLE))
  const rightKneeAngle = angle3D(L(lm, LANDMARKS.RIGHT_HIP), L(lm, LANDMARKS.RIGHT_KNEE), L(lm, LANDMARKS.RIGHT_ANKLE))
  const avgKnee = (leftKneeAngle + rightKneeAngle) / 2

  const hipWidth = Math.abs(L(lm, LANDMARKS.LEFT_HIP).x - L(lm, LANDMARKS.RIGHT_HIP).x)
  const leftKneeDrift = Math.abs(L(lm, LANDMARKS.LEFT_KNEE).x - L(lm, LANDMARKS.LEFT_ANKLE).x)
  const rightKneeDrift = Math.abs(L(lm, LANDMARKS.RIGHT_KNEE).x - L(lm, LANDMARKS.RIGHT_ANKLE).x)
  const kneeValgusRatio = (leftKneeDrift + rightKneeDrift) / (2 * Math.max(hipWidth, 0.01))

  const hipAngle = angle3D(
    midpoint(L(lm, LANDMARKS.LEFT_SHOULDER), L(lm, LANDMARKS.RIGHT_SHOULDER)),
    midpoint(L(lm, LANDMARKS.LEFT_HIP), L(lm, LANDMARKS.RIGHT_HIP)),
    midpoint(L(lm, LANDMARKS.LEFT_KNEE), L(lm, LANDMARKS.RIGHT_KNEE))
  )

  const angles = {
    'Knee': Math.round(avgKnee),
    'Hip': Math.round(hipAngle),
    'Valgus': Math.round(kneeValgusRatio * 100),
  }

  if (kneeValgusRatio > 0.2) {
    return { severity: 'error', message: 'Knees caving in — push knees out', angles }
  }
  if (avgKnee > 100 && hipAngle < 160) {
    return { severity: 'warning', message: 'Depth not reached yet — squat lower', angles }
  }
  if (hipAngle < 60) {
    return { severity: 'warning', message: 'Too much forward lean — brace core', angles }
  }
  return { severity: 'good', message: 'Good form — depth and alignment looking solid', angles }
}

export function analyzeBench(lm: Landmark[]): FormFeedback {
  const leftElbowAngle = angle3D(L(lm, LANDMARKS.LEFT_WRIST), L(lm, LANDMARKS.LEFT_ELBOW), L(lm, LANDMARKS.LEFT_SHOULDER))
  const rightElbowAngle = angle3D(L(lm, LANDMARKS.RIGHT_WRIST), L(lm, LANDMARKS.RIGHT_ELBOW), L(lm, LANDMARKS.RIGHT_SHOULDER))
  const avgElbow = (leftElbowAngle + rightElbowAngle) / 2

  const wristMidX = (L(lm, LANDMARKS.LEFT_WRIST).x + L(lm, LANDMARKS.RIGHT_WRIST).x) / 2
  const shoulderMidX = (L(lm, LANDMARKS.LEFT_SHOULDER).x + L(lm, LANDMARKS.RIGHT_SHOULDER).x) / 2
  const barDrift = Math.abs(wristMidX - shoulderMidX)

  const angles = {
    'Elbow': Math.round(avgElbow),
    'Bar drift': Math.round(barDrift * 100),
  }

  if (barDrift > 0.12) {
    return { severity: 'error', message: 'Bar drifting forward — keep wrists over elbows', angles }
  }
  if (avgElbow > 100) {
    return { severity: 'warning', message: 'Elbows flaring — tuck elbows slightly', angles }
  }
  return { severity: 'good', message: 'Good bar path and elbow position', angles }
}

export function analyzeDeadlift(lm: Landmark[]): FormFeedback {
  const hipHingeAngle = angle3D(
    midpoint(L(lm, LANDMARKS.LEFT_SHOULDER), L(lm, LANDMARKS.RIGHT_SHOULDER)),
    midpoint(L(lm, LANDMARKS.LEFT_HIP), L(lm, LANDMARKS.RIGHT_HIP)),
    midpoint(L(lm, LANDMARKS.LEFT_KNEE), L(lm, LANDMARKS.RIGHT_KNEE))
  )

  const earMid = midpoint(L(lm, LANDMARKS.LEFT_EAR), L(lm, LANDMARKS.RIGHT_EAR))
  const hipMid = midpoint(L(lm, LANDMARKS.LEFT_HIP), L(lm, LANDMARKS.RIGHT_HIP))
  const backAngle = angleToVertical(hipMid, earMid)

  const angles = {
    'Hip hinge': Math.round(hipHingeAngle),
    'Back angle': Math.round(backAngle),
  }

  if (backAngle > 50) {
    return { severity: 'error', message: 'Chest dropping — keep back flat and head neutral', angles }
  }
  if (hipHingeAngle < 40) {
    return { severity: 'warning', message: 'Hips too low — this is a squat, not a deadlift!', angles }
  }
  if (hipHingeAngle > 80) {
    return { severity: 'warning', message: 'Hips shooting up — drive hips forward at lockout', angles }
  }
  return { severity: 'good', message: 'Good hip hinge and back position', angles }
}

export function analyzeForm(exercise: ExerciseType, lm: Landmark[]): FormFeedback {
  if (lm.length < 33) return { severity: 'warning', message: 'Pose not detected fully', angles: {} }
  switch (exercise) {
    case 'squat': return analyzeSquat(lm)
    case 'bench': return analyzeBench(lm)
    case 'deadlift': return analyzeDeadlift(lm)
  }
}
