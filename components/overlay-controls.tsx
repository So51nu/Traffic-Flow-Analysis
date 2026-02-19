"use client"

import { Button } from "./ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { Switch } from "./ui/switch"
import { Label } from "./ui/label"
import { Slider } from "./ui/slider"
import { Settings2 } from "lucide-react"
import { useState } from "react"
import type { OverlaySettings } from "@/hooks/use-canvas-overlay"

interface OverlayControlsProps {
  settings: OverlaySettings
  onSettingsChange: (settings: Partial<OverlaySettings>) => void
}

export function OverlayControls({ settings, onSettingsChange }: OverlayControlsProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <Card className="absolute top-4 right-4 w-64 bg-white/95 backdrop-blur-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Overlay Controls</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => setIsExpanded(!isExpanded)} className="h-6 w-6 p-0">
            <Settings2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="space-y-3 pt-0">
          <div className="flex items-center justify-between">
            <Label htmlFor="bounding-boxes" className="text-xs">
              Bounding Boxes
            </Label>
            <Switch
              id="bounding-boxes"
              checked={settings.showBoundingBoxes}
              onCheckedChange={(checked) => onSettingsChange({ showBoundingBoxes: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="trajectories" className="text-xs">
              Trajectories
            </Label>
            <Switch
              id="trajectories"
              checked={settings.showTrajectories}
              onCheckedChange={(checked) => onSettingsChange({ showTrajectories: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="vehicle-ids" className="text-xs">
              Vehicle IDs
            </Label>
            <Switch
              id="vehicle-ids"
              checked={settings.showVehicleIds}
              onCheckedChange={(checked) => onSettingsChange({ showVehicleIds: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="lane-labels" className="text-xs">
              Lane Labels
            </Label>
            <Switch
              id="lane-labels"
              checked={settings.showLaneLabels}
              onCheckedChange={(checked) => onSettingsChange({ showLaneLabels: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="counting-lines" className="text-xs">
              Counting Lines
            </Label>
            <Switch
              id="counting-lines"
              checked={settings.showCountingLines}
              onCheckedChange={(checked) => onSettingsChange({ showCountingLines: checked })}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Trajectory Length: {settings.trajectoryLength}</Label>
            <Slider
              value={[settings.trajectoryLength]}
              onValueChange={([value]) => onSettingsChange({ trajectoryLength: value })}
              min={5}
              max={50}
              step={5}
              className="w-full"
            />
          </div>
        </CardContent>
      )}
    </Card>
  )
}
