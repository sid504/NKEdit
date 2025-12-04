import React, { useRef, useState, useEffect } from 'react'
import { useEditorStore } from '../store/editorStore'
import PropertiesPanel from './PropertiesPanel'
import ColorPanel from './ColorPanel'
import {
  MousePointer2,
  Scissors,
  LinkIcon,
  UnlinkIcon,
  Lock,
  Unlock,
  Volume2,
  VolumeX,
  Eye,
  EyeOff
} from 'lucide-react'
import KeyframeEditor from './KeyframeEditor'
import './Timeline.css'

const Timeline = () => {
  const {
    timeline,
    updateTimeline,
    addClipToTrack,
    addLinkedClips,
    toggleTrackLock,
    toggleTrackMute,
    toggleTrackVisible,
    activeTool,
    splitClip,
    updateClipPosition,
    moveClipToTrack,
    unlinkClips,
    linkClips,
    removeClipFromTrack,
    deleteSelectedClip,
    cutAtPlayhead,
    undo,
    redo
  } = useEditorStore()

  const tracksRef = useRef(null)
  const [contextMenu, setContextMenu] = useState(null)
  const [selectedClip, setSelectedClip] = useState(null)
  const [selectedGap, setSelectedGap] = useState(null) // { trackId, start, end }
  const [draggedClip, setDraggedClip] = useState(null)
  const [editingKeyframes, setEditingKeyframes] = useState(null) // { clip, property }
  const [editingProperties, setEditingProperties] = useState(null) // Clip object
  const [editingColor, setEditingColor] = useState(null) // Clip object

  const handleClipDoubleClick = (clip) => {
    setEditingProperties(clip)
  }

  // Resize state
  const [isResizing, setIsResizing] = useState(false)
  const [resizeState, setResizeState] = useState(null) // { edge: 'left'|'right', clip, linkedClip, startX, originalStart, originalDuration, originalInPoint }


  const handleDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }

  const handleDrop = (e, trackId) => {
    e.preventDefault()
    const data = e.dataTransfer.getData('application/json')
    if (!data) return

    const item = JSON.parse(data)

    // Get the tracks-area element to calculate correct offset
    const tracksArea = tracksRef.current
    if (!tracksArea) return

    const rect = tracksArea.getBoundingClientRect()
    const scrollLeft = tracksArea.scrollLeft
    const offsetX = e.clientX - rect.left + scrollLeft
    const startTime = Math.max(0, offsetX / timeline.zoom)

    const durationSec = item.durationSec || 10
    const clipId = Date.now()

    if (item.type === 'video') {
      const videoClip = {
        id: clipId,
        name: item.name,
        start: startTime,
        duration: durationSec,
        type: 'video',
        fileUrl: item.url,
        linkedClipId: clipId + 1,
        durationSec: item.durationSec
      }

      const audioClip = {
        id: clipId + 1,
        name: item.name + ' (Audio)',
        start: startTime,
        duration: durationSec,
        type: 'audio',
        fileUrl: item.url,
        linkedClipId: clipId,
        durationSec: item.durationSec
      }

      addLinkedClips('v1', videoClip, 'a1', audioClip)
    } else {
      const newClip = {
        id: clipId,
        name: item.name,
        start: startTime,
        duration: durationSec,
        type: item.type,
        fileUrl: item.url,
        durationSec: item.type === 'image' ? null : item.durationSec // Images have no max duration
      }

      addClipToTrack(trackId, newClip)
    }
  }

  const handleTimeClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const scrollLeft = tracksRef.current ? tracksRef.current.scrollLeft : 0
    const offsetX = e.clientX - rect.left + scrollLeft
    const newTime = offsetX / timeline.zoom
    updateTimeline({ currentTime: newTime })
  }

  const renderRuler = () => {
    const ticks = []
    const duration = Math.max(600, timeline.duration + 60)
    const zoom = timeline.zoom

    // Dynamic intervals based on zoom - higher zoom = more detail
    let majorInterval, mediumInterval, minorInterval

    if (zoom < 15) {
      // Very zoomed out: 1 minute labels
      majorInterval = 60
      mediumInterval = 10
      minorInterval = 5
    } else if (zoom < 25) {
      // Zoomed out: 30 second labels
      majorInterval = 30
      mediumInterval = 5
      minorInterval = 1
    } else if (zoom < 40) {
      // Medium: 15 second labels
      majorInterval = 15
      mediumInterval = 1
      minorInterval = 0.5
    } else if (zoom < 60) {
      // Medium-in: 10 second labels
      majorInterval = 10
      mediumInterval = 1
      minorInterval = 0.25
    } else {
      // Zoomed in: 5 second labels with frame detail
      majorInterval = 5
      mediumInterval = 1
      minorInterval = 0.1
    }

    // Generate ticks
    for (let i = 0; i <= duration; i += minorInterval) {
      const isMajor = Math.abs(i % majorInterval) < 0.01
      const isMedium = Math.abs(i % mediumInterval) < 0.01

      let tickClass = 'minor'
      let tickHeight = 6

      if (isMajor) {
        tickClass = 'major'
        tickHeight = 14
      } else if (isMedium) {
        tickClass = 'medium'
        tickHeight = 10
      }

      ticks.push(
        <div
          key={i}
          className={`ruler-tick ${tickClass}`}
          style={{
            left: i * zoom,
            height: tickHeight + 'px'
          }}
        >
          {isMajor && <span className="ruler-label">{formatTime(i)}</span>}
        </div>
      )
    }
    return ticks
  }

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    const formattedS = s < 10 ? '0' + s : s
    return m + ':' + formattedS
  }

  const handleClipClick = (e, trackId, clip) => {
    e.stopPropagation()

    if (activeTool === 'razor') {
      splitClip(trackId, clip.id, timeline.currentTime)
    } else if (activeTool === 'selection') {
      const selectedClips = [{ trackId, clip }]

      if (clip.linkedClipId) {
        for (let track of timeline.tracks) {
          const linkedClip = track.clips.find(c => c.id === clip.linkedClipId)
          if (linkedClip) {
            selectedClips.push({ trackId: track.id, clip: linkedClip })
            break
          }
        }
      }

      setSelectedClip(selectedClips)
      console.log('Selected clips:', selectedClips.map(s => s.clip.name))
    }
  }

  const handleClipRightClick = (e, trackId, clip) => {
    e.preventDefault()
    e.stopPropagation()

    setSelectedClip({ trackId, clip })
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      trackId,
      clip
    })
  }

  const handleClipDragStart = (e, trackId, clip) => {
    if (activeTool !== 'selection') {
      e.preventDefault()
      return
    }

    setDraggedClip({ trackId, clip })
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', clip.id)
  }

  const handleClipDragEnd = (e) => {
    setDraggedClip(null)
  }

  // Resize Handlers
  const handleResizeStart = (e, edge, clip) => {
    e.preventDefault()
    e.stopPropagation()

    // Find linked clip if any
    let linkedClip = null
    if (clip.linkedClipId) {
      for (let track of timeline.tracks) {
        const found = track.clips.find(c => c.id === clip.linkedClipId)
        if (found) {
          linkedClip = found
          break
        }
      }
    }

    setIsResizing(true)
    setResizeState({
      edge,
      clip,
      linkedClip,
      startX: e.clientX,
      originalStart: clip.start,
      originalDuration: clip.duration,
      originalInPoint: clip.inPoint || 0,
      // Store linked clip original values too
      linkedOriginalStart: linkedClip ? linkedClip.start : 0,
      linkedOriginalDuration: linkedClip ? linkedClip.duration : 0,
      linkedOriginalInPoint: linkedClip ? (linkedClip.inPoint || 0) : 0
    })
  }

  useEffect(() => {
    const handleWindowMouseMove = (e) => {
      if (!isResizing || !resizeState) return

      const deltaPixels = e.clientX - resizeState.startX
      const deltaTime = deltaPixels / timeline.zoom

      const { edge, clip, linkedClip } = resizeState

      let newStart = clip.start
      let newDuration = clip.duration
      let newInPoint = clip.inPoint || 0

      // Calculate new values for the primary clip
      if (edge === 'right') {
        newDuration = Math.max(0.1, resizeState.originalDuration + deltaTime)
        // Check if we exceed media duration if available
        if (clip.durationSec && (newInPoint + newDuration > clip.durationSec)) {
          newDuration = clip.durationSec - newInPoint
        }
      } else {
        // Left edge resizing
        const maxLeftDelta = resizeState.originalDuration - 0.1 // Prevent duration < 0.1
        const effectiveDeltaTime = Math.min(deltaTime, maxLeftDelta)

        // Prevent start < 0
        if (resizeState.originalStart + effectiveDeltaTime < 0) {
          newStart = 0
          newDuration = resizeState.originalDuration + resizeState.originalStart
          newInPoint = resizeState.originalInPoint - resizeState.originalStart
        } else {
          newStart = resizeState.originalStart + effectiveDeltaTime
          newDuration = resizeState.originalDuration - effectiveDeltaTime
          newInPoint = resizeState.originalInPoint + effectiveDeltaTime
        }

        // Prevent inPoint < 0
        if (newInPoint < 0) {
          newInPoint = 0
          newStart = resizeState.originalStart - resizeState.originalInPoint
          newDuration = resizeState.originalDuration + resizeState.originalInPoint
        }
      }

      // Update clips in timeline
      const updatedTracks = timeline.tracks.map(track => {
        const updatedClips = track.clips.map(c => {
          if (c.id === clip.id) {
            return { ...c, start: newStart, duration: newDuration, inPoint: newInPoint }
          }
          if (linkedClip && c.id === linkedClip.id) {
            // Apply same logic to linked clip
            if (edge === 'right') {
              let linkedDuration = Math.max(0.1, resizeState.linkedOriginalDuration + deltaTime)
              if (c.durationSec && (resizeState.linkedOriginalInPoint + linkedDuration > c.durationSec)) {
                linkedDuration = c.durationSec - resizeState.linkedOriginalInPoint
              }
              return { ...c, duration: linkedDuration }
            } else {
              // For left edge, we need to be careful to keep sync
              // We use the same effective delta calculated for the primary clip to keep them in sync
              // But we must respect the linked clip's own limits (start >= 0, inPoint >= 0)

              // Simplification: just mirror the primary clip's delta
              // This assumes they are aligned. If not, we should calculate delta independently but that might desync.
              // Best approach for linked clips (video+audio) is to keep them exactly same duration/start usually.

              return {
                ...c,
                start: newStart, // Assuming they start at same time
                duration: newDuration,
                inPoint: newInPoint // Assuming they have same inPoint structure
              }
            }
          }
          return c
        })
        return { ...track, clips: updatedClips }
      })

      updateTimeline({ tracks: updatedTracks })
    }

    const handleWindowMouseUp = () => {
      if (isResizing) {
        setIsResizing(false)
        setResizeState(null)
      }
    }

    if (isResizing) {
      window.addEventListener('mousemove', handleWindowMouseMove)
      window.addEventListener('mouseup', handleWindowMouseUp)
    }

    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove)
      window.removeEventListener('mouseup', handleWindowMouseUp)
    }
  }, [isResizing, resizeState, timeline.zoom, timeline.tracks, updateTimeline])

  const handleTrackDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleTrackDrop = (e, targetTrackId) => {
    e.preventDefault()

    if (!draggedClip) {
      handleDrop(e, targetTrackId)
      return
    }

    const tracksArea = tracksRef.current
    if (!tracksArea) return

    const rect = tracksArea.getBoundingClientRect()
    const scrollLeft = tracksArea.scrollLeft
    const offsetX = e.clientX - rect.left + scrollLeft
    const newStart = Math.max(0, offsetX / timeline.zoom)

    const { trackId: sourceTrackId, clip } = draggedClip

    console.log('Dropping clip:', clip.name, 'from', sourceTrackId, 'to', targetTrackId, 'at time', newStart)

    moveClipToTrack(sourceTrackId, targetTrackId, clip.id, newStart, true)

    setDraggedClip(null)
  }

  const handleTrackClick = (e, trackId) => {
    if (e.target.classList.contains('timeline-clip') || e.target.closest('.timeline-clip')) {
      return
    }

    const tracksArea = tracksRef.current
    if (!tracksArea) return

    const rect = tracksArea.getBoundingClientRect()
    const scrollLeft = tracksArea.scrollLeft
    const offsetX = e.clientX - rect.left + scrollLeft
    const clickTime = Math.max(0, offsetX / timeline.zoom)

    const track = timeline.tracks.find(t => t.id === trackId)
    if (!track) return

    const sortedClips = [...track.clips].sort((a, b) => a.start - b.start)

    let gapStart = 0
    let gapEnd = clickTime

    for (let i = 0; i < sortedClips.length; i++) {
      const clip = sortedClips[i]
      const clipEnd = clip.start + clip.duration

      if (clickTime >= clip.start && clickTime <= clipEnd) {
        return
      }

      if (clickTime < clip.start) {
        gapEnd = clip.start
        break
      }

      gapStart = clipEnd
      gapEnd = sortedClips[i + 1]?.start || clickTime + 10
    }

    if (sortedClips.length === 0) {
      gapStart = 0
      gapEnd = clickTime + 10
    }

    setSelectedGap({ trackId, start: gapStart, end: gapEnd })
    setSelectedClip(null)
  }

  const deleteSelectedGap = () => {
    if (!selectedGap) return

    const { trackId, start, end } = selectedGap
    const gapDuration = end - start

    const track = timeline.tracks.find(t => t.id === trackId)
    if (!track) return

    // Find all clip IDs that need to move on this track
    const clipsToMove = track.clips.filter(clip => clip.start >= end)
    const clipIdsToMove = new Set(clipsToMove.map(c => c.id))

    // Also include their linked clips
    clipsToMove.forEach(clip => {
      if (clip.linkedClipId) {
        clipIdsToMove.add(clip.linkedClipId)
      }
    })

    // Update ALL tracks (to move linked clips too)
    const updatedTracks = timeline.tracks.map(t => {
      const updatedClips = t.clips.map(clip => {
        // If this clip or its linked clip needs to move
        if (clipIdsToMove.has(clip.id)) {
          return { ...clip, start: clip.start - gapDuration }
        }
        return clip
      })
      return { ...t, clips: updatedClips }
    })

    updateTimeline({ tracks: updatedTracks })
    setSelectedGap(null)
  }

  const handleUnlink = () => {
    if (contextMenu?.clip) {
      unlinkClips(contextMenu.clip.id)
    }
    setContextMenu(null)
  }

  const handleLink = () => {
    setContextMenu(null)
  }

  const handleDelete = () => {
    if (contextMenu) {
      removeClipFromTrack(contextMenu.trackId, contextMenu.clip.id, true)
    }
    setContextMenu(null)
  }

  React.useEffect(() => {
    const handleClick = () => setContextMenu(null)
    if (contextMenu) {
      document.addEventListener('click', handleClick)
      return () => document.removeEventListener('click', handleClick)
    }
  }, [contextMenu])

  React.useEffect(() => {
    const handleDeleteKey = (e) => {
      // Handle gap deletion
      if (selectedGap && e.key === 'Delete') {
        deleteSelectedGap()
        return
      }

      // Handle clip deletion
      if (selectedClip) {
        console.log('Delete key pressed, ripple:', e.detail?.ripple)

        if (Array.isArray(selectedClip)) {
          selectedClip.forEach(({ trackId, clip }) => {
            deleteSelectedClip(trackId, clip.id, e.detail?.ripple || false)
          })
        } else {
          deleteSelectedClip(selectedClip.trackId, selectedClip.clip.id, e.detail?.ripple || false)
        }

        setSelectedClip(null)
      }
    }

    window.addEventListener('deleteSelectedClip', handleDeleteKey)
    window.addEventListener('keydown', handleDeleteKey)
    return () => {
      window.removeEventListener('deleteSelectedClip', handleDeleteKey)
      window.removeEventListener('keydown', handleDeleteKey)
    }
  }, [selectedClip, selectedGap, deleteSelectedClip])

  const isClipLinked = (clip) => {
    return clip.linkedClipId !== null && clip.linkedClipId !== undefined
  }

  // Zoom with mouse wheel
  React.useEffect(() => {
    const handleWheel = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const delta = e.deltaY > 0 ? -5 : 5
        const newZoom = Math.max(10, Math.min(100, timeline.zoom + delta))
        updateTimeline({ zoom: newZoom })
      }
    }

    const tracksArea = tracksRef.current
    if (tracksArea) {
      tracksArea.addEventListener('wheel', handleWheel, { passive: false })
      return () => tracksArea.removeEventListener('wheel', handleWheel)
    }
  }, [timeline.zoom, updateTimeline])

  return (
    <div className="timeline-container">
      <div className="timeline-toolbar">
        <span style={{ fontSize: '10px', color: '#777' }}>Sequence 01</span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '4px', alignItems: 'center' }}>
          <button
            className="zoom-btn"
            onClick={() => updateTimeline({ zoom: Math.max(10, timeline.zoom - 10) })}
            title="Zoom Out"
          >
            -
          </button>
          <span style={{ fontSize: '9px', color: '#999', minWidth: '35px', textAlign: 'center' }}>
            {Math.round(timeline.zoom)}%
          </span>
          <button
            className="zoom-btn"
            onClick={() => updateTimeline({ zoom: Math.min(100, timeline.zoom + 10) })}
            title="Zoom In"
          >
            +
          </button>
        </div>
      </div>

      <div className="timeline-content">
        <div className="track-headers">
          <div style={{ height: '28px', borderBottom: '1px solid #333', backgroundColor: '#1e1e1e' }} />
          {timeline.tracks.map(track => (
            <div key={track.id} className={`track-header ${track.type}`}>
              <div className="track-patch-col">
                {track.id === 'v1' && <div className="patch-btn active">V1</div>}
                {track.id === 'a1' && <div className="patch-btn active">A1</div>}
              </div>

              <div className="track-patch-col">
                <div className={`patch-btn target ${track.id === 'v1' || track.id === 'a1' ? 'active' : ''}`}>{track.id.toUpperCase()}</div>
              </div>

              <div className="track-controls-area">
                <div className="track-name-row">
                  <div className="track-visibility-toggle" onClick={() => track.type === 'video' ? toggleTrackVisible(track.id) : toggleTrackMute(track.id)}>
                    {track.type === 'video'
                      ? (track.visible ? <Eye size={12} /> : <EyeOff size={12} />)
                      : (track.muted ? <VolumeX size={12} /> : <Volume2 size={12} />)
                    }
                  </div>
                  <span className="track-label">{track.name}</span>
                </div>
                <div className="track-buttons-row">
                  <button className={`track-btn lock ${track.locked ? 'active' : ''}`} onClick={() => toggleTrackLock(track.id)}>
                    {track.locked ? <Lock size={10} /> : <Unlock size={10} />}
                  </button>
                  {track.type === 'audio' && (
                    <>
                      <button className="track-btn solo">S</button>
                      <button className="track-btn mic"><MousePointer2 size={10} /></button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="tracks-area" ref={tracksRef}>
          <div className="time-ruler" onClick={handleTimeClick}>
            <div className="ruler-ticks">
              {renderRuler()}
            </div>
            <div
              className="playhead-handle"
              style={{ left: timeline.currentTime * timeline.zoom }}
            />
          </div>

          <div className="tracks-container">
            {timeline.tracks.map(track => (
              <div
                key={track.id}
                className={`timeline-track ${track.type}`}
                onDragOver={handleTrackDragOver}
                onDrop={(e) => handleTrackDrop(e, track.id)}
                onClick={(e) => handleTrackClick(e, track.id)}
              >
                {/* Render selected gap highlight */}
                {selectedGap && selectedGap.trackId === track.id && (
                  <div
                    className="selected-gap"
                    style={{
                      left: selectedGap.start * timeline.zoom,
                      width: (selectedGap.end - selectedGap.start) * timeline.zoom
                    }}
                  />
                )}

                {track.clips.map(clip => {
                  const isSelected = selectedClip && (
                    Array.isArray(selectedClip)
                      ? selectedClip.some(s => s.clip.id === clip.id)
                      : selectedClip.clip?.id === clip.id
                  )

                  return (
                    <div
                      key={clip.id}
                      draggable={activeTool === 'selection'}
                      className={`timeline-clip ${track.type} ${activeTool === 'razor' ? 'razor-cursor' : ''} ${isSelected ? 'selected' : ''}`}
                      style={{
                        left: clip.start * timeline.zoom,
                        width: clip.duration * timeline.zoom
                      }}
                      title={clip.name}
                      onClick={(e) => handleClipClick(e, track.id, clip)}
                      onDoubleClick={() => handleClipDoubleClick(clip)}
                      onContextMenu={(e) => handleClipRightClick(e, track.id, clip)}
                      onDragStart={(e) => handleClipDragStart(e, track.id, clip)}
                      onDragEnd={handleClipDragEnd}
                    >
                      <div className="clip-header">
                        {clip.name}
                        {isClipLinked(clip) && <LinkIcon size={8} style={{ marginLeft: 4 }} />}
                      </div>
                      {/* Resize Handles */}
                      <div
                        className="clip-resize-handle left"
                        onMouseDown={(e) => handleResizeStart(e, 'left', clip)}
                      />
                      <div
                        className="clip-resize-handle right"
                        onMouseDown={(e) => handleResizeStart(e, 'right', clip)}
                      />
                      {track.type === 'audio' && <div className="clip-waveform" />}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>

          <div
            className="playhead-container"
            style={{ left: timeline.currentTime * timeline.zoom }}
          >
            <div className="playhead-line" />
          </div>
        </div>
      </div>

      {contextMenu && (
        <div
          className="context-menu"
          style={{
            position: 'fixed',
            top: contextMenu.y,
            left: contextMenu.x
          }}
        >
          {isClipLinked(contextMenu.clip) ? (
            <div className="context-menu-item" onClick={handleUnlink}>
              <UnlinkIcon size={12} />
              <span>Unlink</span>
            </div>
          ) : (
            <div className="context-menu-item" onClick={handleLink}>
              <LinkIcon size={12} />
              <span>Link</span>
            </div>
          )}
          <div className="context-menu-divider" />
          <div className="context-menu-item" onClick={() => {
            setEditingColor(contextMenu.clip)
            setContextMenu(null)
          }}>
            <span>Lumetri Color...</span>
          </div>
          <div className="context-menu-divider" />
          <div className="context-menu-item" onClick={() => {
            setEditingKeyframes({
              clip: contextMenu.clip,
              property: contextMenu.clip.type === 'audio' ? 'volume' : 'speed'
            })
            setContextMenu(null)
          }}>
            <span>Edit Keyframes...</span>
          </div>
          <div className="context-menu-divider" />
          <div className="context-menu-item" onClick={handleDelete}>
            <span>Delete</span>
          </div>
        </div>
      )}

      {/* Resize Tooltip */}
      {isResizing && resizeState && (
        <div
          className="resize-tooltip"
          style={{
            position: 'fixed',
            top: tracksRef.current?.getBoundingClientRect().top + 40,
            left: resizeState.startX + (resizeState.edge === 'right' ? 20 : -20),
            transform: 'translateX(-50%)'
          }}
        >
          <div className="resize-time">
            {resizeState.edge === 'left' ? 'Start: ' : 'End: '}
            {formatTime(resizeState.edge === 'left' ? resizeState.clip.start : (resizeState.clip.start + resizeState.clip.duration))}
          </div>
          <div className="resize-duration">
            Duration: {formatTime(resizeState.clip.duration)}
          </div>
        </div>
      )}

      {/* Properties Panel */}
      {editingProperties && (
        <PropertiesPanel
          clip={editingProperties}
          onClose={() => setEditingProperties(null)}
          onUpdate={(updatedClip) => {
            const updatedTracks = timeline.tracks.map(track => ({
              ...track,
              clips: track.clips.map(c => c.id === updatedClip.id ? updatedClip : c)
            }))
            updateTimeline({ tracks: updatedTracks })
            setEditingProperties(updatedClip)
          }}
        />
      )}

      {/* Color Panel */}
      {editingColor && (
        <ColorPanel
          clip={editingColor}
          onClose={() => setEditingColor(null)}
          onUpdate={(updatedClip) => {
            const updatedTracks = timeline.tracks.map(track => ({
              ...track,
              clips: track.clips.map(c => c.id === updatedClip.id ? updatedClip : c)
            }))
            updateTimeline({ tracks: updatedTracks })
            setEditingColor(updatedClip)
          }}
        />
      )}

      {/* Keyframe Editor Modal */}
      {editingKeyframes && (
        <KeyframeEditor
          clip={editingKeyframes.clip}
          property={editingKeyframes.property}
          onClose={() => setEditingKeyframes(null)}
          onSave={(newKeyframes, averageSpeed) => {
            // Update clip with new keyframes
            const updatedTracks = timeline.tracks.map(track => ({
              ...track,
              clips: track.clips.map(c => {
                if (c.id === editingKeyframes.clip.id) {
                  let newDuration = c.duration

                  // If speed changed, update duration
                  if (editingKeyframes.property === 'speed' && averageSpeed) {
                    const speedFactor = Math.max(0.01, averageSpeed / 100)
                    const baseDuration = c.properties?.baseDuration || c.duration
                    newDuration = baseDuration / speedFactor
                  }

                  return {
                    ...c,
                    duration: newDuration,
                    properties: {
                      ...(c.properties || {}),
                      baseDuration: c.properties?.baseDuration || c.duration
                    },
                    keyframes: {
                      ...(c.keyframes || {}),
                      [editingKeyframes.property]: newKeyframes
                    }
                  }
                }
                return c
              })
            }))
            updateTimeline({ tracks: updatedTracks })
          }}
        />
      )}
    </div>
  )
}

export default Timeline
