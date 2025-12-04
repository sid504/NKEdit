import React, { useState, useEffect, useRef } from 'react'
import { X, Plus, Trash2, MousePointer2, RotateCcw } from 'lucide-react'
import './KeyframeEditor.css'

const KeyframeEditor = ({ clip, property = 'volume', onClose, onSave }) => {
    // Default max values: 200% for volume, 2000% for speed
    const [maxValue, setMaxValue] = useState(property === 'volume' ? 200 : 300)

    // Initialize keyframes. If none exist, create default flat line at 100% value.
    // We need to map 100% to the normalized 0-1 range based on maxValue.
    const initialNormValue = 100 / maxValue

    const [keyframes, setKeyframes] = useState(clip.keyframes?.[property] || [
        { t: 0, v: initialNormValue, handleIn: { x: -0.05, y: 0 }, handleOut: { x: 0.05, y: 0 } },
        { t: 1, v: initialNormValue, handleIn: { x: -0.05, y: 0 }, handleOut: { x: 0.05, y: 0 } }
    ])

    const [selectedPointIndex, setSelectedPointIndex] = useState(null)
    const [selectedHandle, setSelectedHandle] = useState(null)
    const [audioBuffer, setAudioBuffer] = useState(null)
    const canvasRef = useRef(null)
    const svgRef = useRef(null)
    const containerRef = useRef(null)

    // Load Audio Waveform
    useEffect(() => {
        if (clip.type === 'audio' || (clip.type === 'video' && property === 'volume')) {
            const loadAudio = async () => {
                try {
                    const response = await fetch(clip.fileUrl)
                    const arrayBuffer = await response.arrayBuffer()
                    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
                    const decodedBuffer = await audioContext.decodeAudioData(arrayBuffer)
                    setAudioBuffer(decodedBuffer)
                } catch (error) {
                    console.error('Error loading audio:', error)
                }
            }
            loadAudio()
        }
    }, [clip.fileUrl, clip.type, property])

    // Draw Waveform
    useEffect(() => {
        if (!audioBuffer || !canvasRef.current) return

        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        const width = canvas.width
        const height = canvas.height
        const data = audioBuffer.getChannelData(0)
        const step = Math.ceil(data.length / width)
        const amp = height / 2

        ctx.clearRect(0, 0, width, height)
        ctx.fillStyle = '#4caf50'
        ctx.beginPath()

        for (let i = 0; i < width; i++) {
            let min = 1.0
            let max = -1.0
            for (let j = 0; j < step; j++) {
                const datum = data[(i * step) + j]
                if (datum < min) min = datum
                if (datum > max) max = datum
            }
            ctx.fillRect(i, (1 + min) * amp, 1, Math.max(1, (max - min) * amp))
        }
    }, [audioBuffer])

    // Handle Resize for Canvas
    useEffect(() => {
        const handleResize = () => {
            if (containerRef.current && canvasRef.current) {
                canvasRef.current.width = containerRef.current.clientWidth
                canvasRef.current.height = containerRef.current.clientHeight
            }
        }

        handleResize()
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    // Keyframe Interaction
    const handleSvgClick = (e) => {
        if (e.target.tagName === 'circle') return // Clicked a point or handle

        const rect = svgRef.current.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top

        const t = Math.max(0, Math.min(1, x / rect.width))
        const v = Math.max(0, Math.min(1, 1 - (y / rect.height)))

        const newKeyframe = {
            t,
            v,
            handleIn: { x: -0.05, y: 0 },
            handleOut: { x: 0.05, y: 0 }
        }

        const newKeyframes = [...keyframes, newKeyframe].sort((a, b) => a.t - b.t)
        setKeyframes(newKeyframes)
    }

    const handlePointDrag = (e, index) => {
        e.stopPropagation()
        setSelectedPointIndex(index)
        setSelectedHandle(null)

        const startX = e.clientX
        const startY = e.clientY
        const startT = keyframes[index].t
        const startV = keyframes[index].v
        const rect = svgRef.current.getBoundingClientRect()

        const handleMove = (moveEvent) => {
            const deltaX = moveEvent.clientX - startX
            const deltaY = moveEvent.clientY - startY

            let newT = startT + (deltaX / rect.width)
            let newV = startV - (deltaY / rect.height) // Invert Y

            // Clamp values
            newT = Math.max(0, Math.min(1, newT))
            newV = Math.max(0, Math.min(1, newV))

            // Update keyframe
            const updatedKeyframes = [...keyframes]
            updatedKeyframes[index] = { ...updatedKeyframes[index], t: newT, v: newV }

            updatedKeyframes.sort((a, b) => a.t - b.t)
            setKeyframes(updatedKeyframes)
        }

        const handleUp = () => {
            window.removeEventListener('mousemove', handleMove)
            window.removeEventListener('mouseup', handleUp)
        }

        window.addEventListener('mousemove', handleMove)
        window.addEventListener('mouseup', handleUp)
    }

    const handleHandleDrag = (e, index, type) => {
        e.stopPropagation()
        setSelectedPointIndex(index)
        setSelectedHandle({ index, type })

        const startX = e.clientX
        const startY = e.clientY
        const startHandle = keyframes[index][type === 'in' ? 'handleIn' : 'handleOut']
        const rect = svgRef.current.getBoundingClientRect()

        const handleMove = (moveEvent) => {
            const deltaX = moveEvent.clientX - startX
            const deltaY = moveEvent.clientY - startY

            const newHandleX = startHandle.x + (deltaX / rect.width)
            const newHandleY = startHandle.y - (deltaY / rect.height)

            const updatedKeyframes = [...keyframes]
            updatedKeyframes[index] = {
                ...updatedKeyframes[index],
                [type === 'in' ? 'handleIn' : 'handleOut']: { x: newHandleX, y: newHandleY }
            }

            setKeyframes(updatedKeyframes)
        }

        const handleUp = () => {
            window.removeEventListener('mousemove', handleMove)
            window.removeEventListener('mouseup', handleUp)
        }

        window.addEventListener('mousemove', handleMove)
        window.addEventListener('mouseup', handleUp)
    }

    const handleDeletePoint = () => {
        if (selectedPointIndex !== null && keyframes.length > 2) {
            const newKeyframes = keyframes.filter((_, i) => i !== selectedPointIndex)
            setKeyframes(newKeyframes)
            setSelectedPointIndex(null)
        }
    }

    const handleReset = () => {
        const defaultNormValue = 100 / maxValue
        setKeyframes([
            { t: 0, v: defaultNormValue, handleIn: { x: -0.05, y: 0 }, handleOut: { x: 0.05, y: 0 } },
            { t: 1, v: defaultNormValue, handleIn: { x: -0.05, y: 0 }, handleOut: { x: 0.05, y: 0 } }
        ])
        setSelectedPointIndex(null)
    }

    const handleApply = () => {
        // Calculate average speed if property is speed
        let averageSpeed = 100
        if (property === 'speed') {
            // Simple average of all points for now
            const totalV = keyframes.reduce((acc, kf) => acc + kf.v, 0)
            const avgV = totalV / keyframes.length
            averageSpeed = avgV * maxValue
        }

        onSave(keyframes, averageSpeed)
        onClose()
    }

    // Generate Bezier Path
    const getPathD = () => {
        if (!containerRef.current || keyframes.length < 2) return ''
        const width = containerRef.current.clientWidth
        const height = containerRef.current.clientHeight

        let d = `M ${keyframes[0].t * width} ${(1 - keyframes[0].v) * height}`

        for (let i = 0; i < keyframes.length - 1; i++) {
            const p1 = keyframes[i]
            const p2 = keyframes[i + 1]

            const cp1x = (p1.t + (p1.handleOut?.x || 0)) * width
            const cp1y = (1 - (p1.v + (p1.handleOut?.y || 0))) * height

            const cp2x = (p2.t + (p2.handleIn?.x || 0)) * width
            const cp2y = (1 - (p2.v + (p2.handleIn?.y || 0))) * height

            const x = p2.t * width
            const y = (1 - p2.v) * height

            d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x} ${y}`
        }

        return d
    }

    return (
        <div className="keyframe-modal-overlay">
            <div className="keyframe-modal">
                <div className="keyframe-header">
                    <span className="keyframe-title">Edit {property === 'volume' ? 'Volume' : 'Speed'} - {clip.name}</span>
                    <button className="keyframe-close-btn" onClick={onClose}>
                        <X size={16} />
                    </button>
                </div>

                <div className="keyframe-toolbar">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button className="keyframe-tool-btn active">
                            <MousePointer2 size={14} />
                        </button>
                        <button className="keyframe-tool-btn" onClick={() => { }}>
                            <Plus size={14} />
                        </button>
                        <button
                            className="keyframe-tool-btn"
                            onClick={handleDeletePoint}
                            disabled={selectedPointIndex === null}
                            title="Delete Point"
                        >
                            <Trash2 size={14} />
                        </button>
                        <button
                            className="keyframe-tool-btn"
                            onClick={handleReset}
                            title="Reset to Default"
                        >
                            <RotateCcw size={14} />
                        </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#aaa' }}>
                        <span>Max Value (%):</span>
                        <input
                            type="number"
                            value={maxValue}
                            onChange={(e) => setMaxValue(Number(e.target.value))}
                            style={{ width: '50px', background: '#333', border: '1px solid #444', color: 'white', padding: '2px 4px' }}
                        />
                    </div>
                </div>

                <div className="keyframe-content">
                    <div className="keyframe-editor-area" ref={containerRef}>
                        {/* Y-Axis Labels */}
                        <div style={{ position: 'absolute', left: 5, top: 5, fontSize: '10px', color: '#666', pointerEvents: 'none' }}>
                            {maxValue}%
                        </div>
                        <div style={{ position: 'absolute', left: 5, top: '50%', transform: 'translateY(-50%)', fontSize: '10px', color: '#666', pointerEvents: 'none' }}>
                            {maxValue / 2}%
                        </div>
                        <div style={{ position: 'absolute', left: 5, bottom: 5, fontSize: '10px', color: '#666', pointerEvents: 'none' }}>
                            0%
                        </div>

                        {/* Waveform Background */}
                        <canvas ref={canvasRef} className="waveform-canvas" />

                        {/* Keyframe Line */}
                        <svg
                            ref={svgRef}
                            className="keyframe-svg"
                            onClick={handleSvgClick}
                        >
                            <path
                                d={getPathD()}
                                className="keyframe-line"
                            />
                            {/* Hitbox for easier clicking */}
                            <path
                                d={getPathD()}
                                className="keyframe-line-hitbox"
                            />

                            {keyframes.map((kf, i) => {
                                if (!containerRef.current) return null
                                const width = containerRef.current.clientWidth
                                const height = containerRef.current.clientHeight
                                const x = kf.t * width
                                const y = (1 - kf.v) * height

                                return (
                                    <g key={i}>
                                        {/* Handles (only if selected) */}
                                        {selectedPointIndex === i && (
                                            <>
                                                <line
                                                    x1={x} y1={y}
                                                    x2={(kf.t + (kf.handleIn?.x || 0)) * width}
                                                    y2={(1 - (kf.v + (kf.handleIn?.y || 0))) * height}
                                                    className="keyframe-handle-line"
                                                />
                                                <circle
                                                    cx={(kf.t + (kf.handleIn?.x || 0)) * width}
                                                    cy={(1 - (kf.v + (kf.handleIn?.y || 0))) * height}
                                                    r={3}
                                                    className="keyframe-handle"
                                                    onMouseDown={(e) => handleHandleDrag(e, i, 'in')}
                                                />

                                                <line
                                                    x1={x} y1={y}
                                                    x2={(kf.t + (kf.handleOut?.x || 0)) * width}
                                                    y2={(1 - (kf.v + (kf.handleOut?.y || 0))) * height}
                                                    className="keyframe-handle-line"
                                                />
                                                <circle
                                                    cx={(kf.t + (kf.handleOut?.x || 0)) * width}
                                                    cy={(1 - (kf.v + (kf.handleOut?.y || 0))) * height}
                                                    r={3}
                                                    className="keyframe-handle"
                                                    onMouseDown={(e) => handleHandleDrag(e, i, 'out')}
                                                />
                                            </>
                                        )}

                                        {/* Keyframe Point */}
                                        <circle
                                            cx={x}
                                            cy={y}
                                            r={4}
                                            className={`keyframe-point ${selectedPointIndex === i ? 'selected' : ''}`}
                                            onMouseDown={(e) => handlePointDrag(e, i)}
                                        />
                                    </g>
                                )
                            })}
                        </svg>
                    </div>
                </div>

                <div className="keyframe-footer" style={{ justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        {selectedPointIndex !== null ? (
                            <span>
                                Point {selectedPointIndex + 1}: {Math.round(keyframes[selectedPointIndex].t * 100)}%, {Math.round(keyframes[selectedPointIndex].v * maxValue)}%
                            </span>
                        ) : (
                            <span>Click line to add keyframes.</span>
                        )}
                    </div>
                    <button
                        onClick={handleApply}
                        style={{
                            backgroundColor: '#3ea6ff',
                            color: 'black',
                            border: 'none',
                            padding: '4px 12px',
                            borderRadius: '2px',
                            fontSize: '11px',
                            fontWeight: '600',
                            cursor: 'pointer'
                        }}
                    >
                        Apply
                    </button>
                </div>
            </div>
        </div>
    )
}

export default KeyframeEditor
