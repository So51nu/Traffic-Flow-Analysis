"use client"

import { useState, useMemo, useCallback } from "react"
import { Button } from "./ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { Badge } from "./ui/badge"
import { Label } from "./ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { Slider } from "./ui/slider"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { Download, Play, Pause, SkipBack, SkipForward, Calendar, TrendingUp, PieChartIcon } from "lucide-react"
import type { DetectionEvent } from "@/hooks/use-websocket"

interface AnalyticsDashboardProps {
  detections: DetectionEvent[]
  onBack: () => void
}

interface TimelineData {
  timestamp: number
  lane1Count: number
  lane2Count: number
  lane3Count: number
  totalCount: number
  avgSpeed: number
}

interface VehicleTypeData {
  type: string
  count: number
  percentage: number
}

const COLORS = ["#3B82F6", "#22C55E", "#F59E0B", "#EF4444", "#8B5CF6"]

export function AnalyticsDashboard({ detections, onBack }: AnalyticsDashboardProps) {
  const [timeRange, setTimeRange] = useState<string>("all")
  const [selectedMetric, setSelectedMetric] = useState<string>("counts")
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const [currentTimeIndex, setCurrentTimeIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  // Process detections into timeline data
  const timelineData = useMemo(() => {
    if (detections.length === 0) return []

    // Group detections by time intervals (e.g., every 10 seconds)
    const interval = 10 // seconds
    const dataMap = new Map<
      number,
      {
        lane1: Set<number>
        lane2: Set<number>
        lane3: Set<number>
        speeds: number[]
      }
    >()

    detections.forEach((detection) => {
      const timeSlot = Math.floor(detection.timestamp / interval) * interval

      if (!dataMap.has(timeSlot)) {
        dataMap.set(timeSlot, {
          lane1: new Set(),
          lane2: new Set(),
          lane3: new Set(),
          speeds: [],
        })
      }

      const slot = dataMap.get(timeSlot)!
      slot.speeds.push(detection.speed)

      switch (detection.lane) {
        case 1:
          slot.lane1.add(detection.track_id)
          break
        case 2:
          slot.lane2.add(detection.track_id)
          break
        case 3:
          slot.lane3.add(detection.track_id)
          break
      }
    })

    return Array.from(dataMap.entries())
      .map(([timestamp, data]) => ({
        timestamp,
        lane1Count: data.lane1.size,
        lane2Count: data.lane2.size,
        lane3Count: data.lane3.size,
        totalCount: data.lane1.size + data.lane2.size + data.lane3.size,
        avgSpeed: data.speeds.length > 0 ? data.speeds.reduce((sum, speed) => sum + speed, 0) / data.speeds.length : 0,
      }))
      .sort((a, b) => a.timestamp - b.timestamp)
  }, [detections])

  // Process vehicle type distribution
  const vehicleTypeData = useMemo(() => {
    const typeMap = new Map<string, Set<number>>()

    detections.forEach((detection) => {
      if (!typeMap.has(detection.class)) {
        typeMap.set(detection.class, new Set())
      }
      typeMap.get(detection.class)!.add(detection.track_id)
    })

    const total = Array.from(typeMap.values()).reduce((sum, set) => sum + set.size, 0)

    return Array.from(typeMap.entries()).map(([type, trackIds]) => ({
      type,
      count: trackIds.size,
      percentage: total > 0 ? (trackIds.size / total) * 100 : 0,
    }))
  }, [detections])

  // Lane distribution data
  const laneDistribution = useMemo(() => {
    const laneMap = new Map<number, Set<number>>()

    detections.forEach((detection) => {
      if (!laneMap.has(detection.lane)) {
        laneMap.set(detection.lane, new Set())
      }
      laneMap.get(detection.lane)!.add(detection.track_id)
    })

    return Array.from(laneMap.entries()).map(([lane, trackIds]) => ({
      lane: `Lane ${lane}`,
      count: trackIds.size,
      color: lane === 1 ? "#3B82F6" : lane === 2 ? "#22C55E" : "#F59E0B",
    }))
  }, [detections])

  // Summary statistics
  const summaryStats = useMemo(() => {
    const uniqueVehicles = new Set(detections.map((d) => d.track_id)).size
    const avgSpeed = detections.length > 0 ? detections.reduce((sum, d) => sum + d.speed, 0) / detections.length : 0
    const maxSpeed = detections.length > 0 ? Math.max(...detections.map((d) => d.speed)) : 0
    const timeSpan =
      detections.length > 0
        ? Math.max(...detections.map((d) => d.timestamp)) - Math.min(...detections.map((d) => d.timestamp))
        : 0

    return {
      totalVehicles: uniqueVehicles,
      avgSpeed: avgSpeed,
      maxSpeed: maxSpeed,
      timeSpan: timeSpan,
      detectionRate: timeSpan > 0 ? uniqueVehicles / (timeSpan / 60) : 0, // vehicles per minute
    }
  }, [detections])

  const formatTime = useCallback((timestamp: number) => {
    const date = new Date(timestamp * 1000)
    return date.toLocaleTimeString()
  }, [])

  const exportAnalyticsReport = useCallback(() => {
    const report = {
      summary: summaryStats,
      timeline: timelineData,
      vehicleTypes: vehicleTypeData,
      laneDistribution: laneDistribution,
      generatedAt: new Date().toISOString(),
    }

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `traffic-analytics-${new Date().toISOString().split("T")[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [summaryStats, timelineData, vehicleTypeData, laneDistribution])

  const exportChartData = useCallback(() => {
    const csvData = timelineData.map((item) => ({
      timestamp: formatTime(item.timestamp),
      lane1_count: item.lane1Count,
      lane2_count: item.lane2Count,
      lane3_count: item.lane3Count,
      total_count: item.totalCount,
      avg_speed: item.avgSpeed.toFixed(1),
    }))

    const headers = Object.keys(csvData[0] || {})
    const csvContent = [
      headers.join(","),
      ...csvData.map((row) => headers.map((header) => row[header as keyof typeof row]).join(",")),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `traffic-timeline-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [timelineData, formatTime])

  return (
    <div className="h-full flex flex-col p-4 space-y-4">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Traffic Analytics & Replay</CardTitle>
            <div className="flex items-center space-x-2">
              <Badge variant="secondary">{summaryStats.totalVehicles} vehicles analyzed</Badge>
              <Button variant="outline" onClick={onBack}>
                Back to Dashboard
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="flex flex-1 space-x-4 overflow-hidden">
        {/* Main Analytics Area */}
        <div className="flex-1 flex flex-col space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-4 w-4 text-blue-500" />
                  <div>
                    <p className="text-2xl font-bold">{summaryStats.totalVehicles}</p>
                    <p className="text-xs text-muted-foreground">Total Vehicles</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  <div>
                    <p className="text-2xl font-bold">{summaryStats.avgSpeed.toFixed(1)}</p>
                    <p className="text-xs text-muted-foreground">Avg Speed (km/h)</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-4 w-4 text-amber-500" />
                  <div>
                    <p className="text-2xl font-bold">{summaryStats.maxSpeed.toFixed(1)}</p>
                    <p className="text-xs text-muted-foreground">Max Speed (km/h)</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-purple-500" />
                  <div>
                    <p className="text-2xl font-bold">{summaryStats.detectionRate.toFixed(1)}</p>
                    <p className="text-xs text-muted-foreground">Vehicles/min</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Chart */}
          <Card className="flex-1">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Traffic Flow Over Time</CardTitle>
                <div className="flex items-center space-x-2">
                  <Select value={selectedMetric} onValueChange={setSelectedMetric}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="counts">Vehicle Counts</SelectItem>
                      <SelectItem value="speed">Average Speed</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button size="sm" variant="outline" onClick={exportChartData}>
                    <Download className="w-4 h-4 mr-1" />
                    Export
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                {selectedMetric === "counts" ? (
                  <BarChart data={timelineData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="timestamp" tickFormatter={formatTime} interval="preserveStartEnd" />
                    <YAxis />
                    <Tooltip
                      labelFormatter={(value) => `Time: ${formatTime(Number(value))}`}
                      formatter={(value, name) => [value, name.replace("Count", " Count")]}
                    />
                    <Bar dataKey="lane1Count" fill="#3B82F6" name="Lane 1" />
                    <Bar dataKey="lane2Count" fill="#22C55E" name="Lane 2" />
                    <Bar dataKey="lane3Count" fill="#F59E0B" name="Lane 3" />
                  </BarChart>
                ) : (
                  <LineChart data={timelineData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="timestamp" tickFormatter={formatTime} interval="preserveStartEnd" />
                    <YAxis />
                    <Tooltip
                      labelFormatter={(value) => `Time: ${formatTime(Number(value))}`}
                      formatter={(value) => [`${Number(value).toFixed(1)} km/h`, "Average Speed"]}
                    />
                    <Line type="monotone" dataKey="avgSpeed" stroke="#8884d8" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Timeline Scrubber */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Timeline Control</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <Button size="sm" variant="outline">
                    <SkipBack className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setIsPlaying(!isPlaying)}>
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </Button>
                  <Button size="sm" variant="outline">
                    <SkipForward className="w-4 h-4" />
                  </Button>

                  <div className="flex-1">
                    <Slider
                      value={[currentTimeIndex]}
                      onValueChange={([value]) => setCurrentTimeIndex(value)}
                      max={timelineData.length - 1}
                      step={1}
                      className="w-full"
                    />
                  </div>

                  <div className="text-sm text-gray-500 min-w-[100px]">
                    {timelineData[currentTimeIndex] ? formatTime(timelineData[currentTimeIndex].timestamp) : "--:--:--"}
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <Label className="text-sm">Playback Speed:</Label>
                  <Select value={playbackSpeed.toString()} onValueChange={(value) => setPlaybackSpeed(Number(value))}>
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0.25">0.25x</SelectItem>
                      <SelectItem value="0.5">0.5x</SelectItem>
                      <SelectItem value="1">1x</SelectItem>
                      <SelectItem value="2">2x</SelectItem>
                      <SelectItem value="4">4x</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Side Panel */}
        <div className="w-80 space-y-4">
          {/* Vehicle Type Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <PieChartIcon className="w-4 h-4 mr-2" />
                Vehicle Types
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={vehicleTypeData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                    label={({ type, percentage }) => `${type} (${percentage.toFixed(1)}%)`}
                  >
                    {vehicleTypeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} vehicles`, "Count"]} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Lane Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Lane Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {laneDistribution.map((lane) => (
                  <div key={lane.lane} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: lane.color }} />
                      <span className="text-sm">{lane.lane}</span>
                    </div>
                    <div className="text-sm font-medium">{lane.count} vehicles</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Export Options */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Export Options</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button onClick={exportAnalyticsReport} className="w-full bg-transparent" variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Full Analytics Report
              </Button>
              <Button onClick={exportChartData} className="w-full bg-transparent" variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Timeline Data (CSV)
              </Button>
              <Button className="w-full bg-transparent" variant="outline" disabled>
                <Download className="w-4 h-4 mr-2" />
                Processed Video
              </Button>
            </CardContent>
          </Card>

          {/* Current Analysis */}
          {timelineData[currentTimeIndex] && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Current Timepoint</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Time:</span>
                    <span>{formatTime(timelineData[currentTimeIndex].timestamp)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Vehicles:</span>
                    <span>{timelineData[currentTimeIndex].totalCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Lane 1:</span>
                    <span>{timelineData[currentTimeIndex].lane1Count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Lane 2:</span>
                    <span>{timelineData[currentTimeIndex].lane2Count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Lane 3:</span>
                    <span>{timelineData[currentTimeIndex].lane3Count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Avg Speed:</span>
                    <span>{timelineData[currentTimeIndex].avgSpeed.toFixed(1)} km/h</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
