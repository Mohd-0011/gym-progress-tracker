import { useEffect, useRef } from 'react'
import type { PoseResult } from '../../types/mediapipe'
import { POSE_CONNECTIONS } from '../../lib/constants'

interface Props {
  videoRef: React.RefObject<HTMLVideoElement | null>
  poseResultRef: React.RefObject<PoseResult | null>
  active: boolean
}

const CONNECTION_COLOR = '#a78bfa'
const LANDMARK_COLOR = '#7c3aed'
const JOINT_COLOR = '#c4b5fd'

export default function CameraView({ videoRef, poseResultRef, active }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number>(0)

  // Continuous rAF drawing loop — reads from ref, zero React re-renders
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!

    function draw() {
      const video = videoRef.current
      const pose = poseResultRef.current

      if (video && video.videoWidth > 0) {
        canvas!.width = video.videoWidth
        canvas!.height = video.videoHeight
      }

      ctx.clearRect(0, 0, canvas!.width, canvas!.height)

      if (pose?.landmarks[0]) {
        const lm = pose.landmarks[0]
        const W = canvas!.width
        const H = canvas!.height

        // Connections
        ctx.strokeStyle = CONNECTION_COLOR
        ctx.lineWidth = 2.5
        ctx.lineCap = 'round'
        POSE_CONNECTIONS.forEach(([a, b]) => {
          const pa = lm[a], pb = lm[b]
          if (!pa || !pb) return
          if ((pa.visibility ?? 1) < 0.3 || (pb.visibility ?? 1) < 0.3) return
          ctx.beginPath()
          ctx.moveTo(pa.x * W, pa.y * H)
          ctx.lineTo(pb.x * W, pb.y * H)
          ctx.stroke()
        })

        // Landmark dots
        lm.forEach(pt => {
          if ((pt.visibility ?? 1) < 0.3) return
          ctx.beginPath()
          ctx.arc(pt.x * W, pt.y * H, 5, 0, Math.PI * 2)
          ctx.fillStyle = JOINT_COLOR
          ctx.fill()
          ctx.strokeStyle = '#1e1b4b'
          ctx.lineWidth = 1.5
          ctx.stroke()
        })
      }

      rafRef.current = requestAnimationFrame(draw)
    }

    rafRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(rafRef.current)
  }, [videoRef, poseResultRef])

  return (
    <div className="relative w-full aspect-video bg-[#0a0a0f] rounded-xl overflow-hidden border border-white/10">
      {/* Placeholder when camera is off */}
      {!active && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-600 select-none">
          <svg className="w-12 h-12 mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M15 10l4.553-2.069A1 1 0 0121 8.882v6.236a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
          </svg>
          <p className="text-sm">Camera preview will appear here</p>
        </div>
      )}

      <video
        ref={videoRef}
        className="w-full h-full object-cover"
        playsInline
        muted
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ pointerEvents: 'none' }}
      />
    </div>
  )
}
