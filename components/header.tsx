import { Badge } from "./ui/badge"
import { Wifi, WifiOff } from "lucide-react"

interface HeaderProps {
  isConnected: boolean
  fps: number
  latency: number
}

export function Header({ isConnected, fps, latency }: HeaderProps) {
  return (
    <header className="bg-white border-b px-6 py-3 flex items-center justify-between">
      <div className="flex items-center space-x-4">
        <h1 className="text-xl font-semibold">Traffic Flow Analysis</h1>
        <Badge variant={isConnected ? "default" : "destructive"} className="flex items-center gap-1">
          {isConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
          {isConnected ? "Connected" : "Disconnected"}
        </Badge>
      </div>

      <div className="flex items-center space-x-4 text-sm text-gray-600">
        <span>FPS: {fps}</span>
        <span>Latency: {latency}ms</span>
      </div>
    </header>
  )
}
