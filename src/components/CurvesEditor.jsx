import React, { useRef, useState, useEffect } from 'react'
import { RotateCcw, Plus, Minus } from 'lucide-react'
import './CurvesEditor.css'

const CurvesEditor = ({ curves, onChange }) => {
    const canvasRef = useRef(null)
    const [activeChannel, setActiveChannel] = useState('master')
    const [points, setPoints] = useState(curves[activeChannel] || getDefaultCurve())
    const [selectedPoint, setSelectedPoint] = useState(null)
    const [isDragging, setIsDragging] = useState(false)

    const CANVAS_SIZE = 300
    const GRID_LINES = 4
    const POINT_RADIUS = 6

    // Default linear curve (identity)
    function getDefaultCurve() {
        return [
            { x: 0, y: 0 },
            { x: 1, y: 1 }
        ]
    }

    // Preset curves
    const presets = {
        linear: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
        'S-Curve': [
            { x: 0, y: 0 },
            { x: 0.25, y: 0.2 },
            { x: 0.75, y: 0.8 },
            { x: 1, y: 1 }
        ],
        'Film Contrast': [
            { x: 0, y: 0.05 },
            { x: 0.5, y: 0.5 },
            { x: 1, y: 0.95 }
        ],
        'Lifted Blacks': [
            { x: 0, y: 0.1 },
            { x: 1, y: 1 }
        ],
        'Crushed Blacks': [
            { x: 0, y: 0 },
            { x: 0.1, y: 0 },
            { x: 1, y: 1 }
        ]
    }

    // Update points when active channel changes
    useEffect(() => {
        setPoints(curves[activeChannel] || getDefaultCurve())
    }, [activeChannel, curves])

    // Draw curve on canvas
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return

        const ctx = canvas.getContext('2d')
        const dpr = window.devicePixelRatio || 1

        canvas.width = CANVAS_SIZE * dpr
        canvas.height = CANVAS_SIZE * dpr
        canvas.style.width = `${CANVAS_SIZE}px`
        canvas.style.height = `${CANVAS_SIZE}px`

        ctx.scale(dpr, dpr)

        // Clear
        ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

        // Draw grid
        ctx.strokeStyle = '#333'
        ctx.lineWidth = 1
        for (let i = 0; i <= GRID_LINES; i++) {
            const pos = (i / GRID_LINES) * CANVAS_SIZE

            // Vertical lines
            ctx.beginPath()
            ctx.moveTo(pos, 0)
            ctx.lineTo(pos, CANVAS_SIZE)
            ctx.stroke()

            // Horizontal lines
            ctx.beginPath()
            ctx.moveTo(0, pos)
            ctx.lineTo(CANVAS_SIZE, pos)
            ctx.stroke()
        }

        // Draw diagonal reference line
        ctx.strokeStyle = '#555'
        ctx.setLineDash([5, 5])
        ctx.beginPath()
        ctx.moveTo(0, CANVAS_SIZE)
        ctx.lineTo(CANVAS_SIZE, 0)
        ctx.stroke()
        ctx.setLineDash([])

        // Draw curve using Catmull-Rom spline
        ctx.strokeStyle = getChannelColor(activeChannel)
        ctx.lineWidth = 2
        ctx.beginPath()

        const resolution = 100
        for (let i = 0; i <= resolution; i++) {
            const t = i / resolution
            const y = evaluateCurve(points, t)
            const x = t * CANVAS_SIZE
            const py = (1 - y) * CANVAS_SIZE

            if (i === 0) {
                ctx.moveTo(x, py)
            } else {
                ctx.lineTo(x, py)
            }
        }
        ctx.stroke()

        // Draw control points
        points.forEach((point, index) => {
            const px = point.x * CANVAS_SIZE
            const py = (1 - point.y) * CANVAS_SIZE

            ctx.fillStyle = selectedPoint === index ? '#14b8a6' : '#888'
            ctx.strokeStyle = '#fff'
            ctx.lineWidth = 2

            ctx.beginPath()
            ctx.arc(px, py, POINT_RADIUS, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()
        })
    }, [points, activeChannel, selectedPoint])

    // Evaluate curve at position t using linear interpolation
    function evaluateCurve(pts, t) {
        if (pts.length === 0) return t
        if (pts.length === 1) return pts[0].y

        // Find surrounding points
        let p0 = pts[0]
        let p1 = pts[pts.length - 1]

        for (let i = 0; i < pts.length - 1; i++) {
            if (t >= pts[i].x && t <= pts[i + 1].x) {
                p0 = pts[i]
                p1 = pts[i + 1]
                break
            }
        }

        // Linear interpolation
        const range = p1.x - p0.x
        if (range === 0) return p0.y

        const localT = (t - p0.x) / range
        return p0.y + (p1.y - p0.y) * localT
    }

    // Get color for curve channel
    function getChannelColor(channel) {
        const colors = {
            master: '#fff',
            red: '#ff4444',
            green: '#44ff44',
            blue: '#4444ff',
            luma: '#aaa'
        }
        return colors[channel] || '#fff'
    }

    // Handle canvas click/drag
    const handleCanvasMouseDown = (e) => {
        const rect = canvasRef.current.getBoundingClientRect()
        const x = (e.clientX - rect.left) / CANVAS_SIZE
        const y = 1 - (e.clientY - rect.top) / CANVAS_SIZE

        // Check if clicking on existing point
        let clickedPoint = -1
        points.forEach((point, index) => {
            const dx = Math.abs(point.x - x) * CANVAS_SIZE
            const dy = Math.abs(point.y - y) * CANVAS_SIZE
            const distance = Math.sqrt(dx * dx + dy * dy)

            if (distance < POINT_RADIUS * 2) {
                clickedPoint = index
            }
        })

        if (clickedPoint !== -1) {
            // Start dragging existing point
            setSelectedPoint(clickedPoint)
            setIsDragging(true)
        } else if (points.length < 10) {
            // Add new point
            const newPoints = [...points, { x, y }].sort((a, b) => a.x - b.x)
            setPoints(newPoints)
            onChange(activeChannel, newPoints)
            setSelectedPoint(newPoints.findIndex(p => p.x === x && p.y === y))
        }
    }

    const handleCanvasMouseMove = (e) => {
        if (!isDragging || selectedPoint === null) return

        const rect = canvasRef.current.getBoundingClientRect()
        let x = (e.clientX - rect.left) / CANVAS_SIZE
        let y = 1 - (e.clientY - rect.top) / CANVAS_SIZE

        // Clamp values
        x = Math.max(0, Math.min(1, x))
        y = Math.max(0, Math.min(1, y))

        // Prevent first and last points from moving horizontally
        if (selectedPoint === 0) x = 0
        if (selectedPoint === points.length - 1) x = 1

        const newPoints = [...points]
        newPoints[selectedPoint] = { x, y }

        // Re-sort if needed
        const sorted = newPoints.sort((a, b) => a.x - b.x)
        setPoints(sorted)
        onChange(activeChannel, sorted)

        // Update selected point index after sort
        setSelectedPoint(sorted.findIndex(p => p.x === x && p.y === y))
    }

    const handleCanvasMouseUp = () => {
        setIsDragging(false)
    }

    const handleDeletePoint = () => {
        if (selectedPoint !== null && selectedPoint !== 0 && selectedPoint !== points.length - 1) {
            const newPoints = points.filter((_, i) => i !== selectedPoint)
            setPoints(newPoints)
            onChange(activeChannel, newPoints)
            setSelectedPoint(null)
        }
    }

    const handleResetCurve = () => {
        const defaultCurve = getDefaultCurve()
        setPoints(defaultCurve)
        onChange(activeChannel, defaultCurve)
        setSelectedPoint(null)
    }

    const handleApplyPreset = (presetKey) => {
        const preset = presets[presetKey]
        setPoints(preset)
        onChange(activeChannel, preset)
        setSelectedPoint(null)
    }

    return (
        <div className="curves-editor">
            {/* Channel Selector */}
            <div className="curve-channels">
                {['master', 'red', 'green', 'blue', 'luma'].map(channel => (
                    <button
                        key={channel}
                        className={`channel-btn ${activeChannel === channel ? 'active' : ''}`}
                        onClick={() => setActiveChannel(channel)}
                        style={{
                            borderBottomColor: activeChannel === channel ? getChannelColor(channel) : 'transparent'
                        }}
                    >
                        {channel.charAt(0).toUpperCase() + channel.slice(1)}
                    </button>
                ))}
            </div>

            {/* Canvas */}
            <div className="curve-canvas-container">
                <canvas
                    ref={canvasRef}
                    className="curve-canvas"
                    onMouseDown={handleCanvasMouseDown}
                    onMouseMove={handleCanvasMouseMove}
                    onMouseUp={handleCanvasMouseUp}
                    onMouseLeave={handleCanvasMouseUp}
                />
            </div>

            {/* Controls */}
            <div className="curve-controls">
                <button
                    className="curve-control-btn"
                    onClick={handleResetCurve}
                    title="Reset Curve"
                >
                    <RotateCcw size={16} />
                    Reset
                </button>

                <button
                    className="curve-control-btn"
                    onClick={handleDeletePoint}
                    disabled={selectedPoint === null || selectedPoint === 0 || selectedPoint === points.length - 1}
                    title="Delete Point"
                >
                    <Minus size={16} />
                    Delete Point
                </button>
            </div>

            {/* Presets */}
            <div className="curve-presets">
                <div className="presets-label">Presets:</div>
                <div className="preset-buttons">
                    {Object.keys(presets).map(key => (
                        <button
                            key={key}
                            className="preset-btn-small"
                            onClick={() => handleApplyPreset(key)}
                        >
                            {key}
                        </button>
                    ))}
                </div>
            </div>

            {/* Instructions */}
            <div className="curve-instructions">
                Click to add points • Drag to move • Select & delete to remove
            </div>
        </div>
    )
}

export default CurvesEditor
