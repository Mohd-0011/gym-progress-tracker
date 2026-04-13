export type RepState = 'IDLE' | 'DESCENDING' | 'BOTTOM' | 'ASCENDING'

export interface RepConfig {
  bottomThreshold: number   // angle must go below this (e.g. 105° for squats)
  topThreshold: number      // angle must go above this (e.g. 155°)
  hysteresis: number        // default 10°
  minRepDurationMs: number  // minimum ms for a valid rep
}

export interface RepMachineState {
  state: RepState
  repCount: number
  lastRepDurationMs: number
  repStartTime: number
}

const DEFAULT_CONFIG: RepConfig = {
  bottomThreshold: 105,
  topThreshold: 155,
  hysteresis: 10,
  minRepDurationMs: 500,
}

export const EXERCISE_CONFIGS: Record<string, RepConfig> = {
  squat: { bottomThreshold: 100, topThreshold: 155, hysteresis: 10, minRepDurationMs: 800 },
  bench: { bottomThreshold: 90, topThreshold: 155, hysteresis: 10, minRepDurationMs: 600 },
  deadlift: { bottomThreshold: 80, topThreshold: 160, hysteresis: 10, minRepDurationMs: 1000 },
}

export function createRepMachine(): RepMachineState {
  return { state: 'IDLE', repCount: 0, lastRepDurationMs: 0, repStartTime: 0 }
}

export function stepRepMachine(
  machine: RepMachineState,
  angle: number,
  config: RepConfig = DEFAULT_CONFIG,
  now: number = Date.now()
): RepMachineState {
  const { bottomThreshold, topThreshold, hysteresis, minRepDurationMs } = config
  let { state, repCount, lastRepDurationMs, repStartTime } = machine

  switch (state) {
    case 'IDLE':
      if (angle < topThreshold - hysteresis) {
        state = 'DESCENDING'
        repStartTime = now
      }
      break
    case 'DESCENDING':
      if (angle < bottomThreshold) {
        state = 'BOTTOM'
      } else if (angle > topThreshold) {
        state = 'IDLE'
      }
      break
    case 'BOTTOM':
      if (angle > bottomThreshold + hysteresis) {
        state = 'ASCENDING'
      }
      break
    case 'ASCENDING':
      if (angle > topThreshold) {
        const duration = now - repStartTime
        if (duration >= minRepDurationMs) {
          repCount += 1
          lastRepDurationMs = duration
        }
        state = 'IDLE'
      } else if (angle < bottomThreshold) {
        state = 'BOTTOM'
      }
      break
  }

  return { state, repCount, lastRepDurationMs, repStartTime }
}
