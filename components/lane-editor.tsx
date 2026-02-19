"use client"

import type React from "react"

import { useRef, useEffect, useState, useCallback } from "react"
import { Button } from "./ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { Badge } from "./ui/badge"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { Save, Plus, Trash2, RotateCcw, Eye, EyeOff } from "lucide-react"
import type { LaneDefinition } from "@/hooks/use-canvas-overlay"

interface LaneEditorProps {
  lanes: LaneDefinition[]
  onLanesChange: (lanes: LaneDefinition[]) => void
  onBack: () => void
}

interface EditPoint {
  laneId: number
  pointIndex: number
  x: number
  y: number
}

export function LaneEditor({ lanes, onLanesChange, onBack }: LaneEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [selectedLane, setSelectedLane] = useState<number | null>(null)
  const [dragPoint, setDragPoint] = useState<EditPoint | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [showPreview, setShowPreview] = useState(true)

  const HANDLE_SIZE = 8
  const LANE_COLORS = [
    { color: "rgb(59, 130, 246)", fillColor: "rgba(59, 130, 246, 0.3)" },
    { color: "rgb(34, 197, 94)", fillColor: "rgba(34, 197, 94, 0.3)" },
    { color: "rgb(245, 158, 11)", fillColor: "rgba(245, 158, 11, 0.3)" },
  ]

  const scalePoint = useCallback((point: [number, number], canvasWidth: number, canvasHeight: number) => {
    return [point[0] * canvasWidth, point[1] * canvasHeight]
  }, [])

  const unscalePoint = useCallback(
    (x: number, y: number, canvasWidth: number, canvasHeight: number): [number, number] => {
      return [x / canvasWidth, y / canvasHeight]
    },
    [],
  )

  const drawLanes = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const { width, height } = canvas

    // Clear canvas
    ctx.clearRect(0, 0, width, height)

    // Draw lanes
    lanes.forEach((lane, index) => {
      const isSelected = selectedLane === lane.id
      const scaledPoints = lane.points.map((point) => scalePoint(point, width, height))

      // Draw lane polygon
      if (showPreview) {
        ctx.beginPath()
        ctx.moveTo(scaledPoints[0][0], scaledPoints[0][1])
        scaledPoints.slice(1).forEach(([x, y]) => {
          ctx.lineTo(x, y)
        })
        ctx.closePath()

        // Fill lane area
        ctx.fillStyle = lane.fillColor
        ctx.fill()

        // Draw lane outline
        ctx.strokeStyle = isSelected ? "rgb(239, 68, 68)" : lane.color
        ctx.lineWidth = isSelected ? 3 : 2
        ctx.stroke()
      }

      // Draw edit handles
      scaledPoints.forEach(([x, y], pointIndex) => {
        ctx.fillStyle = isSelected ? "rgb(239, 68, 68)" : lane.color
        ctx.fillRect(x - HANDLE_SIZE / 2, y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE)

        // White border for visibility
        ctx.strokeStyle = "white"
        ctx.lineWidth = 1
        ctx.strokeRect(x - HANDLE_SIZE / 2, y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE)
      })

      // Draw lane label
      if (showPreview) {
        const centerX = scaledPoints.reduce((sum, [x]) => sum + x, 0) / scaledPoints.length
        const centerY = scaledPoints.reduce((sum, [, y]) => sum + y, 0) / scaledPoints.length

        ctx.fillStyle = "white"
        ctx.fillRect(centerX - 15, centerY - 15, 30, 20)
        ctx.fillStyle = lane.color
        ctx.font = "bold 14px Arial"
        ctx.textAlign = "center"
        ctx.fillText(lane.label, centerX, centerY)
      }
    })
  }, [lanes, selectedLane, showPreview, scalePoint])

  const getPointAt = useCallback(
    (x: number, y: number): EditPoint | null => {
      const canvas = canvasRef.current
      if (!canvas) return null

      const { width, height } = canvas

      for (const lane of lanes) {
        const scaledPoints = lane.points.map((point) => scalePoint(point, width, height))

        for (let i = 0; i < scaledPoints.length; i++) {
          const [px, py] = scaledPoints[i]
          const distance = Math.sqrt((x - px) ** 2 + (y - py) ** 2)

          if (distance <= HANDLE_SIZE) {
            return {
              laneId: lane.id,
              pointIndex: i,
              x: px,
              y: py,
            }
          }
        }
      }

      return null
    },
    [lanes, scalePoint],
  )

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      if (!canvas) return

      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top

      const point = getPointAt(x, y)
      if (point) {
        setDragPoint(point)
        setIsDragging(true)
        setSelectedLane(point.laneId)
      }
    },
    [getPointAt],
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      if (!canvas || !isDragging || !dragPoint) return

      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top

      const { width, height } = canvas
      const [normalizedX, normalizedY] = unscalePoint(x, y, width, height)

      // Update lane point
      const updatedLanes = lanes.map((lane) => {
        if (lane.id === dragPoint.laneId) {
          const newPoints = [...lane.points]
          newPoints[dragPoint.pointIndex] = [normalizedX, normalizedY]
          return { ...lane, points: newPoints }
        }
        return lane
      })

      onLanesChange(updatedLanes)
    },
    [isDragging, dragPoint, lanes, onLanesChange, unscalePoint],
  )

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    setDragPoint(null)
  }, [])

  const addPoint = useCallback(
    (laneId: number) => {
      const lane = lanes.find((l) => l.id === laneId)
      if (!lane) return

      // Add point at the end of the polygon
      const lastPoint = lane.points[lane.points.length - 1]
      const newPoint: [number, number] = [lastPoint[0] + 0.1, lastPoint[1]]

      const updatedLanes = lanes.map((l) => {
        if (l.id === laneId) {
          return { ...l, points: [...l.points, newPoint] }
        }
        return l
      })

      onLanesChange(updatedLanes)
    },
    [lanes, onLanesChange],
  )

  const removePoint = useCallback(
    (laneId: number, pointIndex: number) => {
      const lane = lanes.find((l) => l.id === laneId)
      if (!lane || lane.points.length <= 3) return // Keep minimum 3 points

      const updatedLanes = lanes.map((l) => {
        if (l.id === laneId) {
          const newPoints = l.points.filter((_, index) => index !== pointIndex)
          return { ...l, points: newPoints }
        }
        return l
      })

      onLanesChange(updatedLanes)
    },
    [lanes, onLanesChange],
  )

  const resetLanes = useCallback(() => {
    const defaultLanes: LaneDefinition[] = [
      {
        id: 1,
        points: [
          [0, 0.3],
          [1, 0.3],
          [1, 0.6],
          [0, 0.6],
        ],
        color: LANE_COLORS[0].color,
        fillColor: LANE_COLORS[0].fillColor,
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
        color: LANE_COLORS[1].color,
        fillColor: LANE_COLORS[1].fillColor,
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
        color: LANE_COLORS[2].color,
        fillColor: LANE_COLORS[2].fillColor,
        label: "L3",
      },
    ]

    onLanesChange(defaultLanes)
    setSelectedLane(null)
  }, [onLanesChange])

  useEffect(() => {
    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video) return

    // Set canvas size to match video
    canvas.width = video.videoWidth || video.clientWidth
    canvas.height = video.videoHeight || video.clientHeight
    canvas.style.width = `${video.clientWidth}px`
    canvas.style.height = `${video.clientHeight}px`

    drawLanes()
  }, [drawLanes])

  useEffect(() => {
    drawLanes()
  }, [drawLanes])

  return (
    <div className="h-full flex">
      {/* Video Editor Area - 70% */}
      <div className="flex-1 flex flex-col p-4">
        <Card className="flex-1 flex flex-col">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Lane Editor</CardTitle>
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm" onClick={() => setShowPreview(!showPreview)}>
                  {showPreview ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
                  {showPreview ? "Hide Preview" : "Show Preview"}
                </Button>
                <Button variant="outline" size="sm" onClick={onBack}>
                  Back to Dashboard
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col">
            <div className="relative flex-1 bg-black rounded overflow-hidden">
              {/* Video Background */}
              <video
                ref={videoRef}
                className="w-full h-full object-contain"
                src="/traffic-video-placeholder.png"
                muted
                loop
                autoPlay
              />

              {/* Interactive Canvas */}
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full cursor-crosshair"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              />

              {/* Instructions */}
              <div className="absolute top-4 left-4 bg-black/80 text-white p-3 rounded text-sm max-w-xs">
                <p className="font-semibold mb-1">Lane Editor Instructions:</p>
                <ul className="text-xs space-y-1">
                  <li>• Click and drag square handles to move points</li>
                  <li>• Select a lane from the panel to edit</li>
                  <li>• Use controls to add/remove points</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lane Controls Panel - 30% */}
      <div className="w-80 border-l bg-white p-4 overflow-y-auto space-y-4">
        {/* Global Controls */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Editor Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button onClick={resetLanes} variant="outline" className="w-full bg-transparent">
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset to Default
            </Button>
            <Button onClick={onBack} className="w-full">
              <Save className="w-4 h-4 mr-2" />
              Save & Return
            </Button>
          </CardContent>
        </Card>

        {/* Lane List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Lanes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {lanes.map((lane, index) => (
              <div
                key={lane.id}
                className={`p-3 border rounded cursor-pointer transition-colors ${
                  selectedLane === lane.id ? "border-red-500 bg-red-50" : "border-gray-200 hover:bg-gray-50"
                }`}
                onClick={() => setSelectedLane(selectedLane === lane.id ? null : lane.id)}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 rounded" style={{ backgroundColor: lane.color }} />
                    <span className="font-medium">{lane.label}</span>
                    {selectedLane === lane.id && <Badge variant="destructive">Selected</Badge>}
                  </div>
                </div>

                <div className="text-xs text-gray-500 mb-2">{lane.points.length} points</div>

                {selectedLane === lane.id && (
                  <div className="flex space-x-1">
                    <Button size="sm" variant="outline" onClick={() => addPoint(lane.id)}>
                      <Plus className="w-3 h-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => removePoint(lane.id, lane.points.length - 1)}
                      disabled={lane.points.length <= 3}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Selected Lane Details */}
        {selectedLane && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Lane Details</CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const lane = lanes.find((l) => l.id === selectedLane)
                if (!lane) return null

                return (
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="lane-label">Label</Label>
                      <Input
                        id="lane-label"
                        value={lane.label}
                        onChange={(e) => {
                          const updatedLanes = lanes.map((l) => {
                            if (l.id === selectedLane) {
                              return { ...l, label: e.target.value }
                            }
                            return l
                          })
                          onLanesChange(updatedLanes)
                        }}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Points ({lane.points.length})</Label>
                      {lane.points.map((point, index) => (
                        <div key={index} className="flex items-center justify-between text-xs">
                          <span>
                            Point {index + 1}: ({point[0].toFixed(3)}, {point[1].toFixed(3)})
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removePoint(lane.id, index)}
                            disabled={lane.points.length <= 3}
                            className="h-6 w-6 p-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })()}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
