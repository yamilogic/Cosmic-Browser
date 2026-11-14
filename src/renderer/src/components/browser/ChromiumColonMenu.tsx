import React, { useState, useEffect, useRef } from 'react'

interface ChromiumColonMenuProps {
  sidebarButtons?: {
    addWebsite?: boolean
    newProject?: boolean
    newProfile?: boolean
    observer?: boolean
    profilesHub?: boolean
  }
  onAddPlatform?: () => void
  onNewProject?: () => void
  onObserver?: () => void
  onNewTab?: () => void
  onOpenSettings?: () => void
  onToggleFullScreen?: () => void
}

export const ChromiumColonMenu: React.FC<ChromiumColonMenuProps> = ({
  onObserver,
  onToggleFullScreen
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(100)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent): void => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick)
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleZoomIn = (e: React.MouseEvent): void => {
    e.stopPropagation()
    setZoomLevel((prev) => Math.min(prev + 10, 200))
  }

  const handleZoomOut = (e: React.MouseEvent): void => {
    e.stopPropagation()
    setZoomLevel((prev) => Math.max(prev - 10, 50))
  }



  return (
    <div style={{ position: 'relative', display: 'inline-block' }} ref={menuRef}>
      {/* 3-Colon (⋮) Menu Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="cosmic-nav-btn cosmic-colon-btn"
        title="Customize and control Cosmic Browser"
        aria-label="Browser menu"
        aria-expanded={isOpen}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="5" r="2.2" />
          <circle cx="12" cy="12" r="2.2" />
          <circle cx="12" cy="19" r="2.2" />
        </svg>
      </button>

      {/* Popover Dropdown Card (Clean Application Tools & Zoom Only) */}
      {isOpen && (
        <div className="cosmic-colon-popover" role="menu">
          {/* Whole-Application Observability */}
          {onObserver && (
            <div className="cosmic-colon-section">
              <button
                type="button"
                className="cosmic-colon-item"
                onClick={() => {
                  setIsOpen(false)
                  onObserver()
                }}
              >
                <span className="cosmic-colon-icon">🔭</span>
                <span style={{ flex: 1, fontWeight: 550 }}>Application Observability</span>
                <span className="cosmic-colon-shortcut">Whole App</span>
              </button>
            </div>
          )}

          {onObserver && <div className="cosmic-colon-divider" />}

          {/* Zoom Control Row */}
          <div className="cosmic-colon-section">
            <div className="cosmic-colon-item is-zoom-row">
              <span className="cosmic-colon-icon">🔍</span>
              <span style={{ flex: 1 }}>Zoom</span>
              <div className="cosmic-colon-zoom-controls">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="cosmic-zoom-btn"
                  title="Zoom out"
                  aria-label="Zoom out"
                >
                  −
                </button>
                <span className="cosmic-zoom-label">{zoomLevel}%</span>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="cosmic-zoom-btn"
                  title="Zoom in"
                  aria-label="Zoom in"
                >
                  +
                </button>
                {onToggleFullScreen && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleFullScreen()
                    }}
                    className="cosmic-zoom-btn"
                    title="Toggle Full Screen"
                    aria-label="Full screen"
                  >
                    ⛶
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
