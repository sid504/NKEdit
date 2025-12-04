import React, { useRef, useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import './ColorWheels.css'

const ColorWheels = ({ wheels, onChange }) => {
    return (
        <div className="color-wheels-container">
            <div className="wheels-grid">
                <ColorWheel
                    label="Lift"
                    subtitle="Shadows"
                    value={wheels.lift}
                    onChange={(value) => onChange('lift', value)}
                />
                <ColorWheel
                    label="Gamma"
                    subtitle="Midtones"
                    value={wheels.gamma}
                    onChange={(value) => onChange('gamma', value)}
                />
                <ColorWheel
                    label="Gain"
                    subtitle="Highlights"
                    value={wheels.gain}
                    onChange={(value) => onChange('gain', value)}
                />
            </div>
        </div>
    )
}

const ColorWheel = ({ label, subtitle, value, onChange }) => {
    const canvasRef = useRef(null)
    const [isDragging, setIsDragging] = useState(false)
    const wheelSize = 140
    const centerX = wheelSize / 2
    const centerY = wheelSize / 2
    const radius = (wheelSize / 2) - 10

    // Draw the color wheel
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return

        const ctx = canvas.getContext('2d')
        const imageData = ctx.createImageData(wheelSize, wheelSize)

        // Draw color wheel using HSL
        for (let y = 0; y < wheelSize; y++) {
            for (let x = 0; x < wheelSize; x++) {
                const dx = x - centerX
                const dy = y - centerY
                const distance = Math.sqrt(dx * dx + dy * dy)

                if (distance <= radius) {
                    // Calculate hue from angle
                    const angle = Math.atan2(dy, dx)
                    const hue = ((angle * 180 / Math.PI) + 360) % 360

                    // Calculate saturation from distance
                    const saturation = (distance / radius) * 100

                    // Convert HSL to RGB
                    const rgb = hslToRgb(hue, saturation, 50)

                    const index = (y * wheelSize + x) * 4
                    imageData.data[index] = rgb.r
                    imageData.data[index + 1] = rgb.g
                    imageData.data[index + 2] = rgb.b
                    imageData.data[index + 3] = 255
                } else {
                    // Transparent outside the circle
                    const index = (y * wheelSize + x) * 4
                    imageData.data[index + 3] = 0
                }
            }
        }

        ctx.putImageData(imageData, 0, 0)

        // Draw the current selection indicator
        drawIndicator(ctx)
    }, [value])

    const drawIndicator = (ctx) => {
        if (!value || (value.hue === 0 && value.saturation === 0)) return

        // Convert hue and saturation to x, y coordinates
        const angle = (value.hue - 90) * Math.PI / 180
        const distance = (value.saturation / 100) * radius

        const x = centerX + distance * Math.cos(angle)
        const y = centerY + distance * Math.sin(angle)

        // Draw indicator circle
        ctx.beginPath()
        ctx.arc(x, y, 6, 0, 2 * Math.PI)
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2
        ctx.stroke()

        ctx.beginPath()
        ctx.arc(x, y, 4, 0, 2 * Math.PI)
        ctx.strokeStyle = '#000'
        ctx.lineWidth = 1
        ctx.stroke()
    }

    const handleMouseDown = (e) => {
        setIsDragging(true)
        updateColor(e)
    }

    const handleMouseMove = (e) => {
        if (!isDragging) return
        updateColor(e)
    }

    const handleMouseUp = () => {
        setIsDragging(false)
    }

    const updateColor = (e) => {
        const canvas = canvasRef.current
        const rect = canvas.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top

        const dx = x - centerX
        const dy = y - centerY
        const distance = Math.sqrt(dx * dx + dy * dy)

        // Only update if within the wheel
        if (distance <= radius) {
            const angle = Math.atan2(dy, dx)
            const hue = ((angle * 180 / Math.PI) + 90 + 360) % 360
            const saturation = Math.min((distance / radius) * 100, 100)

            onChange({
                ...value,
                hue: Math.round(hue),
                saturation: Math.round(saturation)
            })
        }
    }

    const handleBrightnessChange = (e) => {
        onChange({
            ...value,
            brightness: Number(e.target.value)
        })
    }

    const handleReset = () => {
        onChange({
            hue: 0,
            saturation: 0,
            brightness: 0
        })
    }

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove)
            window.addEventListener('mouseup', handleMouseUp)
            return () => {
                window.removeEventListener('mousemove', handleMouseMove)
                window.removeEventListener('mouseup', handleMouseUp)
            }
        }
    }, [isDragging])

    return (
        <div className="color-wheel">
            <div className="wheel-header">
                <div className="wheel-title">
                    <span className="wheel-label">{label}</span>
                    <span className="wheel-subtitle">{subtitle}</span>
                </div>
                <button className="wheel-reset-btn" onClick={handleReset} title="Reset">
                    <RotateCcw size={12} />
                </button>
            </div>

            <div className="wheel-canvas-container">
                <canvas
                    ref={canvasRef}
                    width={wheelSize}
                    height={wheelSize}
                    className="wheel-canvas"
                    onMouseDown={handleMouseDown}
                />
            </div>

            <div className="wheel-brightness-control">
                <label>Brightness</label>
                <div className="brightness-slider-container">
                    <input
                        type="range"
                        min="-100"
                        max="100"
                        step="1"
                        value={value?.brightness || 0}
                        onChange={handleBrightnessChange}
                        className="brightness-slider"
                    />
                    <span className="brightness-value">{value?.brightness || 0}</span>
                </div>
            </div>
        </div>
    )
}

// Helper function to convert HSL to RGB
function hslToRgb(h, s, l) {
    s /= 100
    l /= 100

    const c = (1 - Math.abs(2 * l - 1)) * s
    const x = c * (1 - Math.abs((h / 60) % 2 - 1))
    const m = l - c / 2

    let r = 0, g = 0, b = 0

    if (h >= 0 && h < 60) {
        r = c; g = x; b = 0
    } else if (h >= 60 && h < 120) {
        r = x; g = c; b = 0
    } else if (h >= 120 && h < 180) {
        r = 0; g = c; b = x
    } else if (h >= 180 && h < 240) {
        r = 0; g = x; b = c
    } else if (h >= 240 && h < 300) {
        r = x; g = 0; b = c
    } else if (h >= 300 && h < 360) {
        r = c; g = 0; b = x
    }

    return {
        r: Math.round((r + m) * 255),
        g: Math.round((g + m) * 255),
        b: Math.round((b + m) * 255)
    }
}

export default ColorWheels
