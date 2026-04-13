import client from './client'
import type { Exercise } from '../types/workout'

export const exercisesApi = {
  list: (category?: string) =>
    client.get<Exercise[]>('/exercises', { params: category ? { category } : {} }).then(r => r.data),
  create: (data: Omit<Exercise, 'id'>) =>
    client.post<Exercise>('/exercises', data).then(r => r.data),
  update: (id: number, data: Partial<Exercise>) =>
    client.put<Exercise>(`/exercises/${id}`, data).then(r => r.data),
  delete: (id: number) =>
    client.delete(`/exercises/${id}`),
}
