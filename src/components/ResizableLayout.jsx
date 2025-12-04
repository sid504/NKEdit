import React from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import SourceMonitor from './SourceMonitor'
import PreviewPanel from './PreviewPanel'
import Sidebar from './Sidebar'
import Timeline from './Timeline'
import ToolsPanel from './ToolsPanel'
import './ResizableLayout.css'

const ResizableLayout = () => {
    return (
        <div className="resizable-layout-container">
            <PanelGroup direction="vertical" style={{ height: '100%', width: '100%' }}>
                {/* Top Row: Monitors */}
                <Panel defaultSize={45} minSize={20} className="top-panel-row">
                    <PanelGroup direction="horizontal" style={{ height: '100%', width: '100%' }}>
                        {/* Source Monitor */}
                        <Panel defaultSize={40} minSize={20} className="panel-wrapper">
                            <div className="panel-container source-monitor">
                                <div className="panel-header">
                                    <span>Source: (no clips)</span>
                                </div>
                                <SourceMonitor />
                            </div>
                        </Panel>

                        <PanelResizeHandle className="resize-handle-vertical" />

                        {/* Program Monitor */}
                        <Panel defaultSize={60} minSize={20} className="panel-wrapper">
                            <div className="panel-container program-monitor">
                                <div className="panel-header active">
                                    <span>Program: Sequence 01</span>
                                </div>
                                <PreviewPanel />
                            </div>
                        </Panel>
                    </PanelGroup>
                </Panel>

                <PanelResizeHandle className="resize-handle-horizontal" />

                {/* Bottom Row: Project | Tools | Timeline */}
                <Panel defaultSize={55} minSize={20} className="bottom-panel-row">
                    <PanelGroup direction="horizontal" style={{ height: '100%', width: '100%' }}>
                        {/* Project Panel */}
                        <Panel defaultSize={25} minSize={15} className="panel-wrapper">
                            <div className="panel-container project-panel">
                                <div className="panel-header">
                                    <span>Project: Untitled</span>
                                </div>
                                <Sidebar />
                            </div>
                        </Panel>

                        <PanelResizeHandle className="resize-handle-vertical" />

                        {/* Tools Panel (Fixed/Small width) */}
                        <Panel defaultSize={4} minSize={3} maxSize={6} className="panel-wrapper tools-wrapper">
                            <div className="tools-panel-container">
                                <ToolsPanel />
                            </div>
                        </Panel>

                        <PanelResizeHandle className="resize-handle-vertical" />

                        {/* Timeline */}
                        <Panel defaultSize={71} minSize={30} className="panel-wrapper">
                            <div className="panel-container timeline-panel">
                                <div className="panel-header">
                                    <span>Timeline: Sequence 01</span>
                                </div>
                                <Timeline />
                            </div>
                        </Panel>
                    </PanelGroup>
                </Panel>
            </PanelGroup>
        </div>
    )
}

export default ResizableLayout
