import React, { useState, useRef } from 'react'
import {
  Video,
  Music,
  Image,
  Search,
  List,
  Grid,
  Folder,
  Upload,
  FilePlus
} from 'lucide-react'
import { useEditorStore } from '../store/editorStore'
import './Sidebar.css'

const Sidebar = () => {
  const { videoFiles, addVideoFile, setSourceClip } = useEditorStore()
  const [activeTab, setActiveTab] = useState('project')
  const [viewMode, setViewMode] = useState('list')
  const [searchTerm, setSearchTerm] = useState('')
  const fileInputRef = useRef(null)

  const handleDragStart = (e, item) => {
    e.dataTransfer.setData('application/json', JSON.stringify(item))
  }

  const handleFileDoubleClick = (file) => {
    console.log('Double-clicked file:', file.name)
    setSourceClip(file)
  }

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files)

    files.forEach(file => {
      // Determine file type
      const type = file.type.split('/')[0] || 'video'

      // Create video element to get duration
      if (type === 'video' || type === 'audio') {
        const media = document.createElement(type)
        media.preload = 'metadata'
        media.src = URL.createObjectURL(file)

        media.onloadedmetadata = () => {
          const duration = media.duration
          const minutes = Math.floor(duration / 60)
          const seconds = Math.floor(duration % 60)
          const durationStr = `00:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`

          addVideoFile({
            id: Date.now() + Math.random(),
            name: file.name,
            type: type,
            duration: durationStr,
            durationSec: duration,
            size: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
            file: file,
            url: URL.createObjectURL(file)
          })

          URL.revokeObjectURL(media.src)
        }
      } else {
        // For images
        addVideoFile({
          id: Date.now() + Math.random(),
          name: file.name,
          type: 'image',
          duration: '00:00:05',
          durationSec: 5,
          size: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
          file: file,
          url: URL.createObjectURL(file)
        })
      }
    })
  }

  const handleDropFiles = (e) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    fileInputRef.current.files = e.dataTransfer.files
    handleFileUpload({ target: { files } })
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }

  const filteredFiles = videoFiles.filter(file =>
    file.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="sidebar-container">
      <div className="project-panel-tabs">
        <div
          className={`project-tab ${activeTab === 'project' ? 'active' : ''}`}
          onClick={() => setActiveTab('project')}
        >
          Project: Untitled
        </div>
        <div
          className={`project-tab ${activeTab === 'media' ? 'active' : ''}`}
          onClick={() => setActiveTab('media')}
        >
          Media Browser
        </div>
        <div
          className={`project-tab ${activeTab === 'effects' ? 'active' : ''}`}
          onClick={() => setActiveTab('effects')}
        >
          Effects
        </div>
      </div>

      <div className="project-toolbar">
        <div className="search-box">
          <Search size={12} color="#999" />
          <input
            type="text"
            className="search-input"
            placeholder="Search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="view-toggles">
          <button
            className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <List size={14} />
          </button>
          <button
            className={`view-btn ${viewMode === 'icon' ? 'active' : ''}`}
            onClick={() => setViewMode('icon')}
          >
            <Grid size={14} />
          </button>
          <button
            className="view-btn"
            onClick={() => fileInputRef.current?.click()}
            title="Import Media"
          >
            <FilePlus size={14} />
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="video/*,audio/*,image/*"
        onChange={handleFileUpload}
        style={{ display: 'none' }}
      />

      <div
        className="file-list"
        onDrop={handleDropFiles}
        onDragOver={handleDragOver}
      >
        {activeTab === 'project' && (
          filteredFiles.length === 0 ? (
            <div className="empty-drop-zone">
              <Upload size={48} color="#555" />
              <div style={{ marginTop: '16px', fontSize: '13px', color: '#999' }}>
                Drop media files here
              </div>
              <div style={{ marginTop: '8px', fontSize: '11px', color: '#666' }}>
                or click <span style={{ color: '#3ea6ff', cursor: 'pointer' }} onClick={() => fileInputRef.current?.click()}>Browse</span>
              </div>
            </div>
          ) : (
            viewMode === 'list' ? (
              <div className="list-view">
                {filteredFiles.map(file => (
                  <div
                    key={file.id}
                    className="file-item"
                    draggable
                    onDragStart={(e) => handleDragStart(e, file)}
                    onDoubleClick={() => handleFileDoubleClick(file)}
                  >
                    <div className="file-icon">
                      {file.type === 'video' && <Video size={12} />}
                      {file.type === 'audio' && <Music size={12} />}
                      {file.type === 'image' && <Image size={12} />}
                    </div>
                    <span className="file-name">{file.name}</span>
                    <span className="file-meta">{file.duration}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="file-grid">
                {filteredFiles.map(file => (
                  <div
                    key={file.id}
                    className="grid-item"
                    draggable
                    onDragStart={(e) => handleDragStart(e, file)}
                    onDoubleClick={() => handleFileDoubleClick(file)}
                  >
                    <div className="grid-thumbnail">
                      {file.type === 'video' && <Video size={24} />}
                      {file.type === 'audio' && <Music size={24} />}
                      {file.type === 'image' && <Image size={24} />}
                    </div>
                    <span className="grid-name">{file.name}</span>
                  </div>
                ))}
              </div>
            )
          )
        )}

        {activeTab === 'effects' && (
          <div style={{ padding: '8px', color: '#999' }}>
            Effects List (Coming Soon)
          </div>
        )}
      </div>
    </div>
  )
}

export default Sidebar
