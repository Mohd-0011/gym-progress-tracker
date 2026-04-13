import { useEffect, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, CartesianGrid,
} from 'recharts'
import { workoutsApi } from '../../api/workouts'
import { exercisesApi } from '../../api/exercises'
import type { StrengthDataPoint, VolumeDataPoint, PersonalRecord, PlateauStatus } from '../../types/workout'
import type { Exercise } from '../../types/workout'
import { format } from 'date-fns'

const THEME = {
  grid: '#ffffff10',
  line: '#7c3aed',
  bar: '#7c3aed',
  text: '#6b7280',
}

export default function DashboardPage() {
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [selectedEx, setSelectedEx] = useState<number | null>(null)
  const [strengthData, setStrengthData] = useState<StrengthDataPoint[]>([])
  const [volumeData, setVolumeData] = useState<VolumeDataPoint[]>([])
  const [prs, setPrs] = useState<PersonalRecord[]>([])
  const [plateau, setPlateau] = useState<PlateauStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      exercisesApi.list(),
      workoutsApi.weeklyVolume(12),
      workoutsApi.prs(),
    ]).then(([exs, vol, prData]) => {
      setExercises(exs)
      setVolumeData(vol)
      setPrs(prData)
      if (exs.length > 0) setSelectedEx(exs[0].id)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedEx) return
    workoutsApi.strengthCurve(selectedEx, 90).then(setStrengthData).catch(() => {})
    workoutsApi.plateauCheck(selectedEx).then(setPlateau).catch(() => {})
  }, [selectedEx])

  const topPrs = prs.slice(0, 4)

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Dashboard</h2>
        <p className="text-gray-400 text-sm mt-1">Progressive overload analytics</p>
      </div>

      {loading && (
        <div className="text-center text-gray-600 py-20">Loading analytics…</div>
      )}

      {/* PR badges */}
      {topPrs.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-400 mb-3">Personal Records</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {topPrs.map(pr => (
              <div key={pr.id} className="bg-violet-900/20 border border-violet-500/20 rounded-xl p-4">
                <div className="text-2xl font-black text-violet-300">{Math.round(pr.value)} kg</div>
                <div className="text-xs text-gray-500 mt-1">{pr.exercise?.name ?? `Ex #${pr.exercise_id}`}</div>
                <div className="text-xs text-gray-600">{pr.record_type.toUpperCase()}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Plateau alert */}
      {plateau && plateau.status !== 'progressing' && (
        <div className={`rounded-xl border p-4 ${
          plateau.status === 'plateau'
            ? 'bg-yellow-900/20 border-yellow-500/30 text-yellow-300'
            : 'bg-red-900/20 border-red-500/30 text-red-300'
        }`}>
          <div className="font-semibold">
            {plateau.status === 'plateau' ? '⚠ Plateau detected' : '📉 Regression detected'}
          </div>
          {plateau.suggestion && (
            <div className="text-sm opacity-80 mt-1">{plateau.suggestion}</div>
          )}
          <div className="text-xs opacity-60 mt-2">
            Best 1RM: {Math.round(plateau.best_1rm)} kg · Current: {Math.round(plateau.current_1rm)} kg ({plateau.percent_change > 0 ? '+' : ''}{plateau.percent_change.toFixed(1)}%)
          </div>
        </div>
      )}

      {/* Strength curve */}
      <div className="bg-white/5 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-white">Strength Curve (estimated 1RM)</h3>
          <select
            value={selectedEx ?? ''}
            onChange={e => setSelectedEx(Number(e.target.value))}
            className="bg-black/40 border border-white/10 text-gray-300 text-sm rounded-lg px-3 py-1.5 focus:outline-none"
          >
            {exercises.map(ex => (
              <option key={ex.id} value={ex.id}>{ex.name}</option>
            ))}
          </select>
        </div>
        {strengthData.length > 0 ? (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={strengthData}>
              <CartesianGrid stroke={THEME.grid} strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fill: THEME.text, fontSize: 11 }}
                tickFormatter={d => format(new Date(d), 'MMM d')} />
              <YAxis tick={{ fill: THEME.text, fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#1a1a1f', border: '1px solid #ffffff15', borderRadius: 8 }}
                labelStyle={{ color: '#9ca3af' }}
                itemStyle={{ color: '#a78bfa' }}
              />
              <Line type="monotone" dataKey="estimated_1rm" stroke={THEME.line} strokeWidth={2} dot={false} name="Est. 1RM (kg)" />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-48 flex items-center justify-center text-gray-600 text-sm">
            No data yet — log some workouts to see your strength curve
          </div>
        )}
      </div>

      {/* Weekly volume */}
      <div className="bg-white/5 rounded-xl p-5">
        <h3 className="text-sm font-medium text-white mb-4">Weekly Volume (kg)</h3>
        {volumeData.length > 0 ? (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={volumeData}>
              <CartesianGrid stroke={THEME.grid} strokeDasharray="3 3" />
              <XAxis dataKey="week" tick={{ fill: THEME.text, fontSize: 11 }} />
              <YAxis tick={{ fill: THEME.text, fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#1a1a1f', border: '1px solid #ffffff15', borderRadius: 8 }}
                labelStyle={{ color: '#9ca3af' }}
                itemStyle={{ color: '#a78bfa' }}
              />
              <Bar dataKey="total_volume_kg" fill={THEME.bar} radius={[4, 4, 0, 0]} name="Volume (kg)" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-44 flex items-center justify-center text-gray-600 text-sm">
            No data yet — start logging workouts
          </div>
        )}
      </div>
    </div>
  )
}
