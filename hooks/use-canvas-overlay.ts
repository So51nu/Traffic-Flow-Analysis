"use client"

import { useRef, useCallback } from "react"
import type { DetectionEvent } from "./use-websocket"

export interface LaneDefinition {
  id: number
  points: [number, number][]
  color: string
  fillColor: string
  label: string
}

export interface VehicleTrajectory {
  trackId: number
  points: { x: number; y: number; timestamp: number }[]
  lane: number
  maxPoints: number
}

export interface OverlaySettings {
  showBoundingBoxes: boolean
  showTrajectories: boolean
  showLaneLabels: boolean
  showVehicleIds: boolean
  showCountingLines: boolean
  trajectoryLength: number
}

const DEFAULT_LANES: LaneDefinition[] = [
  {
    id: 1,
    points: [
      [0, 0.3],
      [1, 0.3],
      [1, 0.6],
      [0, 0.6],
    ],
    color: "rgb(59, 130, 246)",
    fillColor: "rgba(59, 130, 246, 0.3)",
    label: "L1",
  },
  {
    id: 2,
    points: [
      [0, 0.6],
      [1, 0.6],
      [1, 0.9],
      [0, 0.9],
    ],
    color: "rgb(34, 197, 94)",
    fillColor: "rgba(34, 197, 94, 0.3)",
    label: "L2",
  },
  {
    id: 3,
    points: [
      [0, 0.9],
      [1, 0.9],
      [1, 1.2],
      [0, 1.2],
    ],
    color: "rgb(245, 158, 11)",
    fillColor: "rgba(245, 158, 11, 0.3)",
    label: "L3",
  },
]

const DEFAULT_OVERLAY_SETTINGS: OverlaySettings = {
  showBoundingBoxes: true,
  showTrajectories: true,
  showLaneLabels: true,
  showVehicleIds: true,
  showCountingLines: false,
  trajectoryLength: 15,
}

