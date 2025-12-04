import React, { useState, useRef, useEffect } from 'react'
import {
    Wand2, User, Mountain, Palette as PaletteIcon, Sun, Droplets,
    RotateCcw, Eye, EyeOff, Layers, Plus, Settings, Sparkles,
    Circle, Square
} from 'lucide-react'
import { useEditorStore } from '../store/editorStore'
import ColorGradeLayer, { ColorPresets } from '../store/ColorGradeLayer'
import MaskingEngine from '../utils/MaskingEngine'
import CurvesEditor from './CurvesEditor'
import ColorWheels from './ColorWheels'
import './AdvancedColorPanel.css'

const AdvancedColorPanel = ({ clip }) => {
    const {
        colorGrading,
        setActiveColorClip,
        addColorLayer,
        updateColorLayer,
        setMaskCache,
        setSelectedMaskType,
        toggleBeforeAfter
    } = useEditorStore()

    const [activeTab, setActiveTab] = useState('basic')
    const [isDetecting, setIsDetecting] = useState(false)
    const [maskOverlay, setMaskOverlay] = useState(null)
    const videoRef = useRef(null)
    const canvasRef = useRef(null)

    // Get or create color layer for this clip
    const clipLayers = colorGrading.layers[clip?.id] || []
    const currentLayer = clipLayers.find(l => l.id === colorGrading.currentLayerId) || clipLayers[0]

    useEffect(() => {
        if (clip && !currentLayer) {
            // Initialize with a default layer
            const defaultLayer = new ColorGradeLayer({ name: 'Base Grade' })
            addColorLayer(clip.id, defaultLayer)
            setActiveColorClip(clip.id)
        }
    }, [clip])

    // AI Masking Handlers
    const handleDetectSubject = async () => {
        if (!videoRef.current || !clip) return

        setIsDetecting(true)
        setSelectedMaskType('subject')

        try {
            const mask = await MaskingEngine.detectSubject(videoRef.current)
            setMaskCache(clip.id, 'subject', mask)
            setMaskOverlay(mask)

            // Apply mask to current layer
            if (currentLayer) {
                updateColorLayer(clip.id, currentLayer.id, {
                    mask: { ...currentLayer.mask, type: 'subject', data: mask.data }
                })
            }
        } catch (error) {
            console.error('Subject detection failed:', error)
        } finally {
            setIsDetecting(false)
        }
    }

    const handleDetectBackground = async () => {
        if (!videoRef.current || !clip) return

        setIsDetecting(true)
        setSelectedMaskType('background')

        try {
            const mask = await MaskingEngine.detectBackground(videoRef.current)
            setMaskCache(clip.id, 'background', mask)
            setMaskOverlay(mask)

            if (currentLayer) {
                updateColorLayer(clip.id, currentLayer.id, {
                    mask: { ...currentLayer.mask, type: 'background', data: mask.data }
                })
            }
        } catch (error) {
            console.error('Background detection failed:', error)
        } finally {
            setIsDetecting(false)
        }
    }

    const handleDetectSkinTones = async () => {
        if (!videoRef.current || !clip) return

        setIsDetecting(true)
        setSelectedMaskType('skin')

        try {
            const mask = await MaskingEngine.detectSkinTones(videoRef.current)
            setMaskCache(clip.id, 'skin', mask)
            setMaskOverlay(mask)

            if (currentLayer) {
                updateColorLayer(clip.id, currentLayer.id, {
                    mask: { ...currentLayer.mask, type: 'skin', data: mask.data }
                })
            }
        } catch (error) {
            console.error('Skin tone detection failed:', error)
        } finally {
            setIsDetecting(false)
        }
    }

    const handleClearMask = () => {
        setMaskOverlay(null)
        setSelectedMaskType('none')
        if (currentLayer && clip) {
            updateColorLayer(clip.id, currentLayer.id, {
                mask: { ...currentLayer.mask, type: 'none', data: null }
            })
        }
    }

    // Apply preset
    const handleApplyPreset = (presetKey) => {
        if (!clip || !currentLayer) return

        const preset = ColorPresets[presetKey]
        if (!preset) return

        updateColorLayer(clip.id, currentLayer.id, {
            adjustments: {
                ...currentLayer.adjustments,
                ...preset.adjustments
            }
        })
    }

    // Basic adjustments handler
    const handleBasicChange = (key, value) => {
        if (!clip || !currentLayer) return

        updateColorLayer(clip.id, currentLayer.id, {
            adjustments: {
                ...currentLayer.adjustments,
                basic: {
                    ...currentLayer.adjustments.basic,
                    [key]: Number(value)
                }
            }
        })
    }

    // Handle curves changes
    const handleCurvesChange = (channel, points) => {
        if (!clip || !currentLayer) return

        updateColorLayer(clip.id, currentLayer.id, {
            adjustments: {
                ...currentLayer.adjustments,
                curves: {
                    ...currentLayer.adjustments.curves,
                    [channel]: points
                }
            }
        })
    }

    // Handle color wheels changes
    const handleWheelsChange = (wheel, value) => {
        if (!clip || !currentLayer) return

        updateColorLayer(clip.id, currentLayer.id, {
            adjustments: {
                ...currentLayer.adjustments,
                wheels: {
                    ...currentLayer.adjustments.wheels,
                    [wheel]: value
                }
            }
        })
    }

    // Evaluate curve at position t (0 to 1) using linear interpolation
    const evaluateCurve = (points, t) => {
        if (!points || points.length === 0) return t
        if (points.length === 1) return points[0].y

        // Find surrounding points
        let p0 = points[0]
        let p1 = points[points.length - 1]

        for (let i = 0; i < points.length - 1; i++) {
            if (t >= points[i].x && t <= points[i + 1].x) {
                p0 = points[i]
                p1 = points[i + 1]
                break
            }
        }

        // Linear interpolation
        const range = p1.x - p0.x
        if (range === 0) return p0.y

        const localT = (t - p0.x) / range
        return p0.y + (p1.y - p0.y) * localT
    }

    // Calculate applied color style from current layer
    const getAppliedColorStyle = () => {
        if (!currentLayer) return {}

        const basic = currentLayer.adjustments.basic
        const curves = currentLayer.adjustments.curves
        const wheels = currentLayer.adjustments.wheels

        // Basic adjustments
        const exposure = basic.exposure || 0
        const contrast = basic.contrast || 0
        const saturation = basic.saturation || 100
        const temperature = basic.temperature || 0

        // Evaluate master curve at midpoint to get overall brightness adjustment
        const masterCurve = curves?.master || []
        const curveBrightness = masterCurve.length > 0 ? evaluateCurve(masterCurve, 0.5) : 0.5
        const brightnessFromCurve = curveBrightness / 0.5 // Normalize around 1.0

        // Calculate color wheel adjustments
        // For simplicity, we'll blend lift, gamma, and gain with weighted average
        const liftHue = wheels.lift?.hue || 0
        const gammaHue = wheels.gamma?.hue || 0
        const gainHue = wheels.gain?.hue || 0
        const avgHue = (liftHue + gammaHue + gainHue) / 3

        const liftBrightness = (wheels.lift?.brightness || 0) / 100
        const gammaBrightness = (wheels.gamma?.brightness || 0) / 100
        const gainBrightness = (wheels.gain?.brightness || 0) / 100
        const avgWheelBrightness = (liftBrightness + gammaBrightness + gainBrightness) / 3

        // Convert adjustments to CSS filters
        const brightness = Math.max(0.1, (1 + (exposure / 5) + avgWheelBrightness) * brightnessFromCurve)
        const contrastValue = Math.max(0, 100 + contrast)
        const saturationValue = Math.max(0, saturation)
        const hueRotate = temperature * 0.5 + avgHue
        const sepiaEffect = Math.abs(temperature) * 0.003

        // Combine filters
        const filterString = `
            brightness(${brightness})
            contrast(${contrastValue}%)
            saturate(${saturationValue}%)
            hue-rotate(${hueRotate}deg)
            sepia(${sepiaEffect})
        `.trim().replace(/\s+/g, ' ')

        return {
            filter: filterString
        }
    }

    // Add new layer
    const handleAddLayer = () => {
        if (!clip) return

        const newLayer = new ColorGradeLayer({
            name: `Layer ${clipLayers.length + 1}`
        })
        addColorLayer(clip.id, newLayer)
    }

    // Render mask overlay on canvas
    useEffect(() => {
        if (!maskOverlay || !canvasRef.current || !videoRef.current) return

        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        const video = videoRef.current

        canvas.width = video.videoWidth
        canvas.height = video.videoHeight

        // Draw mask with highlight color
        const imageData = ctx.createImageData(canvas.width, canvas.height)
        const maskData = maskOverlay.data

        for (let i = 0; i < maskData.length; i++) {
            const alpha = maskData[i]
            const pixelIndex = i * 4

            // Cyan highlight for masked areas
            imageData.data[pixelIndex] = 0
            imageData.data[pixelIndex + 1] = 255
            imageData.data[pixelIndex + 2] = 255
            imageData.data[pixelIndex + 3] = alpha * 0.5 // Semi-transparent
        }

        ctx.putImageData(imageData, 0, 0)
    }, [maskOverlay])

    if (!clip) {
        return (
            <div className="advanced-color-panel">
                <div className="no-clip-message">
                    <PaletteIcon size={48} />
                    <p>Select a clip to begin color grading</p>
                </div>
            </div>
        )
    }

    return (
        <div className="advanced-color-panel">
            {/* AI Quick Actions Bar */}
            <div className="quick-actions-bar">
                <button
                    className={`action-btn ${colorGrading.selectedMaskType === 'subject' ? 'active' : ''}`}
                    onClick={handleDetectSubject}
                    disabled={isDetecting}
                    title="Detect Subject (AI)"
                >
                    <User size={16} />
                    <span>Subject</span>
                    {isDetecting && colorGrading.selectedMaskType === 'subject' && (
                        <span className="detecting">...</span>
                    )}
                </button>

                <button
                    className={`action-btn ${colorGrading.selectedMaskType === 'background' ? 'active' : ''}`}
                    onClick={handleDetectBackground}
                    disabled={isDetecting}
                    title="Detect Background (AI)"
                >
                    <Mountain size={16} />
                    <span>Background</span>
                    {isDetecting && colorGrading.selectedMaskType === 'background' && (
                        <span className="detecting">...</span>
                    )}
                </button>

                <button
                    className={`action-btn ${colorGrading.selectedMaskType === 'skin' ? 'active' : ''}`}
                    onClick={handleDetectSkinTones}
                    disabled={isDetecting}
                    title="Detect Skin Tones (AI)"
                >
                    <Droplets size={16} />
                    <span>Skin</span>
                    {isDetecting && colorGrading.selectedMaskType === 'skin' && (
                        <span className="detecting">...</span>
                    )}
                </button>

                <button
                    className="action-btn"
                    onClick={handleClearMask}
                    title="Clear Mask"
                    disabled={!maskOverlay}
                >
                    <EyeOff size={16} />
                    <span>Clear</span>
                </button>

                <div className="divider"></div>

                <button
                    className="action-btn auto-grade"
                    title="Auto Color Grade (AI)"
                >
                    <Sparkles size={16} />
                    <span>Auto Grade</span>
                </button>
            </div>

            {/* Smart Presets */}
            <div className="presets-bar">
                {Object.keys(ColorPresets).map(key => (
                    <button
                        key={key}
                        className="preset-btn"
                        onClick={() => handleApplyPreset(key)}
                        title={ColorPresets[key].name}
                    >
                        {ColorPresets[key].name}
                    </button>
                ))}
            </div>

            {/* Main Content Area */}
            <div className="color-content-area">
                {/* Large Video Preview */}
                <div className="large-preview">
                    <div className="preview-viewport">
                        <video
                            ref={videoRef}
                            src={clip.fileUrl}
                            style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'contain',
                                backgroundColor: '#000',
                                ...getAppliedColorStyle()
                            }}
                        />
                        {/* Mask Overlay Canvas */}
                        {maskOverlay && (
                            <canvas
                                ref={canvasRef}
                                className="mask-overlay-canvas"
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    width: '100%',
                                    height: '100%',
                                    pointerEvents: 'none',
                                    objectFit: 'contain'
                                }}
                            />
                        )}
                    </div>

                    {/* Preview Controls */}
                    <div className="preview-controls">
                        <button
                            className="control-btn"
                            onClick={toggleBeforeAfter}
                            title="Before/After Comparison"
                        >
                            <Eye size={14} />
                            {colorGrading.beforeAfterMode ? 'After' : 'Before & After'}
                        </button>

                        <div className="mask-indicator">
                            {colorGrading.selectedMaskType !== 'none' && (
                                <span className="mask-active">
                                    <Circle size={8} fill="cyan" stroke="cyan" />
                                    Mask: {colorGrading.selectedMaskType}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Color Tools Panel */}
                <div className="color-tools-panel">
                    {/* Tabs */}
                    <div className="tools-tabs">
                        <button
                            className={`tab ${activeTab === 'basic' ? 'active' : ''}`}
                            onClick={() => setActiveTab('basic')}
                        >
                            Basic
                        </button>
                        <button
                            className={`tab ${activeTab === 'wheels' ? 'active' : ''}`}
                            onClick={() => setActiveTab('wheels')}
                        >
                            Wheels
                        </button>
                        <button
                            className={`tab ${activeTab === 'curves' ? 'active' : ''}`}
                            onClick={() => setActiveTab('curves')}
                        >
                            Curves
                        </button>
                        <button
                            className={`tab ${activeTab === 'hsl' ? 'active' : ''}`}
                            onClick={() => setActiveTab('hsl')}
                        >
                            HSL
                        </button>
                        <button
                            className={`tab ${activeTab === 'creative' ? 'active' : ''}`}
                            onClick={() => setActiveTab('creative')}
                        >
                            Creative
                        </button>
                    </div>

                    {/* Tool Content */}
                    <div className="tools-content">
                        {activeTab === 'basic' && currentLayer && (
                            <BasicColorControls
                                adjustments={currentLayer.adjustments.basic}
                                onChange={handleBasicChange}
                            />
                        )}

                        {activeTab === 'wheels' && currentLayer && (
                            <ColorWheels
                                wheels={currentLayer.adjustments.wheels}
                                onChange={handleWheelsChange}
                            />
                        )}

                        {activeTab === 'curves' && currentLayer && (
                            <CurvesEditor
                                curves={currentLayer.adjustments.curves}
                                onChange={handleCurvesChange}
                            />
                        )}

                        {activeTab === 'hsl' && (
                            <div style={{ padding: '20px', textAlign: 'center', color: '#888' }}>
                                <PaletteIcon size={32} />
                                <p>HSL Panel coming soon</p>
                            </div>
                        )}

                        {activeTab === 'creative' && (
                            <div style={{ padding: '20px', textAlign: 'center', color: '#888' }}>
                                <Wand2 size={32} />
                                <p>Creative Tools coming soon</p>
                            </div>
                        )}
                    </div>

                    {/* Layer Stack */}
                    <div className="layer-stack">
                        <div className="layer-header">
                            <span>Layers</span>
                            <button onClick={handleAddLayer} className="add-layer-btn">
                                <Plus size={14} />
                            </button>
                        </div>
                        <div className="layer-list">
                            {clipLayers.map((layer, index) => (
                                <div
                                    key={layer.id}
                                    className={`layer-item ${layer.id === colorGrading.currentLayerId ? 'active' : ''}`}
                                >
                                    <Layers size={12} />
                                    <span>{layer.name}</span>
                                    {layer.mask.type !== 'none' && (
                                        <span className="layer-mask-indicator" title={`Mask: ${layer.mask.type}`}>
                                            <Circle size={6} fill="#00ffff" />
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div >
        </div >
    )
}

// Basic Color Controls Component
const BasicColorControls = ({ adjustments, onChange }) => {
    const controls = [
        { key: 'exposure', label: 'Exposure', min: -5, max: 5, step: 0.1, icon: Sun },
        { key: 'contrast', label: 'Contrast', min: -100, max: 100, step: 1 },
        { key: 'highlights', label: 'Highlights', min: -100, max: 100, step: 1 },
        { key: 'shadows', label: 'Shadows', min: -100, max: 100, step: 1 },
        { key: 'whites', label: 'Whites', min: -100, max: 100, step: 1 },
        { key: 'blacks', label: 'Blacks', min: -100, max: 100, step: 1 },
        { key: 'saturation', label: 'Saturation', min: 0, max: 200, step: 1 },
        { key: 'vibrance', label: 'Vibrance', min: -100, max: 100, step: 1 },
        { key: 'temperature', label: 'Temperature', min: -100, max: 100, step: 1 },
        { key: 'tint', label: 'Tint', min: -100, max: 100, step: 1 }
    ]

    return (
        <div className="basic-controls">
            {controls.map(control => {
                const Icon = control.icon
                return (
                    <div key={control.key} className="color-control">
                        <div className="control-label">
                            {Icon && <Icon size={12} />}
                            <span>{control.label}</span>
                            <span className="value">{adjustments[control.key]?.toFixed(1) || '0.0'}</span>
                        </div>
                        <input
                            type="range"
                            min={control.min}
                            max={control.max}
                            step={control.step}
                            value={adjustments[control.key] || (control.key === 'saturation' ? 100 : 0)}
                            onChange={(e) => onChange(control.key, e.target.value)}
                            className="color-slider"
                        />
                    </div>
                )
            })}
        </div>
    )
}

export default AdvancedColorPanel
