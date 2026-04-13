import client from './client'
import type { WorkoutSession, StrengthDataPoint, VolumeDataPoint, PlateauStatus, PersonalRecord } from '../types/workout'

export const workoutsApi = {
  list: (params?: { page?: number; per_page?: number }) =>
    client.get<{ items: WorkoutSession[]; total: number }>('/sessions', { params }).then(r => r.data),
  create: (data?: { notes?: string }) =>
    client.post<WorkoutSession>('/sessions', data ?? {}).then(r => r.data),
  get: (id: number) =>
    client.get<WorkoutSession>(`/sessions/${id}`).then(r => r.data),
  update: (id: number, data: Partial<WorkoutSession>) =>
    client.patch<WorkoutSession>(`/sessions/${id}`, data).then(r => r.data),
  delete: (id: number) =>
    client.delete(`/sessions/${id}`),
  getVolume: (id: number) =>
    client.get<{ total_volume_kg: number }>(`/sessions/${id}/volume`).then(r => r.data),

  // Analytics
  strengthCurve: (exercise_id: number, days = 90) =>
    client.get<StrengthDataPoint[]>('/analytics/strength-curve', { params: { exercise_id, days } }).then(r => r.data),
  weeklyVolume: (weeks = 12) =>
    client.get<VolumeDataPoint[]>('/analytics/volume', { params: { weeks } }).then(r => r.data),
  plateauCheck: (exercise_id: number) =>
    client.get<PlateauStatus>('/analytics/plateau-check', { params: { exercise_id } }).then(r => r.data),
  prs: () =>
    client.get<PersonalRecord[]>('/analytics/prs').then(r => r.data),
  prsByExercise: (exercise_id: number) =>
    client.get<PersonalRecord[]>(`/analytics/prs/${exercise_id}`).then(r => r.data),
}
