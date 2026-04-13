import client from './client'
import type { ProgressPhoto } from '../types/photo'

export const photosApi = {
  list: (params?: { page?: number; per_page?: number }) =>
    client.get<{ items: ProgressPhoto[]; total: number }>('/photos', { params }).then(r => r.data),
  upload: (file: File, meta: { pose_tag: string; weight_kg?: number; notes?: string }) => {
    const form = new FormData()
    form.append('file', file)
    Object.entries(meta).forEach(([k, v]) => v !== undefined && form.append(k, String(v)))
    return client.post<ProgressPhoto>('/photos', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data)
  },
  delete: (id: number) => client.delete(`/photos/${id}`),
  compare: (id1: number, id2: number) =>
    client.get<{ photo1: ProgressPhoto; photo2: ProgressPhoto }>('/photos/compare', {
      params: { id1, id2 },
    }).then(r => r.data),
}
