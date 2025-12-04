import React, { useRef, useEffect } from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import AdvancedColorPanel from './AdvancedColorPanel'
import ColorScopes from './ColorScopes'
import Timeline from './Timeline'
import { useEditorStore } from '../store/editorStore'
import './ResizableLayout.css'

const ColorWorkspace = () => {
    const { timeline } = useEditorStore()
    const videoRef = useRef(null)

    // Get the clip at current timeline position (matches PreviewPanel logic)
    const getActiveClip = () => {
        const currentTime = timeline.currentTime || 0

        // First try to find clip at playhead
        for (let track of timeline.tracks) {
            if (track.type !== 'video') continue

            for (let clip of track.clips) {
                const clipStart = clip.start || 0
                const clipEnd = clipStart + (clip.duration || 0)

                if (currentTime >= clipStart && currentTime < clipEnd) {
                    return clip
                }
            }
        }

        // If no clip at playhead, return first available clip
        for (let track of timeline.tracks) {
            if (track.type === 'video' && track.clips.length > 0) {
                return track.clips[0]
            }
        }

        return null
    }

    const activeClip = getActiveClip()

    // Find video element for scopes
    useEffect(() => {
        const findVideoElement = () => {
            const videos = document.querySelectorAll('video')
            if (videos.length > 0) {
                videoRef.current = videos[0]
            }
        }

        findVideoElement()
        const interval = setInterval(findVideoElement, 1000)
        return () => clearInterval(interval)
    }, [])

    return (
        <div className="resizable-layout-container">
            <PanelGroup direction="vertical" style={{ height: '100%', width: '100%' }}>
                {/* Top Row: Color Panel + Scopes */}
                <Panel defaultSize={70} minSize={40} className="top-panel-row">
                    <PanelGroup direction="horizontal">
                        {/* Left: Advanced Color Panel */}
                        <Panel defaultSize={75} minSize={50}>
                            <div className="panel-container" style={{ height: '100%' }}>
                                <AdvancedColorPanel clip={activeClip} />
                            </div>
                        </Panel>

                        <PanelResizeHandle className="resize-handle-vertical" />

                        {/* Right: Color Scopes */}
                        <Panel defaultSize={25} minSize={20}>
                            <div className="panel-container" style={{ height: '100%', padding: '12px' }}>
                                <ColorScopes videoElement={videoRef.current} visible={true} />
                            </div>
                        </Panel>
                    </PanelGroup>
                </Panel>

                <PanelResizeHandle className="resize-handle-horizontal" />

                {/* Bottom Row: Timeline */}
                <Panel defaultSize={30} minSize={20} className="bottom-panel-row">
                    <div className="panel-container timeline-panel">
                        <div className="panel-header">
                            <span>Timeline: Sequence 01</span>
                        </div>
                        <Timeline />
                    </div>
                </Panel>
            </PanelGroup>
        </div>
    )
}

export default ColorWorkspace

