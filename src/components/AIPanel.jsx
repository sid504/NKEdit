import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Brain,
  Zap,
  Sparkles,
  Palette,
  Music,
  Scissors,
  TrendingUp,
  Lightbulb,
  CheckCircle,
  Clock,
  Star,
  Wand2,
  Cpu,
  Activity,
  Eye,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'
import { useEditorStore } from '../store/editorStore'
import './AIPanel.css'

const AIPanel = () => {
  const { aiFeatures, toggleAIFeature, autoEditVideo, enhanceWithAI, ui, togglePanel } = useEditorStore()
  const [activeTab, setActiveTab] = useState('suggestions')
  const [isProcessing, setIsProcessing] = useState(false)
  const isCollapsed = ui.collapsedPanels.aiPanel

  const tabs = [
    { id: 'suggestions', name: 'AI Suggestions', icon: Lightbulb },
    { id: 'enhance', name: 'Enhance', icon: Sparkles },
    { id: 'analyze', name: 'Analyze', icon: Activity },
    { id: 'generate', name: 'Generate', icon: Wand2 }
  ]

  const suggestions = [
    {
      id: 1,
      type: 'transition',
      title: 'Add Holographic Transition',
      description: 'AI detected scene change at 00:15 - suggest quantum transition effect',
      confidence: 95,
      icon: Zap,
      color: '#00D4FF'
    },
    {
      id: 2,
      type: 'color',
      title: 'Enhance Color Grading',
      description: 'AI analysis shows color temperature could be optimized for futuristic theme',
      confidence: 88,
      icon: Palette,
      color: '#9D4EDD'
    },
    {
      id: 3,
      type: 'audio',
      title: 'AI Audio Enhancement',
      description: 'Background noise detected - AI can clean and enhance audio quality',
      confidence: 92,
      icon: Music,
      color: '#00FF88'
    },
    {
      id: 4,
      type: 'edit',
      title: 'Auto-Edit Sequence',
      description: 'AI can create dynamic cuts based on motion and scene analysis',
      confidence: 87,
      icon: Scissors,
      color: '#FF006E'
    }
  ]

  const enhancements = [
    {
      id: 'stabilization',
      name: 'AI Stabilization',
      description: 'Smooth out camera movements',
      icon: TrendingUp,
      active: aiFeatures.stabilization
    },
    {
      id: 'color-correction',
      name: 'Color Grading AI',
      description: 'Automatic color optimization',
      icon: Palette,
      active: aiFeatures.colorCorrection
    },
    {
      id: 'audio-enhancement',
      name: 'Audio AI',
      description: 'Clean and enhance audio',
      icon: Music,
      active: aiFeatures.audioEnhancement
    },
    {
      id: 'object-tracking',
      name: 'Object Tracking',
      description: 'Track and follow objects',
      icon: Eye,
      active: aiFeatures.objectTracking
    }
  ]

  const handleAutoEdit = async () => {
    setIsProcessing(true)
    await autoEditVideo()
    setIsProcessing(false)
  }

  const handleEnhancement = async (enhancementId) => {
    setIsProcessing(true)
    await enhanceWithAI(enhancementId)
    setIsProcessing(false)
  }

  const handleSuggestion = (suggestion) => {
    console.log(`Applying AI suggestion: ${suggestion.title}`)
    // Simulate AI processing
    setIsProcessing(true)
    setTimeout(() => {
      setIsProcessing(false)
      console.log(`Applied: ${suggestion.title}`)
    }, 2000)
  }

  return (
    <motion.div
      className={`ai-panel ${isCollapsed ? 'collapsed' : ''}`}
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <button
        className="ai-collapse-btn"
        onClick={() => togglePanel('aiPanel')}
      >
        {isCollapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      </button>

      {!isCollapsed && (
        <>
          <div className="ai-panel-header">
            <div className="ai-panel-title">
              <Brain size={20} />
              <span>AI Assistant</span>
              <motion.div
                className="ai-status"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Cpu size={12} />
              </motion.div>
            </div>

            <div className="ai-processing-indicator">
              {isProcessing && (
                <motion.div
                  className="processing-spinner"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                >
                  <Zap size={16} />
                </motion.div>
              )}
            </div>
          </div>

          <div className="ai-tabs">
            {tabs.map((tab) => (
              <motion.button
                key={tab.id}
                className={`ai-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <tab.icon size={14} />
                <span>{tab.name}</span>
              </motion.button>
            ))}
          </div>

          <div className="ai-panel-content">
            <AnimatePresence mode="wait">
              {activeTab === 'suggestions' && (
                <motion.div
                  key="suggestions"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="ai-suggestions"
                >
                  <div className="suggestions-header">
                    <h3>AI Recommendations</h3>
                    <div className="confidence-meter">
                      <div className="confidence-bar">
                        <motion.div
                          className="confidence-fill"
                          initial={{ width: 0 }}
                          animate={{ width: '90%' }}
                          transition={{ duration: 1, delay: 0.5 }}
                        />
                      </div>
                      <span className="confidence-text">90% AI Confidence</span>
                    </div>
                  </div>

                  <div className="suggestions-list">
                    {suggestions.map((suggestion, index) => (
                      <motion.div
                        key={suggestion.id}
                        className="suggestion-item"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        <div className="suggestion-icon" style={{ color: suggestion.color }}>
                          <suggestion.icon size={20} />
                        </div>

                        <div className="suggestion-content">
                          <div className="suggestion-header">
                            <h4 className="suggestion-title">{suggestion.title}</h4>
                            <div className="confidence-badge" style={{ backgroundColor: suggestion.color }}>
                              {suggestion.confidence}%
                            </div>
                          </div>
                          <p className="suggestion-description">{suggestion.description}</p>
                        </div>

                        <motion.button
                          className="apply-suggestion-btn"
                          onClick={() => handleSuggestion(suggestion)}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          style={{
                            background: `linear-gradient(45deg, ${suggestion.color}, ${suggestion.color}80)`
                          }}
                        >
                          <Zap size={14} />
                          <span>Apply</span>
                        </motion.button>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeTab === 'enhance' && (
                <motion.div
                  key="enhance"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="ai-enhancements"
                >
                  <div className="enhancements-header">
                    <h3>AI Enhancements</h3>
                    <p className="enhancements-subtitle">Toggle AI-powered features</p>
                  </div>

                  <div className="enhancements-grid">
                    {enhancements.map((enhancement, index) => (
                      <motion.div
                        key={enhancement.id}
                        className={`enhancement-card ${enhancement.active ? 'active' : ''}`}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        <div className="enhancement-icon">
                          <enhancement.icon size={24} />
                        </div>

                        <div className="enhancement-info">
                          <h4 className="enhancement-name">{enhancement.name}</h4>
                          <p className="enhancement-desc">{enhancement.description}</p>
                        </div>

                        <div className="enhancement-toggle">
                          <motion.div
                            className={`toggle-switch ${enhancement.active ? 'on' : 'off'}`}
                            onClick={() => toggleAIFeature(enhancement.id)}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                          >
                            <motion.div
                              className="toggle-handle"
                              animate={{ x: enhancement.active ? 20 : 0 }}
                              transition={{ type: "spring", stiffness: 300 }}
                            />
                          </motion.div>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <motion.button
                    className="auto-enhance-btn"
                    onClick={handleAutoEdit}
                    disabled={isProcessing}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Sparkles size={16} />
                    <span>{isProcessing ? 'Processing...' : 'Auto Enhance All'}</span>
                  </motion.button>
                </motion.div>
              )}

              {activeTab === 'analyze' && (
                <motion.div
                  key="analyze"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="ai-analysis"
                >
                  <div className="analysis-header">
                    <h3>AI Analysis</h3>
                    <p className="analysis-subtitle">Real-time video insights</p>
                  </div>

                  <div className="analysis-metrics">
                    <div className="metric-card">
                      <div className="metric-icon">👁️</div>
                      <div className="metric-info">
                        <div className="metric-value">87%</div>
                        <div className="metric-label">Visual Quality</div>
                      </div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-icon">🎬</div>
                      <div className="metric-info">
                        <div className="metric-value">12</div>
                        <div className="metric-label">Scene Changes</div>
                      </div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-icon">🎵</div>
                      <div className="metric-info">
                        <div className="metric-value">92%</div>
                        <div className="metric-label">Audio Quality</div>
                      </div>
                    </div>
                  </div>

                  <div className="analysis-insights">
                    <h4>AI Insights</h4>
                    <div className="insight-item">
                      <CheckCircle size={16} className="insight-icon positive" />
                      <span>Excellent lighting consistency detected</span>
                    </div>
                    <div className="insight-item">
                      <Star size={16} className="insight-icon neutral" />
                      <span>Consider adding background music for engagement</span>
                    </div>
                    <div className="insight-item">
                      <Clock size={16} className="insight-icon suggestion" />
                      <span>Optimal video length for your content type</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'generate' && (
                <motion.div
                  key="generate"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="ai-generation"
                >
                  <div className="generation-header">
                    <h3>AI Generation</h3>
                    <p className="generation-subtitle">Create content with AI</p>
                  </div>

                  <div className="generation-tools">
                    <motion.div
                      className="gen-tool"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className="gen-tool-icon">🎨</div>
                      <div className="gen-tool-info">
                        <h4>AI Backgrounds</h4>
                        <p>Generate futuristic backgrounds</p>
                      </div>
                    </motion.div>

                    <motion.div
                      className="gen-tool"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className="gen-tool-icon">✨</div>
                      <div className="gen-tool-info">
                        <h4>AI Effects</h4>
                        <p>Create stunning visual effects</p>
                      </div>
                    </motion.div>

                    <motion.div
                      className="gen-tool"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className="gen-tool-icon">🎵</div>
                      <div className="gen-tool-info">
                        <h4>AI Music</h4>
                        <p>Generate custom soundtracks</p>
                      </div>
                    </motion.div>
                  </div>

                  <div className="generation-prompt">
                    <textarea
                      placeholder="Describe what you want to generate..."
                      className="gen-prompt-input"
                      rows={3}
                    />
                    <motion.button
                      className="generate-btn"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Wand2 size={16} />
                      <span>Generate</span>
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </>
      )}
    </motion.div>
  )
}

export default AIPanel