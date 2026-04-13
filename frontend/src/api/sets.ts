import client from './client'
import type { WorkoutSet } from '../types/workout'

export const setsApi = {
  list: (sessionId: number) =>
    client.get<WorkoutSet[]>(`/sessions/${sessionId}/sets`).then(r => r.data),
  create: (sessionId: number, data: Omit<WorkoutSet, 'id' | 'session_id' | 'logged_at'>) =>
    client.post<WorkoutSet>(`/sessions/${sessionId}/sets`, data).then(r => r.data),
  update: (id: number, data: Partial<WorkoutSet>) =>
    client.patch<WorkoutSet>(`/sets/${id}`, data).then(r => r.data),
  delete: (id: number) =>
    client.delete(`/sets/${id}`),
}
