import React, { useEffect } from 'react'
import { useEditorStore } from './store/editorStore'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import PreviewPanel from './components/PreviewPanel'
import Timeline from './components/Timeline'
import AIPanel from './components/AIPanel'
import SourceMonitor from './components/SourceMonitor'
import ToolsPanel from './components/ToolsPanel'
import ResizableLayout from './components/ResizableLayout'
import ColorWorkspace from './components/ColorWorkspace'
import useKeyboardShortcuts from './hooks/useKeyboardShortcuts'
import './App.css'

const App = () => {
  const { ui } = useEditorStore()

  // Enable global keyboard shortcuts
  useKeyboardShortcuts()

  // Prevent default browser zoom
  useEffect(() => {
    const handleWheel = (e) => {
      if (e.ctrlKey) {
        e.preventDefault()
      }
    }
    window.addEventListener('wheel', handleWheel, { passive: false })
    return () => window.removeEventListener('wheel', handleWheel)
  }, [])

  // Render different workspace layouts
  const renderWorkspace = () => {
    switch (ui.workspace) {
      case 'Color':
        return <ColorWorkspace />
      case 'Editing':
      default:
        return <ResizableLayout />
    }
  }

  return (
    <div className="app-container">
      <Header />
      <div className="app-content">
        {renderWorkspace()}
      </div>
    </div>
  )
}

export default App