import { create } from 'zustand'
import type { WorkoutSession, WorkoutSet, Exercise } from '../types/workout'

interface ExerciseEntry {
  exercise: Exercise
  sets: WorkoutSet[]
}

interface WorkoutStore {
  activeSession: WorkoutSession | null
  entries: ExerciseEntry[]
  restTimerActive: boolean
  restTimerSeconds: number
  restInterval: ReturnType<typeof setInterval> | null

  setActiveSession: (session: WorkoutSession | null) => void
  addExercise: (exercise: Exercise) => void
  addSet: (exerciseId: number, set: WorkoutSet) => void
  updateSet: (exerciseId: number, setId: number, data: Partial<WorkoutSet>) => void
  removeSet: (exerciseId: number, setId: number) => void
  startRestTimer: (seconds?: number) => void
  stopRestTimer: () => void
  reset: () => void
}

export const useWorkoutStore = create<WorkoutStore>((set, get) => ({
  activeSession: null,
  entries: [],
  restTimerActive: false,
  restTimerSeconds: 0,
  restInterval: null,

  setActiveSession: (session) => set({ activeSession: session }),

  addExercise: (exercise) => {
    const { entries } = get()
    if (entries.find(e => e.exercise.id === exercise.id)) return
    set({ entries: [...entries, { exercise, sets: [] }] })
  },

  addSet: (exerciseId, workoutSet) => {
    set(state => ({
      entries: state.entries.map(e =>
        e.exercise.id === exerciseId
          ? { ...e, sets: [...e.sets, workoutSet] }
          : e
      ),
    }))
  },

  updateSet: (exerciseId, setId, data) => {
    set(state => ({
      entries: state.entries.map(e =>
        e.exercise.id === exerciseId
          ? { ...e, sets: e.sets.map(s => s.id === setId ? { ...s, ...data } : s) }
          : e
      ),
    }))
  },

  removeSet: (exerciseId, setId) => {
    set(state => ({
      entries: state.entries.map(e =>
        e.exercise.id === exerciseId
          ? { ...e, sets: e.sets.filter(s => s.id !== setId) }
          : e
      ),
    }))
  },

  startRestTimer: (seconds = 90) => {
    const { restInterval } = get()
    if (restInterval) clearInterval(restInterval)
    set({ restTimerActive: true, restTimerSeconds: seconds })
    const interval = setInterval(() => {
      const { restTimerSeconds } = get()
      if (restTimerSeconds <= 1) {
        clearInterval(interval)
        set({ restTimerActive: false, restTimerSeconds: 0, restInterval: null })
      } else {
        set({ restTimerSeconds: restTimerSeconds - 1 })
      }
    }, 1000)
    set({ restInterval: interval })
  },

  stopRestTimer: () => {
    const { restInterval } = get()
    if (restInterval) clearInterval(restInterval)
    set({ restTimerActive: false, restTimerSeconds: 0, restInterval: null })
  },

  reset: () => {
    const { restInterval } = get()
    if (restInterval) clearInterval(restInterval)
    set({ activeSession: null, entries: [], restTimerActive: false, restTimerSeconds: 0, restInterval: null })
  },
}))
