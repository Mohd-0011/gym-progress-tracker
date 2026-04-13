const EMA_ALPHA = 0.3
const GRINDER_THRESHOLD = 0.5   // flag if peak velocity < 50% of baseline
const BASELINE_WINDOW = 5       // rolling average of last N rep velocities

interface VelocityState {
  smoothedVelocity: number
  prevY: number
  prevTime: number
  recentPeakVelocities: number[]
  currentRepPeak: number
  isGrinder: boolean
}

export function createVelocityTracker(): VelocityState {
  return {
    smoothedVelocity: 0,
    prevY: 0,
    prevTime: 0,
    recentPeakVelocities: [],
    currentRepPeak: 0,
    isGrinder: false,
  }
}

export function updateVelocity(
  state: VelocityState,
  wristY: number,
  now: number
): VelocityState {
  if (state.prevTime === 0) {
    return { ...state, prevY: wristY, prevTime: now }
  }
  const dt = (now - state.prevTime) / 1000
  if (dt < 0.001) return state

  const rawVelocity = Math.abs((wristY - state.prevY) / dt)
  const smoothed = EMA_ALPHA * rawVelocity + (1 - EMA_ALPHA) * state.smoothedVelocity
  const currentRepPeak = Math.max(state.currentRepPeak, smoothed)

  return {
    ...state,
    smoothedVelocity: smoothed,
    prevY: wristY,
    prevTime: now,
    currentRepPeak,
  }
}

export function onRepComplete(state: VelocityState): VelocityState {
  const peaks = [...state.recentPeakVelocities, state.currentRepPeak]
  if (peaks.length > BASELINE_WINDOW) peaks.shift()

  const baseline = peaks.slice(0, -1).reduce((a, b) => a + b, 0) / Math.max(peaks.length - 1, 1)
  const isGrinder = peaks.length > 1 && state.currentRepPeak < GRINDER_THRESHOLD * baseline

  return {
    ...state,
    recentPeakVelocities: peaks,
    currentRepPeak: 0,
    isGrinder,
  }
}
