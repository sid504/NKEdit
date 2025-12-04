import React, { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import './PropertiesPanel.css'

const PropertiesPanel = ({ clip, onClose, onUpdate }) => {
    const [properties, setProperties] = useState({
        scale: clip.properties?.scale ?? 100,
        positionX: clip.properties?.positionX ?? 0,
        positionY: clip.properties?.positionY ?? 0,
        rotation: clip.properties?.rotation ?? 0,
        opacity: clip.properties?.opacity ?? 100,
        volume: clip.properties?.volume ?? 100,
        pan: clip.properties?.pan ?? 0,
    })

    useEffect(() => {
        setProperties({
            scale: clip.properties?.scale ?? 100,
            positionX: clip.properties?.positionX ?? 0,
            positionY: clip.properties?.positionY ?? 0,
            rotation: clip.properties?.rotation ?? 0,
            opacity: clip.properties?.opacity ?? 100,
            volume: clip.properties?.volume ?? 100,
            pan: clip.properties?.pan ?? 0,
        })
    }, [clip])

    const handleChange = (key, value) => {
        const newProps = { ...properties, [key]: Number(value) }
        setProperties(newProps)
        onUpdate({ ...clip, properties: newProps })
    }

    return (
        <div className="properties-panel">
            <div className="properties-header">
                <span>Effect Controls: {clip.name}</span>
                <button onClick={onClose}><X size={14} /></button>
            </div>

            <div className="properties-content">
                {clip.type === 'video' && (
                    <>
                        <div className="property-group">
                            <label>Motion</label>
                            <div className="property-row">
                                <span>Scale</span>
                                <input
                                    type="number"
                                    value={properties.scale}
                                    onChange={(e) => handleChange('scale', e.target.value)}
                                /> %
                            </div>
                            <div className="property-row">
                                <span>Position</span>
                                <input
                                    type="number"
                                    value={properties.positionX}
                                    onChange={(e) => handleChange('positionX', e.target.value)}
                                    placeholder="X"
                                />
                                <input
                                    type="number"
                                    value={properties.positionY}
                                    onChange={(e) => handleChange('positionY', e.target.value)}
                                    placeholder="Y"
                                />
                            </div>
                            <div className="property-row">
                                <span>Rotation</span>
                                <input
                                    type="number"
                                    value={properties.rotation}
                                    onChange={(e) => handleChange('rotation', e.target.value)}
                                /> °
                            </div>
                        </div>

                        <div className="property-group">
                            <label>Opacity</label>
                            <div className="property-row">
                                <span>Opacity</span>
                                <input
                                    type="number"
                                    value={properties.opacity}
                                    onChange={(e) => handleChange('opacity', e.target.value)}
                                    min="0" max="100"
                                /> %
                            </div>
                        </div>
                    </>
                )}

                {(clip.type === 'audio' || clip.type === 'video') && (
                    <div className="property-group">
                        <label>Audio</label>
                        <div className="property-row">
                            <span>Volume</span>
                            <input
                                type="number"
                                value={properties.volume}
                                onChange={(e) => handleChange('volume', e.target.value)}
                            /> %
                        </div>
                        <div className="property-row">
                            <span>Pan</span>
                            <input
                                type="number"
                                value={properties.pan}
                                onChange={(e) => handleChange('pan', e.target.value)}
                                min="-100" max="100"
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default PropertiesPanel
