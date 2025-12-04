import React from 'react'
import {
    MousePointer2,
    MoveHorizontal,
    ArrowRightLeft,
    Rotate3D,
    Timer,
    Scissors,
    ArrowUpDown,
    ArrowLeftRight,
    Pen,
    Hand,
    ZoomIn,
    MapPin,
    Type
} from 'lucide-react'
import { useEditorStore } from '../store/editorStore'
import './ToolsPanel.css'

const ToolsPanel = () => {
    const { activeTool, setActiveTool } = useEditorStore()

    const tools = [
        { id: 'selection', key: 'V', icon: MousePointer2, name: 'Selection Tool' },
        { id: 'track-select', key: 'A', icon: MoveHorizontal, name: 'Track Select Forward Tool' },
        { id: 'ripple', key: 'B', icon: ArrowRightLeft, name: 'Ripple Edit Tool' },
        { id: 'rolling', key: 'N', icon: Rotate3D, name: 'Rolling Edit Tool' },
        { id: 'rate-stretch', key: 'X', icon: Timer, name: 'Rate Stretch Tool' },
        { id: 'razor', key: 'C', icon: Scissors, name: 'Razor Tool' },
        { id: 'slip', key: 'Y', icon: ArrowUpDown, name: 'Slip Tool' },
        { id: 'slide', key: 'U', icon: ArrowLeftRight, name: 'Slide Tool' },
        { id: 'pen', key: 'P', icon: Pen, name: 'Pen Tool' },
        { id: 'hand', key: 'H', icon: Hand, name: 'Hand Tool' },
        { id: 'zoom', key: 'Z', icon: ZoomIn, name: 'Zoom Tool' },
        { id: 'marker', key: 'M', icon: MapPin, name: 'Marker Tool' },
        { id: 'text', key: 'T', icon: Type, name: 'Type Tool' }
    ]

    return (
        <div className="tools-panel">
            <div className="tools-grid">
                {tools.map(tool => {
                    const Icon = tool.icon
                    return (
                        <button
                            key={tool.id}
                            className={`tool-button ${activeTool === tool.id ? 'active' : ''}`}
                            onClick={() => setActiveTool(tool.id)}
                            title={`${tool.name} (${tool.key})`}
                        >
                            <Icon size={16} />
                        </button>
                    )
                })}
            </div>
        </div>
    )
}

export default ToolsPanel
