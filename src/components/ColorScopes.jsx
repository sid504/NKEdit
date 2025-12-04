import React, { useRef, useEffect, useState } from 'react'
import './ColorScopes.css'

const ColorScopes = ({ videoElement, visible = true }) => {
    const waveformCanvasRef = useRef(null)
    const vectorscopeCanvasRef = useRef(null)
    const histogramCanvasRef = useRef(null)
    const [activeScope, setActiveScope] = useState('waveform')

    useEffect(() => {
        if (!visible || !videoElement) return

        const drawScopes = () => {
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')

            if (!ctx || !videoElement.videoWidth) return

            canvas.width = videoElement.videoWidth
            canvas.height = videoElement.videoHeight

            // Draw current video frame to canvas
            ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height)

            try {
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)

                // Draw selected scope
                if (activeScope === 'waveform') {
                    drawWaveform(imageData)
                } else if (activeScope === 'vectorscope') {
                    drawVectorscope(imageData)
                } else if (activeScope === 'histogram') {
                    drawHistogram(imageData)
                }
            } catch (err) {
                console.error('Error analyzing video frame:', err)
            }
        }

        const drawWaveform = (imageData) => {
            const canvas = waveformCanvasRef.current
            if (!canvas) return

            const ctx = canvas.getContext('2d')
            const width = canvas.width
            const height = canvas.height

            // Clear canvas
            ctx.fillStyle = '#1a1a1a'
            ctx.fillRect(0, 0, width, height)

            // Draw grid
            ctx.strokeStyle = '#333'
            ctx.lineWidth = 1
            for (let i = 0; i <= 10; i++) {
                const y = (height / 10) * i
                ctx.beginPath()
                ctx.moveTo(0, y)
                ctx.lineTo(width, y)
                ctx.stroke()
            }

            const data = imageData.data
            const sourceWidth = imageData.width
            const bins = new Array(width).fill(null).map(() => [])

            // Sample luminance values
            for (let x = 0; x < sourceWidth; x++) {
                const binIndex = Math.floor((x / sourceWidth) * width)
                for (let y = 0; y < imageData.height; y++) {
                    const i = (y * sourceWidth + x) * 4
                    const luma = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255
                    bins[binIndex].push(luma)
                }
            }

            // Draw waveform
            ctx.fillStyle = '#00ff00'
            ctx.globalAlpha = 0.3
            bins.forEach((values, x) => {
                values.forEach(luma => {
                    const y = height - (luma * height)
                    ctx.fillRect(x, y, 1, 1)
                })
            })
            ctx.globalAlpha = 1.0
        }

        const drawVectorscope = (imageData) => {
            const canvas = vectorscopeCanvasRef.current
            if (!canvas) return

            const ctx = canvas.getContext('2d')
            const width = canvas.width
            const height = canvas.height
            const centerX = width / 2
            const centerY = height / 2
            const radius = Math.min(width, height) / 2 - 10

            // Clear canvas
            ctx.fillStyle = '#1a1a1a'
            ctx.fillRect(0, 0, width, height)

            // Draw circular grid
            ctx.strokeStyle = '#333'
            ctx.lineWidth = 1
            for (let i = 1; i <= 5; i++) {
                ctx.beginPath()
                ctx.arc(centerX, centerY, (radius / 5) * i, 0, Math.PI * 2)
                ctx.stroke()
            }

            // Draw crosshairs
            ctx.beginPath()
            ctx.moveTo(0, centerY)
            ctx.lineTo(width, centerY)
            ctx.moveTo(centerX, 0)
            ctx.lineTo(centerX, height)
            ctx.stroke()

            const data = imageData.data
            ctx.fillStyle = '#00ff00'
            ctx.globalAlpha = 0.1

            // Plot color vectors
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i] / 255
                const g = data[i + 1] / 255
                const b = data[i + 2] / 255

                // Convert RGB to Cb/Cr (simplified)
                const cb = (b - ((r + g) / 2)) * 0.5
                const cr = (r - ((g + b) / 2)) * 0.5

                const x = centerX + (cb * radius)
                const y = centerY - (cr * radius)

                ctx.fillRect(x, y, 2, 2)
            }
            ctx.globalAlpha = 1.0
        }

        const drawHistogram = (imageData) => {
            const canvas = histogramCanvasRef.current
            if (!canvas) return

            const ctx = canvas.getContext('2d')
            const width = canvas.width
            const height = canvas.height

            // Clear canvas
            ctx.fillStyle = '#1a1a1a'
            ctx.fillRect(0, 0, width, height)

            const data = imageData.data
            const rHist = new Array(256).fill(0)
            const gHist = new Array(256).fill(0)
            const bHist = new Array(256).fill(0)

            // Build histograms
            for (let i = 0; i < data.length; i += 4) {
                rHist[data[i]]++
                gHist[data[i + 1]]++
                bHist[data[i + 2]]++
            }

            // Find max for scaling
            const maxCount = Math.max(...rHist, ...gHist, ...bHist)

            // Draw histograms
            const drawChannel = (hist, color) => {
                ctx.strokeStyle = color
                ctx.lineWidth = 1
                ctx.globalAlpha = 0.5
                ctx.beginPath()
                hist.forEach((count, i) => {
                    const x = (i / 256) * width
                    const y = height - (count / maxCount) * height
                    if (i === 0) ctx.moveTo(x, y)
                    else ctx.lineTo(x, y)
                })
                ctx.stroke()
                ctx.globalAlpha = 1.0
            }

            drawChannel(rHist, '#ff0000')
            drawChannel(gHist, '#00ff00')
            drawChannel(bHist, '#0000ff')
        }

        // Update scopes when video plays or seeks
        const updateInterval = setInterval(drawScopes, 100)
        videoElement.addEventListener('seeked', drawScopes)
        videoElement.addEventListener('play', drawScopes)

        // Initial draw
        drawScopes()

        return () => {
            clearInterval(updateInterval)
            videoElement.removeEventListener('seeked', drawScopes)
            videoElement.removeEventListener('play', drawScopes)
        }
    }, [videoElement, visible, activeScope])

    if (!visible) return null

    return (
        <div className="color-scopes">
            <div className="scope-tabs">
                <button
                    className={activeScope === 'waveform' ? 'active' : ''}
                    onClick={() => setActiveScope('waveform')}
                >
                    Waveform
                </button>
                <button
                    className={activeScope === 'vectorscope' ? 'active' : ''}
                    onClick={() => setActiveScope('vectorscope')}
                >
                    Vectorscope
                </button>
                <button
                    className={activeScope === 'histogram' ? 'active' : ''}
                    onClick={() => setActiveScope('histogram')}
                >
                    Histogram
                </button>
            </div>
            <div className="scope-display">
                <canvas
                    ref={waveformCanvasRef}
                    width={300}
                    height={200}
                    style={{ display: activeScope === 'waveform' ? 'block' : 'none' }}
                />
                <canvas
                    ref={vectorscopeCanvasRef}
                    width={300}
                    height={200}
                    style={{ display: activeScope === 'vectorscope' ? 'block' : 'none' }}
                />
                <canvas
                    ref={histogramCanvasRef}
                    width={300}
                    height={200}
                    style={{ display: activeScope === 'histogram' ? 'block' : 'none' }}
                />
            </div>
        </div>
    )
}

export default ColorScopes
