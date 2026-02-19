"use client"

import { Button } from "./ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { Badge } from "./ui/badge"
import { Play, Square, Download, FileText } from "lucide-react"

interface ControlPanelProps {
  laneCounts: { lane1: number; lane2: number; lane3: number }
  isProcessing: boolean
  isConnected: boolean
  liveEvents: string[]
  onStartStop: () => void
}

export function ControlPanel({ laneCounts, isProcessing, isConnected, liveEvents, onStartStop }: ControlPanelProps) {
  const totalVehicles = laneCounts.lane1 + laneCounts.lane2 + laneCounts.lane3

  return (
    <div className="space-y-4">
      {/* Processing Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Controls</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button onClick={onStartStop} className="w-full" variant={isProcessing ? "destructive" : "default"}>
            {isProcessing ? (
              <>
                <Square className="w-4 h-4 mr-2" />
                Stop Processing
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Start Processing
              </>
            )}
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" disabled={!isProcessing}>
              <Download className="w-4 h-4 mr-1" />
              CSV
            </Button>
            <Button variant="outline" size="sm" disabled={!isProcessing}>
              <FileText className="w-4 h-4 mr-1" />
              Video
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Lane Counters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Vehicle Counts</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{laneCounts.lane1}</div>
              <div className="text-sm text-gray-500">Lane 1</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{laneCounts.lane2}</div>
              <div className="text-sm text-gray-500">Lane 2</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-amber-600">{laneCounts.lane3}</div>
              <div className="text-sm text-gray-500">Lane 3</div>
            </div>
          </div>

          <div className="pt-2 border-t">
            <div className="text-center">
              <div className="text-xl font-semibold">{totalVehicles}</div>
              <div className="text-sm text-gray-500">Total Vehicles</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Live Events Feed */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Live Events</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {liveEvents.length === 0 ? (
              <div className="text-sm text-gray-500 italic">No events yet. Start processing to see live updates.</div>
            ) : (
              liveEvents.map((event, index) => (
                <div key={index} className="text-sm p-2 bg-gray-50 rounded border-l-2 border-blue-500">
                  {event}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm">Processing:</span>
              <Badge variant={isProcessing ? "default" : "secondary"}>{isProcessing ? "Active" : "Stopped"}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Connection:</span>
              <Badge variant={isConnected ? "default" : "secondary"}>{isConnected ? "Connected" : "Offline"}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
