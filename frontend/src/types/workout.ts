export interface Exercise {
  id: number
  name: string
  category: 'compound' | 'isolation' | 'cardio'
  muscle_groups: string[]
  instructions?: string
}

export interface WorkoutSession {
  id: number
  started_at: string
  ended_at?: string
  notes?: string
  total_volume_kg?: number
  sets?: WorkoutSet[]
}

export interface WorkoutSet {
  id: number
  session_id: number
  exercise_id: number
  exercise?: Exercise
  set_number: number
  reps_target?: number
  reps_actual?: number
  weight_kg: number
  rpe?: number
  bar_speed_avg?: number
  is_warmup: boolean
  is_grinder: boolean
  logged_at: string
  notes?: string
}

export interface PersonalRecord {
  id: number
  exercise_id: number
  exercise?: Exercise
  set_id: number
  record_type: '1rm' | '5rm' | 'volume' | 'reps'
  value: number
  achieved_at: string
}

export interface StrengthDataPoint {
  date: string
  estimated_1rm: number
  weight: number
  reps: number
}

export interface VolumeDataPoint {
  week: string
  total_volume_kg: number
  session_count: number
}

export interface PlateauStatus {
  status: 'progressing' | 'plateau' | 'regression'
  sessions_analyzed: number
  best_1rm: number
  current_1rm: number
  percent_change: number
  suggestion?: string
}

export interface FormSession {
  id: number
  exercise_id: number
  exercise?: Exercise
  recorded_at: string
  duration_sec: number
  avg_knee_angle?: number
  avg_hip_angle?: number
  avg_back_angle?: number
  rep_count: number
  form_score: number
  issues_json: string[]
}
