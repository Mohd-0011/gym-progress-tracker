import { useEffect, useRef, useState, useCallback } from 'react'
import type { PoseResult } from '../types/mediapipe'

type OnResultCallback = (result: PoseResult) => void

export function useMediaPipe(videoRef: React.RefObject<HTMLVideoElement | null>, onResult: OnResultCallback, active: boolean) {
  const landmarkerRef = useRef<unknown>(null)
  const rafRef = useRef<number>(0)
  const [ready, setReady] = useState(false)
  const [initError, setInitError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function init() {
      try {
        const { PoseLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
        const vision = await FilesetResolver.forVisionTasks('/mediapipe')
        const landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/mediapipe/pose_landmarker_lite.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
          outputSegmentationMasks: false,
        })
        if (!cancelled) {
          landmarkerRef.current = landmarker
          setReady(true)
        }
      } catch (e) {
        if (!cancelled) setInitError(String(e))
      }
    }

    init()
    return () => { cancelled = true }
  }, [])

  const loop = useCallback(() => {
    const video = videoRef.current
    const landmarker = landmarkerRef.current as { detectForVideo: (v: HTMLVideoElement, t: number) => { landmarks: unknown[][]; worldLandmarks: unknown[][] } } | null
    if (!video || !landmarker || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(loop)
      return
    }
    const result = landmarker.detectForVideo(video, performance.now())
    if (result.landmarks.length > 0) {
      onResult({
        landmarks: result.landmarks as PoseResult['landmarks'],
        worldLandmarks: result.worldLandmarks as PoseResult['worldLandmarks'],
      })
    }
    rafRef.current = requestAnimationFrame(loop)
  }, [videoRef, onResult])

  useEffect(() => {
    if (active && ready) {
      rafRef.current = requestAnimationFrame(loop)
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [active, ready, loop])

  return { ready, initError }
}
