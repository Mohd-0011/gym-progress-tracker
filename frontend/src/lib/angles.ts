import type { Landmark } from '../types/mediapipe'

// Rolling average buffer for landmark smoothing
const buffers = new Map<string, number[][]>()
const BUFFER_SIZE = 5

export function smoothLandmarks(landmarks: Landmark[], key: string): Landmark[] {
  if (!buffers.has(key)) buffers.set(key, [])
  const buf = buffers.get(key)!
  const flat = landmarks.map(l => [l.x, l.y, l.z])
  buf.push(flat)
  if (buf.length > BUFFER_SIZE) buf.shift()

  return landmarks.map((_, i) => {
    const xs = buf.map(f => f[i][0])
    const ys = buf.map(f => f[i][1])
    const zs = buf.map(f => f[i][2])
    return {
      x: xs.reduce((a, b) => a + b, 0) / xs.length,
      y: ys.reduce((a, b) => a + b, 0) / ys.length,
      z: zs.reduce((a, b) => a + b, 0) / zs.length,
      visibility: landmarks[i].visibility,
    }
  })
}

export function clearSmoothing(key: string) {
  buffers.delete(key)
}

function dot(a: number[], b: number[]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function magnitude(v: number[]): number {
  return Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2)
}

function sub(a: Landmark, b: Landmark): number[] {
  return [a.x - b.x, a.y - b.y, a.z - b.z]
}

/** Angle at joint B (degrees), given 3D points A, B, C */
export function angle3D(a: Landmark, b: Landmark, c: Landmark): number {
  const ba = sub(a, b)
  const bc = sub(c, b)
  const cosTheta = dot(ba, bc) / (magnitude(ba) * magnitude(bc) + 1e-9)
  return (Math.acos(Math.max(-1, Math.min(1, cosTheta))) * 180) / Math.PI
}

/** Midpoint between two landmarks */
export function midpoint(a: Landmark, b: Landmark): Landmark {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }
}

/** Angle of a vector relative to the vertical (Y) axis in degrees */
export function angleToVertical(a: Landmark, b: Landmark): number {
  const dy = b.y - a.y
  const dx = b.x - a.x
  return (Math.atan2(Math.abs(dx), Math.abs(dy)) * 180) / Math.PI
}
