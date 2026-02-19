"use client"

import { useState, useCallback, useEffect } from "react"
import { VideoPlayer } from "./video-player"
import { ControlPanel } from "./control-panel"
import { Sidebar } from "./sidebar"
import { Header } from "./header"
import { LaneEditor } from "./lane-editor"
import { VehicleLog } from "./vehicle-log"
import { AnalyticsDashboard } from "./analytics-dashboard"
import { SettingsPanel } from "./settings-panel"
import {
  useWebSocket,
  type WebSocketEvent,
  type DetectionEvent,
  type CountEvent,
  type JobStatusEvent,
} from "@/hooks/use-websocket"
import type { LaneDefinition } from "@/hooks/use-canvas-overlay"

export function TrafficDashboard() {
  const [isProcessing, setIsProcessing] = useState(false)
  const [currentView, setCurrentView] = useState("dashboard")
  const [laneCounts, setLaneCounts] = useState({ lane1: 0, lane2: 0, lane3: 0 })
  const [jobId, setJobId] = useState<string | null>(null)
  const [fps, setFps] = useState(25)
  const [latency, setLatency] = useState(0)
  const [liveEvents, setLiveEvents] = useState<string[]>([])
  const [detections, setDetections] = useState<DetectionEvent[]>([])
  const [highlightedVehicle, setHighlightedVehicle] = useState<number | null>(null)
  const [lanes, setLanes] = useState<LaneDefinition[]>([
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
  ])

  const handleWebSocketEvent = useCallback((event: WebSocketEvent) => {
    switch (event.type) {
      case "job_status":
        const statusEvent = event as JobStatusEvent
        setFps(statusEvent.fps)
        setLatency(statusEvent.latency_ms)
        setIsProcessing(statusEvent.status === "running")
        break

      case "detection":
        const detectionEvent = event as DetectionEvent
        setDetections((prev) => [...prev.slice(-100), detectionEvent]) // Keep last 100 detections

        // Add to live events feed
        const detectionMessage = `Vehicle ${detectionEvent.track_id} detected in Lane ${detectionEvent.lane} (${detectionEvent.class}, ${detectionEvent.speed.toFixed(1)} km/h)`
        setLiveEvents((prev) => [detectionMessage, ...prev.slice(0, 19)]) // Keep last 20 events
        break

      case "count":
        const countEvent = event as CountEvent
        setLaneCounts((prev) => ({
          ...prev,
          [`lane${countEvent.lane}`]: prev[`lane${countEvent.lane}` as keyof typeof prev] + 1,
        }))

        // Add to live events feed
        const countMessage = `Vehicle ${countEvent.track_id} counted in Lane ${countEvent.lane}`
        setLiveEvents((prev) => [countMessage, ...prev.slice(0, 19)])
        break

      case "job_complete":
        setIsProcessing(false)
        const completeMessage = `Job completed! Total vehicles: ${event.summary.total}`
        setLiveEvents((prev) => [completeMessage, ...prev.slice(0, 19)])
        break
    }
  }, [])

  const { isConnected, connectionStatus, connect, disconnect } = useWebSocket({
    jobId: jobId || undefined,
    onEvent: handleWebSocketEvent,
  })

  const handleStartStop = useCallback(async () => {
    if (isProcessing) {
      // Stop processing
      setIsProcessing(false)
      disconnect()
      setJobId(null)
    } else {
      // Start processing - simulate job creation
      const newJobId = `job_${Date.now()}`
      setJobId(newJobId)
      setLaneCounts({ lane1: 0, lane2: 0, lane3: 0 })
      setLiveEvents([])
      setDetections([])

      // Connect to WebSocket
      connect()
      setIsProcessing(true)

      // Add initial event
      setLiveEvents((prev) => ["Processing started...", ...prev])
    }
  }, [isProcessing, connect, disconnect])

  const handleHighlightVehicle = useCallback((trackId: number) => {
    setHighlightedVehicle(trackId)
    // Switch back to dashboard to show highlighted vehicle
    setCurrentView("dashboard")
  }, [])

  useEffect(() => {
    if (jobId && !isConnected && connectionStatus === "disconnected") {
      connect()
    }
  }, [jobId, isConnected, connectionStatus, connect])

  // Added conditional rendering for all views
  if (currentView === "analytics") {
    return (
      <div className="h-screen flex flex-col bg-gray-50">
        <Header isConnected={isConnected} fps={fps} latency={latency} />
        <AnalyticsDashboard detections={detections} onBack={() => setCurrentView("dashboard")} />
      </div>
    )
  }

  if (currentView === "settings") {
    return (
      <div className="h-screen flex flex-col bg-gray-50">
        <Header isConnected={isConnected} fps={fps} latency={latency} />
        <SettingsPanel onBack={() => setCurrentView("dashboard")} />
      </div>
    )
  }

  if (currentView === "vehicle-log") {
    return (
      <div className="h-screen flex flex-col bg-gray-50">
        <Header isConnected={isConnected} fps={fps} latency={latency} />
        <VehicleLog
          detections={detections}
          onHighlightVehicle={handleHighlightVehicle}
          onBack={() => setCurrentView("dashboard")}
        />
      </div>
    )
  }

  if (currentView === "lane-editor") {
    return (
      <div className="h-screen flex flex-col bg-gray-50">
        <Header isConnected={isConnected} fps={fps} latency={latency} />
        <LaneEditor lanes={lanes} onLanesChange={setLanes} onBack={() => setCurrentView("dashboard")} />
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <Header isConnected={isConnected} fps={fps} latency={latency} />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar currentView={currentView} onViewChange={setCurrentView} />

        <main className="flex-1 flex overflow-hidden">
          {/* Video Area - 70% */}
          <div className="flex-1 flex flex-col p-4">
            <VideoPlayer
              isProcessing={isProcessing}
              onProcessingChange={setIsProcessing}
              detections={detections}
              highlightedVehicle={highlightedVehicle}
            />
          </div>

          {/* Control Panel - 30% */}
          <div className="w-80 border-l bg-white p-4 overflow-y-auto">
            <ControlPanel
              laneCounts={laneCounts}
              isProcessing={isProcessing}
              isConnected={isConnected}
              liveEvents={liveEvents}
              onStartStop={handleStartStop}
            />
          </div>
        </main>
      </div>
    </div>
  )
}
