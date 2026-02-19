"use client"

import { useState } from "react"
import { Button } from "./ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { Switch } from "./ui/switch"
import { Slider } from "./ui/slider"
import { Save, RotateCcw } from "lucide-react"

interface SettingsPanelProps {
  onBack: () => void
}

export function SettingsPanel({ onBack }: SettingsPanelProps) {
  const [backendHost, setBackendHost] = useState("localhost:8000")
  const [modelName, setModelName] = useState("yolov5")
  const [minConfidence, setMinConfidence] = useState([0.4])
  const [fps, setFps] = useState([30])
  const [enableOverlays, setEnableOverlays] = useState(true)
  const [enableNotifications, setEnableNotifications] = useState(false)
  const [autoExport, setAutoExport] = useState(false)

  const handleSave = () => {
    // Save settings to localStorage or send to backend
    const settings = {
      backendHost,
      modelName,
      minConfidence: minConfidence[0],
      fps: fps[0],
      enableOverlays,
      enableNotifications,
      autoExport,
    }

    localStorage.setItem("trafficAnalysisSettings", JSON.stringify(settings))

    // Show success message or toast
    alert("Settings saved successfully!")
  }

  const handleReset = () => {
    setBackendHost("localhost:8000")
    setModelName("yolov5")
    setMinConfidence([0.4])
    setFps([30])
    setEnableOverlays(true)
    setEnableNotifications(false)
    setAutoExport(false)
  }

  return (
    <div className="h-full flex flex-col p-4 space-y-4">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Settings</CardTitle>
            <Button variant="outline" onClick={onBack}>
              Back to Dashboard
            </Button>
          </div>
        </CardHeader>
      </Card>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Backend Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Backend Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="backend-host">Backend Host</Label>
              <Input
                id="backend-host"
                value={backendHost}
                onChange={(e) => setBackendHost(e.target.value)}
                placeholder="localhost:8000"
              />
              <p className="text-xs text-muted-foreground">WebSocket and API endpoint host</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="model-name">Detection Model</Label>
              <Select value={modelName} onValueChange={setModelName}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yolov5">YOLOv5</SelectItem>
                  <SelectItem value="yolov8">YOLOv8</SelectItem>
                  <SelectItem value="detectron2">Detectron2</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Minimum Detection Confidence: {minConfidence[0]}</Label>
              <Slider
                value={minConfidence}
                onValueChange={setMinConfidence}
                min={0.1}
                max={1.0}
                step={0.1}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Lower values detect more objects but may include false positives
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Processing Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Processing Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Target FPS: {fps[0]}</Label>
              <Slider value={fps} onValueChange={setFps} min={1} max={60} step={1} className="w-full" />
              <p className="text-xs text-muted-foreground">
                Higher FPS provides smoother tracking but uses more resources
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="enable-overlays">Enable Overlays</Label>
                <p className="text-xs text-muted-foreground">Show bounding boxes and trajectories</p>
              </div>
              <Switch id="enable-overlays" checked={enableOverlays} onCheckedChange={setEnableOverlays} />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="enable-notifications">Enable Notifications</Label>
                <p className="text-xs text-muted-foreground">Browser notifications for events</p>
              </div>
              <Switch
                id="enable-notifications"
                checked={enableNotifications}
                onCheckedChange={setEnableNotifications}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="auto-export">Auto Export</Label>
                <p className="text-xs text-muted-foreground">Automatically export data when job completes</p>
              </div>
              <Switch id="auto-export" checked={autoExport} onCheckedChange={setAutoExport} />
            </div>
          </CardContent>
        </Card>

        {/* Display Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Display Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Lane Colors</Label>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-blue-500 rounded" />
                  <span className="text-sm">Lane 1</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-green-500 rounded" />
                  <span className="text-sm">Lane 2</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-amber-500 rounded" />
                  <span className="text-sm">Lane 3</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Theme</Label>
              <Select defaultValue="light">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Export Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Export Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Default Export Format</Label>
              <Select defaultValue="csv">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                  <SelectItem value="xlsx">Excel</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Video Export Quality</Label>
              <Select defaultValue="high">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low (720p)</SelectItem>
                  <SelectItem value="medium">Medium (1080p)</SelectItem>
                  <SelectItem value="high">High (1440p)</SelectItem>
                  <SelectItem value="ultra">Ultra (4K)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Include in Export</Label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Switch id="export-metadata" defaultChecked />
                  <Label htmlFor="export-metadata" className="text-sm">
                    Vehicle metadata
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="export-trajectories" defaultChecked />
                  <Label htmlFor="export-trajectories" className="text-sm">
                    Vehicle trajectories
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="export-timestamps" defaultChecked />
                  <Label htmlFor="export-timestamps" className="text-sm">
                    Detailed timestamps
                  </Label>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Buttons */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={handleReset}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset to Defaults
            </Button>
            <Button onClick={handleSave}>
              <Save className="w-4 h-4 mr-2" />
              Save Settings
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