export function useCanvasOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const trajectories = useRef<Map<number, VehicleTrajectory>>(new Map())
  const lanes = useRef<LaneDefinition[]>(DEFAULT_LANES)
  const overlaySettings = useRef<OverlaySettings>(DEFAULT_OVERLAY_SETTINGS)
  const animationFrameRef = useRef<number>()

  const scalePoint = useCallback((point: [number, number], canvasWidth: number, canvasHeight: number) => {
    return [point[0] * canvasWidth, point[1] * canvasHeight]
  }, [])

  const drawLanes = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      if (!overlaySettings.current.showLaneLabels) return

      lanes.current.forEach((lane) => {
        // Draw lane polygon
        ctx.beginPath()
        const scaledPoints = lane.points.map((point) => scalePoint(point, width, height))

        ctx.moveTo(scaledPoints[0][0], scaledPoints[0][1])
        scaledPoints.slice(1).forEach(([x, y]) => {
          ctx.lineTo(x, y)
        })
        ctx.closePath()

        // Fill lane area
        ctx.fillStyle = lane.fillColor
        ctx.fill()

        // Draw lane outline
        ctx.strokeStyle = lane.color
        ctx.lineWidth = 2
        ctx.stroke()

        // Draw lane label
        const centerX = scaledPoints.reduce((sum, [x]) => sum + x, 0) / scaledPoints.length
        const centerY = scaledPoints.reduce((sum, [, y]) => sum + y, 0) / scaledPoints.length

        ctx.fillStyle = "white"
        ctx.fillRect(centerX - 15, centerY - 15, 30, 20)
        ctx.fillStyle = lane.color
        ctx.font = "bold 14px Arial"
        ctx.textAlign = "center"
        ctx.fillText(lane.label, centerX, centerY)
      })
    },
    [scalePoint],
  )

  const drawCountingLines = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      if (!overlaySettings.current.showCountingLines) return

      lanes.current.forEach((lane) => {
        const scaledPoints = lane.points.map((point) => scalePoint(point, width, height))

        // Draw counting line at the middle of the lane
        const midY = (scaledPoints[0][1] + scaledPoints[2][1]) / 2

        ctx.beginPath()
        ctx.moveTo(0, midY)
        ctx.lineTo(width, midY)
        ctx.strokeStyle = lane.color
        ctx.lineWidth = 2
        ctx.setLineDash([10, 5])
        ctx.stroke()
        ctx.setLineDash([])
      })
    },
    [scalePoint],
  )

  const drawTrajectories = useCallback((ctx: CanvasRenderingContext2D) => {
    if (!overlaySettings.current.showTrajectories) return

    trajectories.current.forEach((trajectory) => {
      if (trajectory.points.length < 2) return

      const lane = lanes.current.find((l) => l.id === trajectory.lane)
      const color = lane?.color || "rgb(255, 255, 255)"

      ctx.strokeStyle = color
      ctx.lineWidth = 2

      // Draw trajectory with fading effect
      for (let i = 1; i < trajectory.points.length; i++) {
        const alpha = i / trajectory.points.length
        ctx.globalAlpha = alpha * 0.8

        ctx.beginPath()
        ctx.moveTo(trajectory.points[i - 1].x, trajectory.points[i - 1].y)
        ctx.lineTo(trajectory.points[i].x, trajectory.points[i].y)
        ctx.stroke()
      }

      ctx.globalAlpha = 1
    })
  }, [])

  const drawBoundingBoxes = useCallback(
    (ctx: CanvasRenderingContext2D, detections: DetectionEvent[], width: number, height: number) => {
      if (!overlaySettings.current.showBoundingBoxes) return

      detections.forEach((detection) => {
        const [x, y, w, h] = detection.bbox
        const lane = lanes.current.find((l) => l.id === detection.lane)
        const color = lane?.color || "rgb(255, 255, 255)"

        // Scale coordinates
        const scaleX = width / 1920
        const scaleY = height / 1080
        const scaledX = x * scaleX
        const scaledY = y * scaleY
        const scaledW = w * scaleX
        const scaledH = h * scaleY

        // Draw bounding box
        ctx.strokeStyle = color
        ctx.lineWidth = 2
        ctx.strokeRect(scaledX, scaledY, scaledW, scaledH)

        // Draw vehicle info background
        if (overlaySettings.current.showVehicleIds) {
          const infoText = `ID: ${detection.track_id} - ${detection.speed.toFixed(1)} km/h`
          ctx.font = "12px Arial"
          const textWidth = ctx.measureText(infoText).width

          ctx.fillStyle = "rgba(0, 0, 0, 0.8)"
          ctx.fillRect(scaledX, scaledY - 25, textWidth + 8, 20)

          ctx.fillStyle = "white"
          ctx.fillText(infoText, scaledX + 4, scaledY - 10)
        }

        // Update trajectory
        const trajectory = trajectories.current.get(detection.track_id) || {
          trackId: detection.track_id,
          points: [],
          lane: detection.lane,
          maxPoints: overlaySettings.current.trajectoryLength,
        }

        trajectory.points.push({
          x: scaledX + scaledW / 2,
          y: scaledY + scaledH / 2,
          timestamp: Date.now(),
        })

        // Keep only recent points
        if (trajectory.points.length > trajectory.maxPoints) {
          trajectory.points = trajectory.points.slice(-trajectory.maxPoints)
        }

        trajectories.current.set(detection.track_id, trajectory)
      })
    },
    [],
  )

  const render = useCallback(
    (detections: DetectionEvent[] = []) => {
      const canvas = canvasRef.current
      if (!canvas) return

      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const { width, height } = canvas

      // Clear canvas
      ctx.clearRect(0, 0, width, height)

      // Draw layers in order
      drawLanes(ctx, width, height)
      drawCountingLines(ctx, width, height)
      drawTrajectories(ctx)
      drawBoundingBoxes(ctx, detections, width, height)

      // Clean up old trajectories
      const now = Date.now()
      trajectories.current.forEach((trajectory, trackId) => {
        const lastPoint = trajectory.points[trajectory.points.length - 1]
        if (lastPoint && now - lastPoint.timestamp > 5000) {
          trajectories.current.delete(trackId)
        }
      })
    },
    [drawLanes, drawCountingLines, drawTrajectories, drawBoundingBoxes],
  )

  const updateOverlaySettings = useCallback((newSettings: Partial<OverlaySettings>) => {
    overlaySettings.current = { ...overlaySettings.current, ...newSettings }
  }, [])

  const updateLanes = useCallback((newLanes: LaneDefinition[]) => {
    lanes.current = newLanes
  }, [])

  const resizeCanvas = useCallback((video: HTMLVideoElement) => {
    const canvas = canvasRef.current
    if (!canvas || !video) return

    canvas.width = video.videoWidth || video.clientWidth
    canvas.height = video.videoHeight || video.clientHeight
    canvas.style.width = `${video.clientWidth}px`
    canvas.style.height = `${video.clientHeight}px`
  }, [])

  return {
    canvasRef,
    render,
    updateOverlaySettings,
    updateLanes,
    resizeCanvas,
    overlaySettings: overlaySettings.current,
    lanes: lanes.current,
  }
}
