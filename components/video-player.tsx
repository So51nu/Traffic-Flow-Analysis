"use client"

import { useRef, useEffect, useState } from "react"
import { Button } from "./ui/button"
import { Card } from "./ui/card"
import { Play, Pause, Camera } from "lucide-react"
import { OverlayControls } from "./overlay-controls"
import { useCanvasOverlay } from "@/hooks/use-canvas-overlay"
import type { DetectionEvent } from "@/hooks/use-websocket"

interface VideoPlayerProps {
  isProcessing: boolean
  onProcessingChange: (processing: boolean) => void
  detections: DetectionEvent[]
  highlightedVehicle?: number | null
}

export function VideoPlayer({ isProcessing, onProcessingChange, detections, highlightedVehicle }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const { canvasRef, render, updateOverlaySettings, resizeCanvas, overlaySettings } = useCanvasOverlay()

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const updateTime = () => setCurrentTime(video.currentTime)
    const updateDuration = () => setDuration(video.duration)
    const handleResize = () => resizeCanvas(video)

    video.addEventListener("timeupdate", updateTime)
    video.addEventListener("loadedmetadata", updateDuration)
    video.addEventListener("loadedmetadata", handleResize)
    window.addEventListener("resize", handleResize)

    return () => {
      video.removeEventListener("timeupdate", updateTime)
      video.removeEventListener("loadedmetadata", updateDuration)
      video.removeEventListener("loadedmetadata", handleResize)
      window.removeEventListener("resize", handleResize)
    }
  }, [resizeCanvas])

  // Enhanced rendering with highlighted vehicle support
  useEffect(() => {
    let animationFrame: number

    const renderLoop = () => {
      // Filter detections to highlight specific vehicle if selected
      const filteredDetections = highlightedVehicle
        ? detections.filter((d) => d.track_id === highlightedVehicle)
        : detections

      render(filteredDetections)
      animationFrame = requestAnimationFrame(renderLoop)
    }

    if (isProcessing && detections.length > 0) {
      renderLoop()
    } else {
      const filteredDetections = highlightedVehicle
        ? detections.filter((d) => d.track_id === highlightedVehicle)
        : detections
      render(filteredDetections)
    }

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame)
      }
    }
  }, [detections, isProcessing, render, highlightedVehicle])

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return

    if (isPlaying) {
      video.pause()
    } else {
      video.play()
    }
    setIsPlaying(!isPlaying)
  }

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
  }

  return (
    <Card className="flex-1 flex flex-col">
      <div className="relative flex-1 bg-black rounded-t-lg overflow-hidden">
        {/* Video Element */}
        <video
          ref={videoRef}
          className="w-full h-full object-contain"
          src="/traffic-video-placeholder.png"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />

        {/* Enhanced Canvas Overlay with proper positioning */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

        {/* Added Overlay Controls */}
        <OverlayControls settings={overlaySettings} onSettingsChange={updateOverlaySettings} />

        {/* Floating Controls */}
        <div className="absolute bottom-4 left-4 flex items-center space-x-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={togglePlay}
            className="bg-black/50 hover:bg-black/70 text-white"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>

          <Button size="sm" variant="secondary" className="bg-black/50 hover:bg-black/70 text-white">
            <Camera className="w-4 h-4" />
          </Button>
        </div>

        {/* Processing Status */}
        {isProcessing && (
          <div className="absolute top-4 left-4">
            <div className="bg-red-500 text-white px-3 py-1 rounded-full text-sm flex items-center">
              <div className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse" />
              Processing
            </div>
          </div>
        )}

        {/* Highlighted Vehicle Indicator */}
        {highlightedVehicle && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2">
            <div className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm">
              Highlighting Vehicle {highlightedVehicle}
            </div>
          </div>
        )}

        {/* Detection Count */}
        {detections.length > 0 && (
          <div className="absolute bottom-4 right-4">
            <div className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm">
              Active Detections: {detections.length}
            </div>
          </div>
        )}
      </div>

      {/* Timeline */}
      <div className="p-4 border-t">
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-500 min-w-[60px]">{formatTime(currentTime)}</span>

          <div className="flex-1 bg-gray-200 rounded-full h-2 relative">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all duration-100"
              style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
            />
          </div>

          <span className="text-sm text-gray-500 min-w-[60px]">{formatTime(duration)}</span>
        </div>
      </div>
    </Card>
  )
}
