import React from 'react'
import { motion } from 'framer-motion'
import {
  Settings,
  Share,
  Download,
  Layout,
  BookOpen,
  Scissors,
  MonitorPlay,
  Palette,
  Wand2,
  Volume2,
  Type
} from 'lucide-react'
import { useEditorStore } from '../store/editorStore'
import './Header.css'

const Header = () => {
  const { project, ui, setWorkspace } = useEditorStore()

  return (
    <header className="header-container">
      <div className="header-left">
        <div className="logo-container">
          <span style={{ color: '#d580ff', fontWeight: 900, fontSize: '16px' }}>Pr</span>
        </div>
        <div className="menu-bar">
          <div className="menu-item">File</div>
          <div className="menu-item">Edit</div>
          <div className="menu-item">Clip</div>
          <div className="menu-item">Sequence</div>
          <div className="menu-item">View</div>
          <div className="menu-item">Window</div>
          <div className="menu-item">Help</div>
        </div>
      </div>

      <div className="header-center">
        <div className="workspace-tabs">
          {[
            { name: 'Learning', icon: <BookOpen size={14} /> },
            { name: 'Assembly', icon: <Scissors size={14} /> },
            { name: 'Editing', icon: <MonitorPlay size={14} /> },
            { name: 'Color', icon: <Palette size={14} /> },
            { name: 'Effects', icon: <Wand2 size={14} /> },
            { name: 'Audio', icon: <Volume2 size={14} /> },
            { name: 'Graphics', icon: <Type size={14} /> }
          ].map((tab) => (
            <div
              key={tab.name}
              className={`workspace-tab ${tab.name === ui.workspace ? 'active' : ''}`}
              onClick={() => setWorkspace(tab.name)}
              style={{ cursor: 'pointer' }}
            >
              {tab.icon}
              <span className="workspace-tooltip">{tab.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="header-right">
        <div className="project-name">{project.name}</div>
      </div>
    </header>
  )
}

export default Header
