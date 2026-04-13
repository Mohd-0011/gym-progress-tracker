import { useEffect, useRef, useState } from 'react'
import { photosApi } from '../../api/photos'
import type { ProgressPhoto } from '../../types/photo'
import { format } from 'date-fns'

function PhotoComparison({ photo1, photo2, onClose }: { photo1: ProgressPhoto; photo2: ProgressPhoto; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-6">
      <div className="bg-[#1a1a1f] rounded-2xl border border-white/10 w-full max-w-3xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-semibold">Photo Comparison</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white">✕</button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[photo1, photo2].map(p => (
            <div key={p.id}>
              <img
                src={`/uploads/${p.file_path}`}
                alt=""
                className="w-full aspect-[3/4] object-cover rounded-xl bg-black"
                onError={e => { (e.target as HTMLImageElement).src = 'https://placehold.co/400x533/1a1a1f/555?text=Photo' }}
              />
              <p className="text-xs text-gray-500 mt-2 text-center">
                {format(new Date(p.taken_at), 'MMM d, yyyy')} · {p.pose_tag}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function PhotosPage() {
  const [photos, setPhotos] = useState<ProgressPhoto[]>([])
  const [selected, setSelected] = useState<number[]>([])
  const [uploading, setUploading] = useState(false)
  const [poseTag, setPoseTag] = useState<'front' | 'side' | 'back'>('front')
  const fileRef = useRef<HTMLInputElement>(null)
  const [comparing, setComparing] = useState(false)

  function load() {
    photosApi.list().then(r => setPhotos(r.items)).catch(() => {})
  }

  useEffect(() => { load() }, [])

  async function handleUpload(file: File) {
    setUploading(true)
    try {
      await photosApi.upload(file, { pose_tag: poseTag })
      load()
    } finally {
      setUploading(false)
    }
  }

  function toggleSelect(id: number) {
    setSelected(s => s.includes(id) ? s.filter(x => x !== id) : s.length < 2 ? [...s, id] : [s[1], id])
  }

  const comparePhotos = selected.length === 2
    ? { p1: photos.find(p => p.id === selected[0])!, p2: photos.find(p => p.id === selected[1])! }
    : null

  return (
    <div className="p-6">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Progress Photos</h2>
          <p className="text-gray-400 text-sm mt-1">Visual progress timeline</p>
        </div>
        <div className="flex gap-2 items-center">
          <select
            value={poseTag}
            onChange={e => setPoseTag(e.target.value as 'front' | 'side' | 'back')}
            className="bg-black/40 border border-white/10 text-gray-300 text-sm rounded-lg px-3 py-2 focus:outline-none"
          >
            <option value="front">Front</option>
            <option value="side">Side</option>
            <option value="back">Back</option>
          </select>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
          >
            {uploading ? 'Uploading…' : '+ Upload Photo'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={e => e.target.files?.[0] && handleUpload(e.target.files[0])}
          />
        </div>
      </div>

      {selected.length === 2 && (
        <div className="mb-4 flex items-center gap-3 bg-violet-900/20 border border-violet-500/30 rounded-xl p-3">
          <span className="text-violet-300 text-sm">2 photos selected</span>
          <button
            onClick={() => setComparing(true)}
            className="ml-auto bg-violet-600 hover:bg-violet-500 text-white text-sm px-4 py-1.5 rounded-lg transition-colors"
          >
            Compare
          </button>
          <button onClick={() => setSelected([])} className="text-gray-500 hover:text-gray-300 text-sm">Clear</button>
        </div>
      )}

      {photos.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-gray-600">
          <div className="text-5xl mb-4">📸</div>
          <p>No photos yet — upload your first progress photo</p>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {photos.map(p => (
          <div
            key={p.id}
            onClick={() => toggleSelect(p.id)}
            className={`cursor-pointer rounded-xl overflow-hidden border-2 transition-all ${
              selected.includes(p.id) ? 'border-violet-500 ring-2 ring-violet-500/30' : 'border-transparent'
            }`}
          >
            <div className="aspect-[3/4] bg-[#1a1a1f] relative">
              <img
                src={`/uploads/${p.thumbnail_path ?? p.file_path}`}
                alt=""
                className="w-full h-full object-cover"
                onError={e => { (e.target as HTMLImageElement).src = 'https://placehold.co/300x400/1a1a1f/555?text=Photo' }}
              />
              {selected.includes(p.id) && (
                <div className="absolute inset-0 bg-violet-500/20 flex items-center justify-center">
                  <div className="bg-violet-600 text-white rounded-full w-7 h-7 flex items-center justify-center font-bold">
                    {selected.indexOf(p.id) + 1}
                  </div>
                </div>
              )}
            </div>
            <div className="px-2 py-1.5 bg-[#161618]">
              <p className="text-xs text-gray-400">{format(new Date(p.taken_at), 'MMM d, yyyy')}</p>
              <p className="text-xs text-gray-600 capitalize">{p.pose_tag}</p>
            </div>
          </div>
        ))}
      </div>

      {comparing && comparePhotos && (
        <PhotoComparison
          photo1={comparePhotos.p1}
          photo2={comparePhotos.p2}
          onClose={() => setComparing(false)}
        />
      )}
    </div>
  )
}
