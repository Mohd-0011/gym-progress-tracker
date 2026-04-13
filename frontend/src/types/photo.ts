export interface ProgressPhoto {
  id: number
  taken_at: string
  file_path: string
  thumbnail_path?: string
  pose_tag: 'front' | 'side' | 'back'
  weight_kg?: number
  notes?: string
  body_fat_pct?: number
}
