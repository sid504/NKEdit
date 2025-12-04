import { useEffect } from 'react'
import { useEditorStore } from '../store/editorStore'

export const useKeyboardShortcuts = () => {
    const {
        setActiveTool,
        timeline,
        updateTimeline,
        sourceState,
        updateSourceState,
        cutAtPlayhead,
        undo,
        redo
    } = useEditorStore()

    useEffect(() => {
        const handleKeyDown = (e) => {
            // Ignore if typing in input
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return
            }

            const key = e.key.toLowerCase()
            const ctrl = e.ctrlKey || e.metaKey

            // Tool shortcuts
            const toolMap = {
                'v': 'selection',
                'a': 'track-select',
                'b': 'ripple',
                'n': 'rolling',
                'x': 'rate-stretch',
                'c': 'razor',
                'y': 'slip',
                'u': 'slide',
                'p': 'pen',
                'h': 'hand',
                'z': ctrl ? null : 'zoom',
                'm': 'marker',
                't': 'text'
            }

            if (toolMap[key] !== undefined && !ctrl) {
                if (toolMap[key]) {
                    setActiveTool(toolMap[key])
                    e.preventDefault()
                }
                return
            }

            // Playback shortcuts
            switch (key) {
                case ' ':
                    e.preventDefault()
                    break

                case 'j':
                    e.preventDefault()
                    break

                case 'k':
                    if (!ctrl) {
                        e.preventDefault()
                        updateTimeline({ isPlaying: false })
                        updateSourceState({ isPlaying: false })
                    }
                    break

                case 'l':
                    e.preventDefault()
                    break

                case 'i':
                    e.preventDefault()
                    if (sourceState) {
                        updateSourceState({ inPoint: sourceState.currentTime })
                    }
                    break

                case 'o':
                    e.preventDefault()
                    if (sourceState) {
                        updateSourceState({ outPoint: sourceState.currentTime })
                    }
                    break

                case 'home':
                    e.preventDefault()
                    updateTimeline({ currentTime: 0 })
                    break

                case 'end':
                    e.preventDefault()
                    updateTimeline({ currentTime: timeline.duration || 0 })
                    break

                case 'arrowleft':
                    e.preventDefault()
                    updateTimeline({
                        currentTime: Math.max(0, (timeline.currentTime || 0) - (1 / 30))
                    })
                    break

                case 'arrowright':
                    e.preventDefault()
                    updateTimeline({
                        currentTime: Math.min(
                            timeline.duration || 0,
                            (timeline.currentTime || 0) + (1 / 30)
                        )
                    })
                    break
            }

            // Editing shortcuts
            if (ctrl) {
                switch (key) {
                    case 'k':
                        e.preventDefault()
                        cutAtPlayhead()
                        break

                    case 'z':
                        e.preventDefault()
                        if (e.shiftKey) {
                            redo()
                        } else {
                            undo()
                        }
                        break

                    case 'y':
                        e.preventDefault()
                        if (ctrl) {
                            redo()
                        }
                        break

                    case 'd':
                        e.preventDefault()
                        break
                }
            }

            // Delete and Backspace
            if (key === 'delete' || key === 'backspace') {
                e.preventDefault()
                const event = new CustomEvent('deleteSelectedClip', {
                    detail: { ripple: e.shiftKey }
                })
                window.dispatchEvent(event)
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [setActiveTool, timeline, updateTimeline, sourceState, updateSourceState, cutAtPlayhead, undo, redo])
}

export default useKeyboardShortcuts
