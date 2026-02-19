"use client"

import { useEffect, useRef, useState, useCallback } from "react"

export interface DetectionEvent {
  type: "detection"
  frame: number
  timestamp: number
  track_id: number
  class: string
  conf: number
  bbox: [number, number, number, number]
  lane: number
  speed: number
}

export interface CountEvent {
  type: "count"
  lane: number
  track_id: number
  frame: number
  timestamp: number
}

export interface JobStatusEvent {
  type: "job_status"
  status: "running" | "stopped" | "complete"
  fps: number
  latency_ms: number
}

export interface JobCompleteEvent {
  type: "job_complete"
  summary: {
    lane_counts: [number, number, number]
    total: number
  }
}

export type WebSocketEvent = DetectionEvent | CountEvent | JobStatusEvent | JobCompleteEvent

export interface UseWebSocketOptions {
  url?: string
  jobId?: string
  onEvent?: (event: WebSocketEvent) => void
  reconnectInterval?: number
  maxReconnectAttempts?: number
}

export function useWebSocket({
  url = "ws://localhost:8000",
  jobId,
  onEvent,
  reconnectInterval = 3000,
  maxReconnectAttempts = 5,
}: UseWebSocketOptions = {}) {
  const [isConnected, setIsConnected] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<"connecting" | "connected" | "disconnected" | "error">(
    "disconnected",
  )
  const [lastError, setLastError] = useState<string | null>(null)

  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const eventBufferRef = useRef<WebSocketEvent[]>([])

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return
    }

    const wsUrl = jobId ? `${url}/ws/jobs/${jobId}` : `${url}/ws`
    setConnectionStatus("connecting")
    setLastError(null)

    try {
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setIsConnected(true)
        setConnectionStatus("connected")
        reconnectAttemptsRef.current = 0
        console.log("WebSocket connected")
      }

      ws.onmessage = (event) => {
        try {
          const data: WebSocketEvent = JSON.parse(event.data)

          // Buffer events for potential replay
          eventBufferRef.current.push(data)
          if (eventBufferRef.current.length > 1000) {
            eventBufferRef.current = eventBufferRef.current.slice(-500)
          }

          onEvent?.(data)
        } catch (error) {
          console.error("Failed to parse WebSocket message:", error)
        }
      }

      ws.onclose = (event) => {
        setIsConnected(false)
        setConnectionStatus("disconnected")
        console.log("WebSocket disconnected:", event.code, event.reason)

        // Attempt reconnection if not a clean close
        if (event.code !== 1000 && reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current++
          reconnectTimeoutRef.current = setTimeout(
            () => {
              console.log(`Reconnection attempt ${reconnectAttemptsRef.current}/${maxReconnectAttempts}`)
              connect()
            },
            reconnectInterval * Math.pow(1.5, reconnectAttemptsRef.current - 1),
          )
        }
      }

      ws.onerror = (error) => {
        setConnectionStatus("error")
        setLastError("WebSocket connection error")
        console.error("WebSocket error:", error)
      }
    } catch (error) {
      setConnectionStatus("error")
      setLastError("Failed to create WebSocket connection")
      console.error("Failed to create WebSocket:", error)
    }
  }, [url, jobId, onEvent, reconnectInterval, maxReconnectAttempts])

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }

    if (wsRef.current) {
      wsRef.current.close(1000, "Manual disconnect")
      wsRef.current = null
    }

    setIsConnected(false)
    setConnectionStatus("disconnected")
    reconnectAttemptsRef.current = 0
  }, [])

  const sendMessage = useCallback((message: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
      return true
    }
    return false
  }, [])

  const getEventBuffer = useCallback(() => {
    return [...eventBufferRef.current]
  }, [])

  useEffect(() => {
    return () => {
      disconnect()
    }
  }, [disconnect])

  return {
    isConnected,
    connectionStatus,
    lastError,
    connect,
    disconnect,
    sendMessage,
    getEventBuffer,
  }
}
