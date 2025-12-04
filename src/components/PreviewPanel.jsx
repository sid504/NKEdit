import React, { useRef, useEffect, useState } from 'react'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  Maximize2,
  Settings
} from 'lucide-react'
import { useEditorStore } from '../store/editorStore'
import './PreviewPanel.css'

const PreviewPanel = () => {
  const { timeline, updateTimeline, colorGrading } = useEditorStore()
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [resolution, setResolution] = useState('full')
  const animationFrameRef = useRef(null)
  const lastTimeRef = useRef(0)

  // Find active video clip at current time
  const getActiveVideoClip = () => {
    const currentTime = timeline.currentTime || 0

    for (let track of timeline.tracks) {
      if (track.type !== 'video') continue

      for (let clip of track.clips) {
        const clipStart = clip.start || 0
        const clipEnd = clipStart + (clip.duration || 0)

        if (currentTime >= clipStart && currentTime < clipEnd) {
          return { ...clip, localTime: currentTime - clipStart + (clip.inPoint || 0) }
        }
      }
    }

    return null
  }

  // Render video frame
  useEffect(() => {
    const activeClip = getActiveVideoClip()

    if (activeClip && activeClip.fileUrl && videoRef.current) {
      // Set video source if changed
      if (videoRef.current.src !== activeClip.fileUrl) {
        videoRef.current.src = activeClip.fileUrl
      }

      // Seek to correct time in clip
      if (Math.abs(videoRef.current.currentTime - activeClip.localTime) > 0.1) {
        videoRef.current.currentTime = activeClip.localTime
      }
    }
  }, [timeline.currentTime, timeline.tracks])

  // Playback loop
  useEffect(() => {
    if (isPlaying) {
      const animate = (currentTime) => {
        const deltaTime = (currentTime - lastTimeRef.current) / 1000
        lastTimeRef.current = currentTime

        const newTime = Math.min((timeline.currentTime || 0) + deltaTime, timeline.duration || 0)
        updateTimeline({ currentTime: newTime })

        // Stop at end
        if (newTime >= (timeline.duration || 0)) {
          setIsPlaying(false)
          return
        }

        animationFrameRef.current = requestAnimationFrame(animate)
      }

      lastTimeRef.current = performance.now()
      animationFrameRef.current = requestAnimationFrame(animate)
    } else {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [isPlaying, timeline.currentTime, timeline.duration])

  const togglePlay = () => {
    setIsPlaying(!isPlaying)
  }

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "00:00:00:00"
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    const f = Math.floor((seconds % 1) * 30)
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}:${f.toString().padStart(2, '0')}`
  }

  const goToStart = () => {
    updateTimeline({ currentTime: 0 })
    setIsPlaying(false)
  }

  const goToEnd = () => {
    updateTimeline({ currentTime: timeline.duration || 0 })
    setIsPlaying(false)
  }

  // Apply color grading layers to get combined adjustments
  const getColorGradeStyle = (clip) => {
    if (!clip) return {}

    // Get all enabled layers for this clip
    const clipLayers = colorGrading.layers[clip.id] || []
    const enabledLayers = clipLayers.filter(layer => layer.enabled)

    // If no layers, use default or legacy clip properties
    if (enabledLayers.length === 0) {
      return {
        filter: `brightness(${1 + (clip.properties?.color?.exposure ?? 0) / 5}) contrast(${100 + (clip.properties?.color?.contrast ?? 0)}%) saturate(${clip.properties?.color?.saturation ?? 100}%)`
      }
    }

    // Combine all layer adjustments (simplified - just use first layer for now)
    // In production, this would composite all layers with blend modes
    const layer = enabledLayers[0]
    const basic = layer.adjustments.basic

    // Calculate filter values
    const exposure = basic.exposure || 0
    const contrast = basic.contrast || 0
    const highlights = basic.highlights || 0
    const shadows = basic.shadows || 0
    const saturation = basic.saturation || 100
    const temperature = basic.temperature || 0
    const tint = basic.tint || 0

    // Convert adjustments to CSS filters
    // Exposure: -5 to +5 -> brightness 0.5 to 1.5
    const brightness = Math.max(0.1, 1 + (exposure / 5))

    // Contrast: -100 to +100 -> 0% to 200%
    const contrastValue = Math.max(0, 100 + contrast)

    // Saturation: 0 to 200 -> 0% to 200%
    const saturationValue = Math.max(0, saturation)

    // Temperature & Tint (simplified using hue-rotate and sepia)
    const hueRotate = temperature * 0.5 // Approximate
    const sepiaEffect = Math.abs(temperature) * 0.003 // Subtle sepia for warmth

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

  // Check if clip has vignette
  const getVignetteOverlay = (clip) => {
    if (!clip) return null

    const clipLayers = colorGrading.layers[clip.id] || []
    const enabledLayers = clipLayers.filter(layer => layer.enabled)

    if (enabledLayers.length === 0) {
      return clip.properties?.color?.vignette || 0
    }

    const layer = enabledLayers[0]
    return layer.adjustments.creative.vignette || 0
  }

  // State for color style (will update when colorGrading changes)
  const [colorStyle, setColorStyle] = useState({})
  const [vignetteAmount, setVignetteAmount] = useState(0)

  const activeClip = getActiveVideoClip()

  // Update color style whenever activeClip or colorGrading changes
  useEffect(() => {
    if (activeClip) {
      const newStyle = getColorGradeStyle(activeClip)
      const newVignette = getVignetteOverlay(activeClip)

      setColorStyle(newStyle)
      setVignetteAmount(newVignette)
    } else {
      setColorStyle({})
      setVignetteAmount(0)
    }
  }, [activeClip?.id, JSON.stringify(colorGrading.layers[activeClip?.id]), colorGrading.currentLayerId])


  return (
    <div className="preview-panel-container">
      <div className="preview-header">
        <span className="preview-title">Program Monitor</span>
        <div className="preview-controls-right">
          <select
            className="resolution-select"
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
          >
            <option value="full">Full</option>
            <option value="half">1/2</option>
            <option value="quarter">1/4</option>
          </select>
          <button className="preview-btn" title="Settings">
            <Settings size={14} />
          </button>
        </div>
      </div>

      <div className="preview-viewport">
        {activeClip && activeClip.fileUrl ? (
          <>
            <video
              ref={videoRef}
              src={activeClip.fileUrl}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                width: 'auto',
                height: 'auto',
                objectFit: 'contain',
                display: 'block',
                backgroundColor: '#000',
                transform: `scale(${(activeClip.properties?.scale ?? 100) / 100}) translate(${activeClip.properties?.positionX ?? 0}px, ${activeClip.properties?.positionY ?? 0}px) rotate(${activeClip.properties?.rotation ?? 0}deg)`,
                opacity: (activeClip.properties?.opacity ?? 100) / 100,
                ...colorStyle
              }}
            />
            {/* Vignette Overlay */}
            {(vignetteAmount > 0) && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  pointerEvents: 'none',
                  background: `radial-gradient(circle, transparent ${100 - vignetteAmount}%, black 150%)`,
                  mixBlendMode: 'multiply'
                }}
              />
            )}
          </>
        ) : (
          <div className="preview-empty">
            <p>No clip loaded</p>
          </div>
        )}
      </div>

      <div className="preview-transport">
        <div className="transport-left">
          <span className="timecode-display">{formatTime(timeline.currentTime || 0)}</span>
        </div>

        <div className="transport-center">
          <button className="transport-btn" onClick={goToStart} title="Go to Start (Home)">
            <SkipBack size={14} />
          </button>
          <button className="transport-btn play-btn" onClick={togglePlay} title="Play/Pause (Space)">
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button className="transport-btn" onClick={goToEnd} title="Go to End (End)">
            <SkipForward size={14} />
          </button>
        </div>

        <div className="transport-right">
          <span className="timecode-display">{formatTime(timeline.duration || 0)}</span>
        </div>
      </div>
    </div >
  )
}

export default PreviewPanel
