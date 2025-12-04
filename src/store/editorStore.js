import { create } from 'zustand'

export const useEditorStore = create((set, get) => ({
  // Video data
  videoFiles: [],

  currentVideo: null,
  sourceClip: null,
  sourceState: {
    currentTime: 0,
    isPlaying: false,
    inPoint: null,
    outPoint: null
  },

  // History for undo/redo
  history: {
    past: [], // Array of past timeline states (max 10)
    future: [] // Array of future timeline states for redo
  },

  timeline: {
    tracks: [
      { id: 'v3', type: 'video', clips: [], name: 'V3', locked: false, visible: true },
      { id: 'v2', type: 'video', clips: [], name: 'V2', locked: false, visible: true },
      { id: 'v1', type: 'video', clips: [], name: 'V1', locked: false, visible: true },
      { id: 'a1', type: 'audio', clips: [], name: 'A1', locked: false, muted: false, solo: false },
      { id: 'a2', type: 'audio', clips: [], name: 'A2', locked: false, muted: false, solo: false },
      { id: 'a3', type: 'audio', clips: [], name: 'A3', locked: false, muted: false, solo: false }
    ],
    duration: 0,
    currentTime: 0,
    zoom: 10
  },

  // AI features
  aiFeatures: {
    autoEdit: false,
    smartTransitions: true,
    colorCorrection: false,
    audioEnhancement: false,
    objectTracking: false,
    sceneDetection: true
  },

  // UI state
  ui: {
    sidebarOpen: true,
    previewFullscreen: false,
    activePanel: 'media',
    workspace: 'Editing', // Current workspace: Learning, Assembly, Editing, Color, Effects, Audio, Graphics
    theme: 'dark',
    collapsedPanels: {
      sidebar: false,
      timeline: false,
      aiPanel: false
    }
  },

  // Active tool
  activeTool: 'selection',

  // Effects and filters
  effects: [
    { id: 'neon', name: 'Neon Glow', type: 'filter', aiGenerated: true },
    { id: 'hologram', name: 'Holographic', type: 'filter', aiGenerated: true },
    { id: 'cyberpunk', name: 'Cyberpunk', type: 'filter', aiGenerated: true },
    { id: 'quantum', name: 'Quantum Field', type: 'effect', aiGenerated: true },
    { id: 'time-warp', name: 'Time Warp', type: 'effect', aiGenerated: true }
  ],

  // Project settings
  project: {
    name: 'Untitled Project',
    resolution: '1920x1080',
    fps: 30,
    format: 'mp4',
    aiAssistance: true
  },

  // Color grading system
  colorGrading: {
    activeClipId: null, // Currently selected clip for color grading
    layers: {}, // Map of clipId -> array of ColorGradeLayer instances
    currentLayerId: null, // Active layer being edited
    selectedMaskType: 'none', // Current mask selection mode
    maskCache: {}, // Cache of generated masks by clipId
    scopesVisible: true,
    previewQuality: 'full', // 'full', 'half', 'quarter'
    beforeAfterMode: false // Split screen comparison
  },


  // Actions
  addVideoFile: (file) => set((state) => ({
    videoFiles: [...state.videoFiles, file]
  })),

  setCurrentVideo: (video) => set({ currentVideo: video }),

  setSourceClip: (clip) => set({
    sourceClip: clip,
    sourceState: { currentTime: 0, isPlaying: false, inPoint: 0, outPoint: clip.durationSec || clip.duration || 0 }
  }),

  updateSourceState: (newState) => set((state) => ({
    sourceState: { ...state.sourceState, ...newState }
  })),

  updateTimeline: (timelineData) => set((state) => {
    // Don't save history for currentTime updates (too many states)
    if (timelineData.currentTime !== undefined && Object.keys(timelineData).length === 1) {
      return {
        timeline: { ...state.timeline, ...timelineData }
      }
    }

    // Save current state to history
    const newPast = [...state.history.past, state.timeline].slice(-10) // Keep last 10

    return {
      timeline: { ...state.timeline, ...timelineData },
      history: {
        past: newPast,
        future: [] // Clear future when new action is performed
      }
    }
  }),

  undo: () => set((state) => {
    if (state.history.past.length === 0) {
      console.log('Nothing to undo')
      return state
    }

    const previous = state.history.past[state.history.past.length - 1]
    const newPast = state.history.past.slice(0, -1)

    console.log('Undo - restoring previous state')

    return {
      timeline: previous,
      history: {
        past: newPast,
        future: [state.timeline, ...state.history.future].slice(0, 10)
      }
    }
  }),

  redo: () => set((state) => {
    if (state.history.future.length === 0) {
      console.log('Nothing to redo')
      return state
    }

    const next = state.history.future[0]
    const newFuture = state.history.future.slice(1)

    console.log('Redo - restoring next state')

    return {
      timeline: next,
      history: {
        past: [...state.history.past, state.timeline].slice(-10),
        future: newFuture
      }
    }
  }),

  addClipToTrack: (trackId, clip) => set((state) => {
    const clipEnd = (clip.start || 0) + (clip.duration || 0)
    const newDuration = Math.max(state.timeline.duration || 0, clipEnd)

    // Save current state to history
    const newPast = [...state.history.past, state.timeline].slice(-10)

    return {
      timeline: {
        ...state.timeline,
        duration: newDuration,
        tracks: state.timeline.tracks.map(track =>
          track.id === trackId
            ? { ...track, clips: [...track.clips, clip] }
            : track
        )
      },
      history: {
        past: newPast,
        future: []
      }
    }
  }),

  addLinkedClips: (videoTrackId, videoClip, audioTrackId, audioClip) => set((state) => {
    const videoClipEnd = (videoClip.start || 0) + (videoClip.duration || 0)
    const audioClipEnd = (audioClip.start || 0) + (audioClip.duration || 0)
    const newDuration = Math.max(state.timeline.duration || 0, videoClipEnd, audioClipEnd)

    // Save current state to history ONCE for both clips
    const newPast = [...state.history.past, state.timeline].slice(-10)

    return {
      timeline: {
        ...state.timeline,
        duration: newDuration,
        tracks: state.timeline.tracks.map(track => {
          if (track.id === videoTrackId) {
            return { ...track, clips: [...track.clips, videoClip] }
          }
          if (track.id === audioTrackId) {
            return { ...track, clips: [...track.clips, audioClip] }
          }
          return track
        })
      },
      history: {
        past: newPast,
        future: []
      }
    }
  }),

  updateClipPosition: (trackId, clipId, newStart) => set((state) => ({
    timeline: {
      ...state.timeline,
      tracks: state.timeline.tracks.map(track =>
        track.id === trackId
          ? {
            ...track,
            clips: track.clips.map(clip =>
              clip.id === clipId ? { ...clip, start: newStart } : clip
            )
          }
          : track
      )
    }
  })),

  moveClipToTrack: (fromTrackId, toTrackId, clipId, newStart, moveLinked = true) => set((state) => {
    console.log('moveClipToTrack called:', { fromTrackId, toTrackId, clipId, newStart, moveLinked })

    // If moving within the same track, just update position
    if (fromTrackId === toTrackId) {
      console.log('Same track movement - updating position only')

      const updatedTracks = state.timeline.tracks.map(track => {
        if (track.id === toTrackId) {
          return {
            ...track,
            clips: track.clips.map(clip => {
              if (clip.id === clipId) {
                return { ...clip, start: newStart }
              }
              // Update linked clip position too
              if (moveLinked && clip.linkedClipId === clipId) {
                return { ...clip, start: newStart }
              }
              return clip
            })
          }
        }
        // Update linked clip on different track
        if (moveLinked) {
          return {
            ...track,
            clips: track.clips.map(clip => {
              const mainClip = state.timeline.tracks
                .find(t => t.id === toTrackId)
                ?.clips.find(c => c.id === clipId)

              if (mainClip && clip.id === mainClip.linkedClipId) {
                return { ...clip, start: newStart }
              }
              return clip
            })
          }
        }
        return track
      })

      return {
        timeline: {
          ...state.timeline,
          tracks: updatedTracks
        }
      }
    }

    // Different track movement - remove from source and add to target
    // Find the clip to move
    const fromTrack = state.timeline.tracks.find(t => t.id === fromTrackId)
    if (!fromTrack) {
      console.error('Source track not found:', fromTrackId)
      return state
    }

    const clipToMove = fromTrack.clips.find(c => c.id === clipId)
    if (!clipToMove) {
      console.error('Clip not found:', clipId)
      return state
    }

    console.log('Moving clip:', clipToMove)

    // Find linked clip if it exists
    let linkedClip = null
    let linkedClipTrackId = null

    if (clipToMove.linkedClipId && moveLinked) {
      for (let track of state.timeline.tracks) {
        const found = track.clips.find(c => c.id === clipToMove.linkedClipId)
        if (found) {
          linkedClip = { ...found }
          linkedClipTrackId = track.id
          console.log('Found linked clip:', linkedClip, 'on track:', linkedClipTrackId)
          break
        }
      }
    }

    // Calculate target track for linked clip using proper track type mapping
    let linkedTargetTrackId = null
    if (linkedClip && linkedClipTrackId) {
      // Map video tracks to audio tracks and vice versa
      const trackMappings = {
        'v1': 'a1', 'a1': 'v1',
        'v2': 'a2', 'a2': 'v2',
        'v3': 'a3', 'a3': 'v3'
      }

      // Get the corresponding track for the source (e.g., if moving from v1, linked is on a1)
      const sourceCorrespondingTrack = trackMappings[fromTrackId]
      const targetCorrespondingTrack = trackMappings[toTrackId]

      console.log('Track mappings:', {
        fromTrackId,
        toTrackId,
        linkedClipCurrentTrack: linkedClipTrackId,
        sourceCorrespondingTrack,
        targetCorrespondingTrack
      })

      // If the linked clip is on the corresponding track, move it to the new corresponding track
      if (linkedClipTrackId === sourceCorrespondingTrack) {
        linkedTargetTrackId = targetCorrespondingTrack
        console.log('Linked clip will move to:', linkedTargetTrackId)
      } else {
        console.log('Linked clip not on corresponding track, staying on:', linkedClipTrackId)
        linkedTargetTrackId = linkedClipTrackId // Keep it where it is
      }
    }

    // Create new clip with updated position
    const movedClip = { ...clipToMove, start: newStart }
    const movedLinkedClip = linkedClip ? { ...linkedClip, start: newStart } : null

    const newTracks = state.timeline.tracks.map(track => {
      // Remove main clip from source track
      if (track.id === fromTrackId) {
        console.log('Removing clip from:', fromTrackId)
        return {
          ...track,
          clips: track.clips.filter(c => c.id !== clipId)
        }
      }

      // Add main clip to target track
      if (track.id === toTrackId) {
        console.log('Adding clip to:', toTrackId)
        return {
          ...track,
          clips: [...track.clips, movedClip]
        }
      }

      // Remove linked clip from source track
      if (linkedClip && track.id === linkedClipTrackId) {
        console.log('Removing linked clip from:', linkedClipTrackId)
        return {
          ...track,
          clips: track.clips.filter(c => c.id !== linkedClip.id)
        }
      }

      // Add linked clip to target track
      if (movedLinkedClip && track.id === linkedTargetTrackId) {
        console.log('Adding linked clip to:', linkedTargetTrackId)
        return {
          ...track,
          clips: [...track.clips, movedLinkedClip]
        }
      }

      return track
    })

    console.log('New tracks state:', newTracks.map(t => ({ id: t.id, clips: t.clips.map(c => c.name) })))

    return {
      timeline: {
        ...state.timeline,
        tracks: newTracks
      }
    }
  }),

  removeClipFromTrack: (trackId, clipId, removeLinked = true) => set((state) => {
    let clipToRemove = null
    let linkedClipId = null

    const targetTrack = state.timeline.tracks.find(t => t.id === trackId)
    if (targetTrack) {
      clipToRemove = targetTrack.clips.find(c => c.id === clipId)
      if (clipToRemove && removeLinked) {
        linkedClipId = clipToRemove.linkedClipId
      }
    }

    if (!clipToRemove) return state

    return {
      timeline: {
        ...state.timeline,
        tracks: state.timeline.tracks.map(track => {
          // Remove the primary clip
          if (track.id === trackId) {
            return {
              ...track,
              clips: track.clips.filter(c => c.id !== clipId)
            }
          }
          // Remove the linked clip if it exists and removeLinked is true
          if (linkedClipId && removeLinked && track.clips.some(c => c.id === linkedClipId)) {
            return {
              ...track,
              clips: track.clips.filter(c => c.id !== linkedClipId)
            }
          }
          return track
        })
      }
    }
  }),

  toggleTrackLock: (trackId) => set((state) => ({
    timeline: {
      ...state.timeline,
      tracks: state.timeline.tracks.map(track =>
        track.id === trackId ? { ...track, locked: !track.locked } : track
      )
    }
  })),

  toggleTrackMute: (trackId) => set((state) => ({
    timeline: {
      ...state.timeline,
      tracks: state.timeline.tracks.map(track =>
        track.id === trackId ? { ...track, muted: !track.muted } : track
      )
    }
  })),

  toggleTrackVisible: (trackId) => set((state) => ({
    timeline: {
      ...state.timeline,
      tracks: state.timeline.tracks.map(track =>
        track.id === trackId ? { ...track, visible: !track.visible } : track
      )
    }
  })),

  unlinkClips: (clipId) => set((state) => {
    let targetClip = null
    let linkedClipId = null

    // Find the clip and its linked clip
    for (let track of state.timeline.tracks) {
      const clip = track.clips.find(c => c.id === clipId)
      if (clip) {
        targetClip = clip
        linkedClipId = clip.linkedClipId
        break
      }
    }

    if (!targetClip || !linkedClipId) return state

    return {
      timeline: {
        ...state.timeline,
        tracks: state.timeline.tracks.map(track => ({
          ...track,
          clips: track.clips.map(clip => {
            // Remove linkedClipId from both clips
            if (clip.id === clipId || clip.id === linkedClipId) {
              const { linkedClipId, ...rest } = clip
              return rest
            }
            return clip
          })
        }))
      }
    }
  }),

  linkClips: (clipId1, clipId2) => set((state) => ({
    timeline: {
      ...state.timeline,
      tracks: state.timeline.tracks.map(track => ({
        ...track,
        clips: track.clips.map(clip => {
          if (clip.id === clipId1) {
            return { ...clip, linkedClipId: clipId2 }
          }
          if (clip.id === clipId2) {
            return { ...clip, linkedClipId: clipId1 }
          }
          return clip
        })
      }))
    }
  })),

  toggleAIFeature: (feature) => set((state) => ({
    aiFeatures: {
      ...state.aiFeatures,
      [feature]: !state.aiFeatures[feature]
    }
  })),

  setActivePanel: (panel) => set((state) => ({
    ui: { ...state.ui, activePanel: panel }
  })),

  toggleSidebar: () => set((state) => ({
    ui: { ...state.ui, sidebarOpen: !state.ui.sidebarOpen }
  })),

  togglePanel: (panel) => set((state) => ({
    ui: {
      ...state.ui,
      collapsedPanels: {
        ...state.ui.collapsedPanels,
        [panel]: !state.ui.collapsedPanels[panel]
      }
    }
  })),

  setWorkspace: (workspace) => set((state) => ({
    ui: { ...state.ui, workspace }
  })),

  updateProject: (projectData) => set((state) => ({
    project: { ...state.project, ...projectData }
  })),

  splitClip: (trackId, clipId, splitTime) => set((state) => {
    console.log('Splitting clip:', clipId, 'at time:', splitTime)

    return {
      timeline: {
        ...state.timeline,
        tracks: state.timeline.tracks.map(track => {
          if (track.id !== trackId) return track

          return {
            ...track,
            clips: track.clips.flatMap(clip => {
              if (clip.id !== clipId) return [clip]

              // Check if split time is within clip
              const clipStart = clip.start || 0
              const clipEnd = clipStart + (clip.duration || 0)

              if (splitTime <= clipStart || splitTime >= clipEnd) {
                return [clip]
              }

              // Split into two clips
              const firstClip = {
                ...clip,
                id: Date.now(),
                duration: splitTime - clipStart
              }

              const secondClip = {
                ...clip,
                id: Date.now() + 1,
                start: splitTime,
                duration: clipEnd - splitTime
              }

              return [firstClip, secondClip]
            })
          }
        })
      }
    }
  }),

  cutAtPlayhead: () => set((state) => {
    const playheadTime = state.timeline.currentTime
    console.log('Cutting all clips at playhead:', playheadTime)

    const clipsToSplit = []

    // Find all clips that intersect with playhead
    state.timeline.tracks.forEach(track => {
      track.clips.forEach(clip => {
        const clipStart = clip.start || 0
        const clipEnd = clipStart + (clip.duration || 0)

        if (playheadTime > clipStart && playheadTime < clipEnd) {
          clipsToSplit.push({ trackId: track.id, clip: clip })
        }
      })
    })

    console.log('Clips to split:', clipsToSplit.map(c => c.clip.name))

    // Save to history
    const newPast = [...state.history.past, state.timeline].slice(-10)

    // Split all clips in one state update
    const newTracks = state.timeline.tracks.map(track => ({
      ...track,
      clips: track.clips.flatMap(clip => {
        // Check if this clip should be split
        const shouldSplit = clipsToSplit.some(
          c => c.trackId === track.id && c.clip.id === clip.id
        )

        if (!shouldSplit) return [clip]

        const clipStart = clip.start || 0
        const clipEnd = clipStart + (clip.duration || 0)

        // Split into two clips
        const firstClip = {
          ...clip,
          id: Date.now() + Math.random(),
          duration: playheadTime - clipStart
        }

        const secondClip = {
          ...clip,
          id: Date.now() + Math.random() + 1,
          start: playheadTime,
          duration: clipEnd - playheadTime
        }

        console.log('Split clip:', clip.name, 'into two parts')
        return [firstClip, secondClip]
      })
    }))

    return {
      timeline: {
        ...state.timeline,
        tracks: newTracks
      },
      history: {
        past: newPast,
        future: []
      }
    }
  }),

  deleteSelectedClip: (trackId, clipId, ripple = false) => set((state) => {
    console.log('Deleting clip:', clipId, 'ripple:', ripple)

    const targetTrack = state.timeline.tracks.find(t => t.id === trackId)
    if (!targetTrack) return state

    const clipToDelete = targetTrack.clips.find(c => c.id === clipId)
    if (!clipToDelete) return state

    const clipStart = clipToDelete.start || 0
    const clipDuration = clipToDelete.duration || 0
    const linkedClipId = clipToDelete.linkedClipId

    // Save to history
    const newPast = [...state.history.past, state.timeline].slice(-10)

    return {
      timeline: {
        ...state.timeline,
        tracks: state.timeline.tracks.map(track => {
          // Remove the clip
          let newClips = track.clips.filter(c => c.id !== clipId && c.id !== linkedClipId)

          // If ripple delete, shift all clips after this one
          if (ripple) {
            newClips = newClips.map(clip => {
              if (clip.start >= clipStart + clipDuration) {
                return { ...clip, start: clip.start - clipDuration }
              }
              return clip
            })
          }

          return {
            ...track,
            clips: newClips
          }
        })
      },
      history: {
        past: newPast,
        future: []
      }
    }
  }),

  // ========== Color Grading Actions ==========

  setActiveColorClip: (clipId) => set((state) => ({
    colorGrading: {
      ...state.colorGrading,
      activeClipId: clipId,
      currentLayerId: state.colorGrading.layers[clipId]?.[0]?.id || null
    }
  })),

  addColorLayer: (clipId, layerData) => set((state) => {
    const clipLayers = state.colorGrading.layers[clipId] || []
    const newLayer = layerData

    return {
      colorGrading: {
        ...state.colorGrading,
        layers: {
          ...state.colorGrading.layers,
          [clipId]: [...clipLayers, newLayer]
        },
        currentLayerId: newLayer.id
      }
    }
  }),

  updateColorLayer: (clipId, layerId, changes) => set((state) => {
    const clipLayers = state.colorGrading.layers[clipId] || []

    return {
      colorGrading: {
        ...state.colorGrading,
        layers: {
          ...state.colorGrading.layers,
          [clipId]: clipLayers.map(layer =>
            layer.id === layerId ? { ...layer, ...changes } : layer
          )
        }
      }
    }
  }),

  deleteColorLayer: (clipId, layerId) => set((state) => {
    const clipLayers = state.colorGrading.layers[clipId] || []
    const newLayers = clipLayers.filter(layer => layer.id !== layerId)

    return {
      colorGrading: {
        ...state.colorGrading,
        layers: {
          ...state.colorGrading.layers,
          [clipId]: newLayers
        },
        currentLayerId: newLayers.length > 0 ? newLayers[0].id : null
      }
    }
  }),

  reorderColorLayers: (clipId, newLayerOrder) => set((state) => ({
    colorGrading: {
      ...state.colorGrading,
      layers: {
        ...state.colorGrading.layers,
        [clipId]: newLayerOrder
      }
    }
  })),

  setCurrentLayer: (layerId) => set((state) => ({
    colorGrading: {
      ...state.colorGrading,
      currentLayerId: layerId
    }
  })),

  setMaskCache: (clipId, maskType, maskData) => set((state) => ({
    colorGrading: {
      ...state.colorGrading,
      maskCache: {
        ...state.colorGrading.maskCache,
        [`${clipId}_${maskType}`]: maskData
      }
    }
  })),

  setSelectedMaskType: (maskType) => set((state) => ({
    colorGrading: {
      ...state.colorGrading,
      selectedMaskType: maskType
    }
  })),

  toggleScopes: () => set((state) => ({
    colorGrading: {
      ...state.colorGrading,
      scopesVisible: !state.colorGrading.scopesVisible
    }
  })),

  setPreviewQuality: (quality) => set((state) => ({
    colorGrading: {
      ...state.colorGrading,
      previewQuality: quality
    }
  })),

  toggleBeforeAfter: () => set((state) => ({
    colorGrading: {
      ...state.colorGrading,
      beforeAfterMode: !state.colorGrading.beforeAfterMode
    }
  })),

  setActiveTool: (tool) => set({ activeTool: tool })
}))
