import React, { useState, useEffect } from 'react'
import { X, RotateCcw } from 'lucide-react'
import './ColorPanel.css'

const ColorPanel = ({ clip, onClose, onUpdate }) => {
    const [color, setColor] = useState({
        exposure: clip.properties?.color?.exposure ?? 0,
        contrast: clip.properties?.color?.contrast ?? 0,
        highlights: clip.properties?.color?.highlights ?? 0,
        shadows: clip.properties?.color?.shadows ?? 0,
        saturation: clip.properties?.color?.saturation ?? 100,
        vignette: clip.properties?.color?.vignette ?? 0,
    })

    useEffect(() => {
        setColor({
            exposure: clip.properties?.color?.exposure ?? 0,
            contrast: clip.properties?.color?.contrast ?? 0,
            highlights: clip.properties?.color?.highlights ?? 0,
            shadows: clip.properties?.color?.shadows ?? 0,
            saturation: clip.properties?.color?.saturation ?? 100,
            vignette: clip.properties?.color?.vignette ?? 0,
        })
    }, [clip])

    const handleChange = (key, value) => {
        const newColor = { ...color, [key]: Number(value) }
        setColor(newColor)
        onUpdate({
            ...clip,
            properties: {
                ...clip.properties,
                color: newColor
            }
        })
    }

    const handleReset = () => {
        const defaultColor = {
            exposure: 0,
            contrast: 0,
            highlights: 0,
            shadows: 0,
            saturation: 100,
            vignette: 0
        }
        setColor(defaultColor)
        onUpdate({
            ...clip,
            properties: {
                ...clip.properties,
                color: defaultColor
            }
        })
    }

    return (
        <div className="color-panel">
            <div className="color-header">
                <span>Lumetri Color: {clip.name}</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={handleReset} title="Reset All"><RotateCcw size={12} /></button>
                    <button onClick={onClose}><X size={14} /></button>
                </div>
            </div>

            <div className="color-content">
                <div className="color-group">
                    <label>Basic Correction</label>

                    <div className="color-control">
                        <div className="control-label">
                            <span>Exposure</span>
                            <span className="value">{color.exposure}</span>
                        </div>
                        <input
                            type="range"
                            min="-5" max="5" step="0.1"
                            value={color.exposure}
                            onChange={(e) => handleChange('exposure', e.target.value)}
                        />
                    </div>

                    <div className="color-control">
                        <div className="control-label">
                            <span>Contrast</span>
                            <span className="value">{color.contrast}</span>
                        </div>
                        <input
                            type="range"
                            min="-100" max="100" step="1"
                            value={color.contrast}
                            onChange={(e) => handleChange('contrast', e.target.value)}
                        />
                    </div>

                    <div className="color-control">
                        <div className="control-label">
                            <span>Highlights</span>
                            <span className="value">{color.highlights}</span>
                        </div>
                        <input
                            type="range"
                            min="-100" max="100" step="1"
                            value={color.highlights}
                            onChange={(e) => handleChange('highlights', e.target.value)}
                        />
                    </div>

                    <div className="color-control">
                        <div className="control-label">
                            <span>Shadows</span>
                            <span className="value">{color.shadows}</span>
                        </div>
                        <input
                            type="range"
                            min="-100" max="100" step="1"
                            value={color.shadows}
                            onChange={(e) => handleChange('shadows', e.target.value)}
                        />
                    </div>

                    <div className="color-control">
                        <div className="control-label">
                            <span>Saturation</span>
                            <span className="value">{color.saturation}</span>
                        </div>
                        <input
                            type="range"
                            min="0" max="200" step="1"
                            value={color.saturation}
                            onChange={(e) => handleChange('saturation', e.target.value)}
                        />
                    </div>
                </div>

                <div className="color-group">
                    <label>Creative</label>
                    <div className="color-control">
                        <div className="control-label">
                            <span>Vignette</span>
                            <span className="value">{color.vignette || 0}</span>
                        </div>
                        <input
                            type="range"
                            min="0" max="100" step="1"
                            value={color.vignette || 0}
                            onChange={(e) => handleChange('vignette', e.target.value)}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ColorPanel
