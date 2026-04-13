import { useState, useEffect } from 'react'
import { useWorkoutStore } from '../../store/workoutStore'
import { workoutsApi } from '../../api/workouts'
import { exercisesApi } from '../../api/exercises'
import { setsApi } from '../../api/sets'
import type { Exercise } from '../../types/workout'
import RestTimer from './RestTimer'

interface SetInput {
  weight: string
  reps: string
  rpe: string
}

function ExerciseBlock({ exerciseId, exerciseName }: { exerciseId: number; exerciseName: string }) {
  const { activeSession, entries, addSet, startRestTimer } = useWorkoutStore()
  const entry = entries.find(e => e.exercise.id === exerciseId)
  const [input, setInput] = useState<SetInput>({ weight: '', reps: '', rpe: '' })
  const [saving, setSaving] = useState(false)

  async function handleAddSet() {
    if (!activeSession || !input.weight || !input.reps) return
    setSaving(true)
    try {
      const setNum = (entry?.sets.length ?? 0) + 1
      const saved = await setsApi.create(activeSession.id, {
        exercise_id: exerciseId,
        set_number: setNum,
        reps_actual: parseInt(input.reps),
        weight_kg: parseFloat(input.weight),
        rpe: input.rpe ? parseFloat(input.rpe) : undefined,
        is_warmup: false,
        is_grinder: false,
      })
      addSet(exerciseId, saved)
      startRestTimer(90)
      setInput({ weight: input.weight, reps: '', rpe: '' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white/5 rounded-xl p-4 mb-3">
      <h3 className="font-semibold text-white mb-3">{exerciseName}</h3>
      {/* Set rows */}
      {entry?.sets.map((s, i) => (
        <div key={s.id} className="flex gap-3 text-sm text-gray-400 py-1.5 border-b border-white/5 last:border-0">
          <span className="w-6 text-gray-600">#{i + 1}</span>
          <span className="w-20">{s.weight_kg} kg</span>
          <span className="w-20">{s.reps_actual} reps</span>
          {s.rpe && <span className="text-gray-500">RPE {s.rpe}</span>}
        </div>
      ))}
      {/* Input row */}
      <div className="flex gap-2 mt-3">
        <input
          type="number"
          placeholder="kg"
          value={input.weight}
          onChange={e => setInput(v => ({ ...v, weight: e.target.value }))}
          className="w-20 bg-black/30 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-500"
        />
        <input
          type="number"
          placeholder="reps"
          value={input.reps}
          onChange={e => setInput(v => ({ ...v, reps: e.target.value }))}
          className="w-20 bg-black/30 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-500"
        />
        <input
          type="number"
          placeholder="RPE"
          min="1"
          max="10"
          step="0.5"
          value={input.rpe}
          onChange={e => setInput(v => ({ ...v, rpe: e.target.value }))}
          className="w-20 bg-black/30 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-500"
        />
        <button
          onClick={handleAddSet}
          disabled={saving}
          className="px-4 py-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm rounded-lg transition-colors"
        >
          + Set
        </button>
      </div>
    </div>
  )
}

export default function WorkoutLogPage() {
  const { activeSession, entries, addExercise, setActiveSession, reset } = useWorkoutStore()
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [search, setSearch] = useState('')
  const [showPicker, setShowPicker] = useState(false)
  const [ending, setEnding] = useState(false)

  useEffect(() => {
    exercisesApi.list().then(setExercises).catch(() => {})
  }, [])

  async function startWorkout() {
    const session = await workoutsApi.create()
    setActiveSession(session)
  }

  async function endWorkout() {
    if (!activeSession) return
    setEnding(true)
    await workoutsApi.update(activeSession.id, { ended_at: new Date().toISOString() })
    reset()
    setEnding(false)
  }

  const filtered = exercises.filter(e => e.name.toLowerCase().includes(search.toLowerCase()))

  if (!activeSession) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
        <h2 className="text-2xl font-bold text-white mb-2">Log Workout</h2>
        <p className="text-gray-400 mb-8 text-center">Track sets, reps & weight for each exercise</p>
        <button
          onClick={startWorkout}
          className="bg-violet-600 hover:bg-violet-500 text-white font-semibold px-8 py-3 rounded-xl text-lg transition-colors"
        >
          Start Workout
        </button>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Active Workout</h2>
          <p className="text-gray-500 text-sm">Session #{activeSession.id}</p>
        </div>
        <button
          onClick={endWorkout}
          disabled={ending}
          className="bg-emerald-700 hover:bg-emerald-600 text-white font-semibold px-5 py-2 rounded-xl text-sm transition-colors disabled:opacity-50"
        >
          Finish
        </button>
      </div>

      <RestTimer />

      {entries.map(({ exercise }) => (
        <ExerciseBlock key={exercise.id} exerciseId={exercise.id} exerciseName={exercise.name} />
      ))}

      {/* Add exercise */}
      {showPicker ? (
        <div className="bg-[#1a1a1f] border border-white/10 rounded-xl p-4">
          <input
            autoFocus
            type="text"
            placeholder="Search exercises…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-500 mb-3"
          />
          <div className="max-h-48 overflow-y-auto space-y-1">
            {filtered.slice(0, 20).map(ex => (
              <button
                key={ex.id}
                onClick={() => { addExercise(ex); setShowPicker(false); setSearch('') }}
                className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-white/5 rounded-lg"
              >
                {ex.name}
                <span className="ml-2 text-xs text-gray-600">{ex.category}</span>
              </button>
            ))}
            {filtered.length === 0 && <p className="text-gray-600 text-sm px-3">No exercises found</p>}
          </div>
          <button onClick={() => setShowPicker(false)} className="mt-3 text-xs text-gray-600 hover:text-gray-400">Cancel</button>
        </div>
      ) : (
        <button
          onClick={() => setShowPicker(true)}
          className="w-full border border-dashed border-white/20 text-gray-500 hover:text-gray-300 hover:border-white/40 rounded-xl py-3 text-sm transition-colors"
        >
          + Add Exercise
        </button>
      )}
    </div>
  )
}
