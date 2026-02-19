"use client"

import { useState, useMemo, useCallback } from "react"
import { Button } from "./ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { Badge } from "./ui/badge"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { Search, Download, Eye, ArrowUpDown } from "lucide-react"
import type { DetectionEvent } from "@/hooks/use-websocket"

interface VehicleRecord {
  trackId: number
  lane: number
  firstFrame: number
  lastFrame: number
  frameCount: number
  firstTimestamp: number
  lastTimestamp: number
  avgSpeed: number
  vehicleClass: string
  detections: DetectionEvent[]
}

interface VehicleLogProps {
  detections: DetectionEvent[]
  onHighlightVehicle: (trackId: number) => void
  onBack: () => void
}

export function VehicleLog({ detections, onHighlightVehicle, onBack }: VehicleLogProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedLane, setSelectedLane] = useState<string>("all")
  const [selectedClass, setSelectedClass] = useState<string>("all")
  const [sortField, setSortField] = useState<keyof VehicleRecord>("trackId")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [selectedVehicle, setSelectedVehicle] = useState<number | null>(null)

  // Process detections into vehicle records
  const vehicleRecords = useMemo(() => {
    const recordMap = new Map<number, VehicleRecord>()

    detections.forEach((detection) => {
      const existing = recordMap.get(detection.track_id)

      if (existing) {
        existing.lastFrame = detection.frame
        existing.lastTimestamp = detection.timestamp
        existing.frameCount = existing.lastFrame - existing.firstFrame + 1
        existing.detections.push(detection)

        // Update average speed
        const speeds = existing.detections.map((d) => d.speed)
        existing.avgSpeed = speeds.reduce((sum, speed) => sum + speed, 0) / speeds.length
      } else {
        recordMap.set(detection.track_id, {
          trackId: detection.track_id,
          lane: detection.lane,
          firstFrame: detection.frame,
          lastFrame: detection.frame,
          frameCount: 1,
          firstTimestamp: detection.timestamp,
          lastTimestamp: detection.timestamp,
          avgSpeed: detection.speed,
          vehicleClass: detection.class,
          detections: [detection],
        })
      }
    })

    return Array.from(recordMap.values())
  }, [detections])

  // Filter and sort records
  const filteredRecords = useMemo(() => {
    let filtered = vehicleRecords

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (record) =>
          record.trackId.toString().includes(searchTerm) ||
          record.vehicleClass.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Lane filter
    if (selectedLane !== "all") {
      filtered = filtered.filter((record) => record.lane === Number.parseInt(selectedLane))
    }

    // Class filter
    if (selectedClass !== "all") {
      filtered = filtered.filter((record) => record.vehicleClass === selectedClass)
    }

    // Sort
    filtered.sort((a, b) => {
      const aValue = a[sortField]
      const bValue = b[sortField]

      if (typeof aValue === "number" && typeof bValue === "number") {
        return sortDirection === "asc" ? aValue - bValue : bValue - aValue
      }

      const aStr = String(aValue)
      const bStr = String(bValue)
      return sortDirection === "asc" ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr)
    })

    return filtered
  }, [vehicleRecords, searchTerm, selectedLane, selectedClass, sortField, sortDirection])

  const handleSort = useCallback(
    (field: keyof VehicleRecord) => {
      if (sortField === field) {
        setSortDirection(sortDirection === "asc" ? "desc" : "asc")
      } else {
        setSortField(field)
        setSortDirection("asc")
      }
    },
    [sortField, sortDirection],
  )

  const formatTime = useCallback((timestamp: number) => {
    const date = new Date(timestamp * 1000)
    return date.toLocaleTimeString()
  }, [])

  const formatDuration = useCallback((start: number, end: number) => {
    const duration = end - start
    return `${duration.toFixed(1)}s`
  }, [])

  const exportCSV = useCallback(() => {
    const headers = [
      "vehicle_id",
      "lane_number",
      "first_frame",
      "last_frame",
      "frame_count",
      "first_timestamp",
      "last_timestamp",
      "avg_speed_kmph",
      "vehicle_class",
    ]

    const csvData = filteredRecords.map((record) => [
      record.trackId,
      record.lane,
      record.firstFrame,
      record.lastFrame,
      record.frameCount,
      record.firstTimestamp,
      record.lastTimestamp,
      record.avgSpeed.toFixed(1),
      record.vehicleClass,
    ])

    const csvContent = [headers, ...csvData].map((row) => row.join(",")).join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `vehicle-log-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [filteredRecords])

  const exportFilteredCSV = useCallback(() => {
    if (selectedVehicle) {
      const vehicle = vehicleRecords.find((r) => r.trackId === selectedVehicle)
      if (vehicle) {
        const headers = [
          "vehicle_id",
          "lane_number",
          "first_frame",
          "last_frame",
          "frame_count",
          "first_timestamp",
          "last_timestamp",
          "avg_speed_kmph",
          "vehicle_class",
        ]

        const csvData = [
          [
            vehicle.trackId,
            vehicle.lane,
            vehicle.firstFrame,
            vehicle.lastFrame,
            vehicle.frameCount,
            vehicle.firstTimestamp,
            vehicle.lastTimestamp,
            vehicle.avgSpeed.toFixed(1),
            vehicle.vehicleClass,
          ],
        ]

        const csvContent = [headers, ...csvData].map((row) => row.join(",")).join("\n")

        const blob = new Blob([csvContent], { type: "text/csv" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `vehicle-${selectedVehicle}-log.csv`
        a.click()
        URL.revokeObjectURL(url)
      }
    }
  }, [selectedVehicle, vehicleRecords])

  const uniqueClasses = useMemo(() => {
    return Array.from(new Set(vehicleRecords.map((r) => r.vehicleClass)))
  }, [vehicleRecords])

  return (
    <div className="h-full flex flex-col p-4 space-y-4">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Vehicle Tracking Log</CardTitle>
            <div className="flex items-center space-x-2">
              <Badge variant="secondary">{filteredRecords.length} vehicles</Badge>
              <Button variant="outline" onClick={onBack}>
                Back to Dashboard
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="flex flex-1 space-x-4 overflow-hidden">
        {/* Main Table Area */}
        <div className="flex-1 flex flex-col space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="search">Search</Label>
                  <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="search"
                      placeholder="Vehicle ID or class..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lane-filter">Lane</Label>
                  <Select value={selectedLane} onValueChange={setSelectedLane}>
                    <SelectTrigger>
                      <SelectValue placeholder="All lanes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Lanes</SelectItem>
                      <SelectItem value="1">Lane 1</SelectItem>
                      <SelectItem value="2">Lane 2</SelectItem>
                      <SelectItem value="3">Lane 3</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="class-filter">Vehicle Class</Label>
                  <Select value={selectedClass} onValueChange={setSelectedClass}>
                    <SelectTrigger>
                      <SelectValue placeholder="All classes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Classes</SelectItem>
                      {uniqueClasses.map((cls) => (
                        <SelectItem key={cls} value={cls}>
                          {cls}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Actions</Label>
                  <div className="flex space-x-2">
                    <Button onClick={exportCSV} size="sm" variant="outline">
                      <Download className="w-4 h-4 mr-1" />
                      Export All
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Vehicle Table */}
          <Card className="flex-1 overflow-hidden">
            <CardContent className="p-0 h-full">
              <div className="overflow-auto h-full">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        <Button variant="ghost" size="sm" onClick={() => handleSort("trackId")}>
                          Vehicle ID
                          <ArrowUpDown className="ml-1 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead>
                        <Button variant="ghost" size="sm" onClick={() => handleSort("lane")}>
                          Lane
                          <ArrowUpDown className="ml-1 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead>
                        <Button variant="ghost" size="sm" onClick={() => handleSort("vehicleClass")}>
                          Class
                          <ArrowUpDown className="ml-1 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead>
                        <Button variant="ghost" size="sm" onClick={() => handleSort("frameCount")}>
                          Frames
                          <ArrowUpDown className="ml-1 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead>
                        <Button variant="ghost" size="sm" onClick={() => handleSort("avgSpeed")}>
                          Avg Speed
                          <ArrowUpDown className="ml-1 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>First Seen</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRecords.map((record) => (
                      <TableRow key={record.trackId} className={selectedVehicle === record.trackId ? "bg-blue-50" : ""}>
                        <TableCell className="font-medium">{record.trackId}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              record.lane === 1
                                ? "border-blue-500 text-blue-700"
                                : record.lane === 2
                                  ? "border-green-500 text-green-700"
                                  : "border-amber-500 text-amber-700"
                            }
                          >
                            Lane {record.lane}
                          </Badge>
                        </TableCell>
                        <TableCell>{record.vehicleClass}</TableCell>
                        <TableCell>{record.frameCount}</TableCell>
                        <TableCell>{record.avgSpeed.toFixed(1)} km/h</TableCell>
                        <TableCell>{formatDuration(record.firstTimestamp, record.lastTimestamp)}</TableCell>
                        <TableCell>{formatTime(record.firstTimestamp)}</TableCell>
                        <TableCell>
                          <div className="flex space-x-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedVehicle(record.trackId)
                                onHighlightVehicle(record.trackId)
                              }}
                            >
                              <Eye className="w-3 h-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Vehicle Details Panel */}
        {selectedVehicle && (
          <div className="w-80 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Vehicle Details</CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const vehicle = vehicleRecords.find((r) => r.trackId === selectedVehicle)
                  if (!vehicle) return null

                  return (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <Label className="text-xs text-gray-500">Vehicle ID</Label>
                          <div className="font-medium">{vehicle.trackId}</div>
                        </div>
                        <div>
                          <Label className="text-xs text-gray-500">Lane</Label>
                          <div className="font-medium">Lane {vehicle.lane}</div>
                        </div>
                        <div>
                          <Label className="text-xs text-gray-500">Class</Label>
                          <div className="font-medium">{vehicle.vehicleClass}</div>
                        </div>
                        <div>
                          <Label className="text-xs text-gray-500">Avg Speed</Label>
                          <div className="font-medium">{vehicle.avgSpeed.toFixed(1)} km/h</div>
                        </div>
                        <div>
                          <Label className="text-xs text-gray-500">Frame Range</Label>
                          <div className="font-medium">
                            {vehicle.firstFrame} - {vehicle.lastFrame}
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs text-gray-500">Total Frames</Label>
                          <div className="font-medium">{vehicle.frameCount}</div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs text-gray-500">Timeline</Label>
                        <div className="text-sm">
                          <div>First: {formatTime(vehicle.firstTimestamp)}</div>
                          <div>Last: {formatTime(vehicle.lastTimestamp)}</div>
                          <div>Duration: {formatDuration(vehicle.firstTimestamp, vehicle.lastTimestamp)}</div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs text-gray-500">Detection History</Label>
                        <div className="max-h-32 overflow-y-auto text-xs space-y-1">
                          {vehicle.detections.slice(-10).map((detection, index) => (
                            <div key={index} className="p-2 bg-gray-50 rounded">
                              Frame {detection.frame}: {detection.speed.toFixed(1)} km/h (conf:{" "}
                              {(detection.conf * 100).toFixed(0)}%)
                            </div>
                          ))}
                        </div>
                      </div>

                      <Button onClick={exportFilteredCSV} size="sm" className="w-full">
                        <Download className="w-4 h-4 mr-2" />
                        Export Vehicle Data
                      </Button>
                    </div>
                  )
                })()}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
