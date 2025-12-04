import React, { useRef, useEffect, useState } from 'react'
import {
    Play,
    Pause,
    ChevronLeft,
    ChevronRight
} from 'lucide-react'
import { useEditorStore } from '../store/editorStore'
import './SourceMonitor.css'

const SourceMonitor = () => {
    const { sourceClip, sourceState, updateSourceState, addClipToTrack, timeline } = useEditorStore()
    const videoRef = useRef(null)
    const [currentTime, setCurrentTime] = useState(0)

    useEffect(() => {
        if (videoRef.current && sourceClip) {
            if (sourceState.isPlaying) {
                videoRef.current.play().catch(e => console.log("Play error:", e))
            } else {
                videoRef.current.pause()
            }
        }
    }, [sourceState.isPlaying, sourceClip])

    const togglePlay = () => {
        updateSourceState({ isPlaying: !sourceState.isPlaying })
    }

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            setCurrentTime(videoRef.current.currentTime)
            updateSourceState({ currentTime: videoRef.current.currentTime })
        }
    }

    const handleLoadedMetadata = () => {
        if (videoRef.current && sourceClip) {
            const duration = videoRef.current.duration
            updateSourceState({
                currentTime: 0,
                isPlaying: false,
                inPoint: 0,
                outPoint: duration
            })
        }
    }

    const formatTime = (seconds) => {
        if (!seconds || isNaN(seconds)) return "00:00:00:00"
        const h = Math.floor(seconds / 3600)
        const m = Math.floor((seconds % 3600) / 60)
        const s = Math.floor(seconds % 60)
        const f = Math.floor((seconds % 1) * 30)
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}:${f.toString().padStart(2, '0')}`
    }

    const stepForward = () => {
        if (videoRef.current) {
            videoRef.current.currentTime = Math.min(
                videoRef.current.currentTime + (1 / 30),
                videoRef.current.duration
            )
        }
    }

    const stepBackward = () => {
        if (videoRef.current) {
            videoRef.current.currentTime = Math.max(videoRef.current.currentTime - (1 / 30), 0)
        }
    }

    const setInPoint = () => {
        updateSourceState({ inPoint: currentTime })
    }

    const setOutPoint = () => {
        updateSourceState({ outPoint: currentTime })
    }

    const insertToTimeline = () => {
        if (!sourceClip) return

        const inPoint = sourceState.inPoint || 0
        const outPoint = sourceState.outPoint || sourceClip.durationSec || 10
        const duration = outPoint - inPoint
        const clipId = Date.now()

        // Video clip to V1
        const videoClip = {
            id: clipId,
            name: sourceClip.name,
            start: timeline.currentTime || 0,
            duration: duration,
            type: 'video',
            fileUrl: sourceClip.url,
            inPoint: inPoint,
            linkedClipId: clipId + 1, // Link to audio clip
            durationSec: sourceClip.type === 'image' ? null : sourceClip.durationSec
        }

        // Audio clip to A1 (for video files with audio)
        const audioClip = {
            id: clipId + 1,
            name: sourceClip.name + ' (Audio)',
            start: timeline.currentTime || 0,
            duration: duration,
            type: 'audio',
            fileUrl: sourceClip.url,
            inPoint: inPoint,
            linkedClipId: clipId, // Link to video clip
            durationSec: sourceClip.type === 'image' ? null : sourceClip.durationSec
        }

        // Add to timeline
        addClipToTrack('v1', videoClip)
        if (sourceClip.type === 'video') {
            addClipToTrack('a1', audioClip)
        }
    }

    if (!sourceClip) {
        return (
            <div className="source-monitor-empty">
                <div className="empty-text">No Source Clip</div>
                <div className="empty-subtext">Double-click a media file in the Project Panel</div>
            </div>
        )
    }

    const hasVideoUrl = sourceClip.url || (sourceClip.file && URL.createObjectURL(sourceClip.file))

    return (
        <div className="source-monitor-container">
            <div className="monitor-view">
                {sourceClip.type === 'video' && hasVideoUrl ? (
                    <video
                        ref={videoRef}
                        className="monitor-video"
                        src={sourceClip.url || URL.createObjectURL(sourceClip.file)}
                        onTimeUpdate={handleTimeUpdate}
                        onLoadedMetadata={handleLoadedMetadata}
                        onEnded={() => updateSourceState({ isPlaying: false })}
                    />
                ) : sourceClip.type === 'audio' && hasVideoUrl ? (
                    <div className="monitor-audio">
                        <audio
                            ref={videoRef}
                            src={sourceClip.url || URL.createObjectURL(sourceClip.file)}
                            onTimeUpdate={handleTimeUpdate}
                            onLoadedMetadata={handleLoadedMetadata}
                            onEnded={() => updateSourceState({ isPlaying: false })}
                        />
                        <div className="audio-waveform-placeholder">
                            <div style={{ marginTop: '16px', fontSize: '14px' }}>{sourceClip.name}</div>
                        </div>
                    </div>
                ) : sourceClip.type === 'image' && hasVideoUrl ? (
                    <img
                        className="monitor-image"
                        src={sourceClip.url || URL.createObjectURL(sourceClip.file)}
                        alt={sourceClip.name}
                    />
                ) : (
                    <div className="monitor-placeholder">
                        <div>Unable to preview</div>
                        <div style={{ fontSize: '10px', marginTop: '8px', color: '#666' }}>{sourceClip.name}</div>
                    </div>
                )}
            </div>

            {/* In/Out Markers */}
            <div className="in-out-markers">
                <button
                    className="in-out-btn"
                    onClick={setInPoint}
                    title="Mark In (I)"
                >
                    <span className="marker-label">IN</span>
                    <span className="marker-time">{formatTime(sourceState.inPoint || 0)}</span>
                </button>
                <button
                    className="in-out-btn"
                    onClick={setOutPoint}
                    title="Mark Out (O)"
                >
                    <span className="marker-label">OUT</span>
                    <span className="marker-time">{formatTime(sourceState.outPoint || sourceClip.durationSec || 0)}</span>
                </button>
            </div>

            {/* Insert/Overwrite Buttons */}
            <div className="insert-overwrite-controls">
                <button
                    className="insert-btn"
                    onClick={insertToTimeline}
                    title="Insert (,)"
                >
                    Insert
                </button>
                <button
                    className="overwrite-btn"
                    onClick={insertToTimeline}
                    title="Overwrite (.)"
                >
                    Overwrite
                </button>
            </div>

            <div className="monitor-controls">
                <div className="time-display left">
                    {formatTime(currentTime)}
                </div>

                <div className="transport-controls">
                    <button className="transport-btn" onClick={stepBackward} title="Step Backward (←)">
                        <ChevronLeft size={14} />
                    </button>
                    <button className="transport-btn" onClick={togglePlay} title="Play/Pause (Space)">
                        {sourceState.isPlaying ? <Pause size={16} /> : <Play size={16} />}
                    </button>
                    <button className="transport-btn" onClick={stepForward} title="Step Forward (→)">
                        <ChevronRight size={14} />
                    </button>
                </div>

                <div className="time-display right">
                    {formatTime(sourceClip.durationSec || 0)}
                </div>
            </div>

            <div className="scrub-bar" onClick={(e) => {
                if (videoRef.current) {
                    const rect = e.currentTarget.getBoundingClientRect()
                    const percent = (e.clientX - rect.left) / rect.width
                    videoRef.current.currentTime = percent * videoRef.current.duration
                }
            }}>
                <div
                    className="scrub-progress"
                    style={{ width: `${(currentTime / (sourceClip.durationSec || 1)) * 100}%` }}
                />
                {/* In/Out markers on scrub bar */}
                {sourceState.inPoint !== null && sourceState.inPoint !== undefined && (
                    <div
                        className="in-marker"
                        style={{ left: `${((sourceState.inPoint || 0) / (sourceClip.durationSec || 1)) * 100}%` }}
                    />
                )}
                {sourceState.outPoint && (
                    <div
                        className="out-marker"
                        style={{ left: `${((sourceState.outPoint || sourceClip.durationSec || 0) / (sourceClip.durationSec || 1)) * 100}%` }}
                    />
                )}
            </div>
        </div>
    )
}

export default SourceMonitor
