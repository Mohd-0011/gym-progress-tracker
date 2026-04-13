export interface Landmark {
  x: number
  y: number
  z: number
  visibility?: number
}

export type LandmarkList = Landmark[]

export interface PoseResult {
  landmarks: LandmarkList[]
  worldLandmarks: LandmarkList[]
}
