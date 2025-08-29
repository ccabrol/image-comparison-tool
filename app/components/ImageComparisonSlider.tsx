'use client'

import { useState, useRef, useEffect, MouseEvent, TouchEvent } from 'react'

interface ImageComparisonSliderProps {
  originalSrc: string
  croppedSrc: string
  name: string
  originalLabel?: string
  croppedLabel?: string
  maxWidth?: number
  mode?: 'slider' | 'side-by-side'
  cropMode?: 'none' | 'css'
  isLoading?: boolean
  originalLoaded?: boolean
  croppedLoaded?: boolean
  showTransformControls?: boolean
  transformEnabled?: boolean
  onTransformEnabledChange?: (enabled: boolean) => void
  originalWidth?: number
  onOriginalWidthChange?: (width: number) => void
  croppedWidth?: number
  onCroppedWidthChange?: (width: number) => void
}

export default function ImageComparisonSlider({ 
  originalSrc, 
  croppedSrc, 
  name,
  originalLabel = "Original (1000x1600)",
  croppedLabel = "Cropped (1000x1344)",
  maxWidth = 4,
  mode = 'side-by-side',
  cropMode = 'none',
  isLoading = false,
  originalLoaded = true,
  croppedLoaded = true,
  showTransformControls = false,
  transformEnabled = false,
  onTransformEnabledChange,
  originalWidth = 600,
  onOriginalWidthChange,
  croppedWidth = 600,
  onCroppedWidthChange
}: ImageComparisonSliderProps) {
  const [sliderPosition, setSliderPosition] = useState(50)
  const [isDragging, setIsDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleMove = (clientX: number) => {
    if (!isDragging || !containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const x = clientX - rect.left
    const percentage = (x / rect.width) * 100
    setSliderPosition(Math.max(0, Math.min(100, percentage)))
  }

  const handleMouseMove = (e: MouseEvent) => {
    handleMove(e.clientX)
  }

  const handleTouchMove = (e: TouchEvent) => {
    if (e.touches.length > 0) {
      handleMove(e.touches[0].clientX)
    }
  }

  useEffect(() => {
    const handleMouseUp = () => setIsDragging(false)
    
    if (isDragging) {
      document.addEventListener('mouseup', handleMouseUp)
      document.addEventListener('mousemove', handleMouseMove as any)
      document.body.style.cursor = 'ew-resize'
      document.body.style.userSelect = 'none'
    }
    
    return () => {
      document.removeEventListener('mouseup', handleMouseUp)
      document.removeEventListener('mousemove', handleMouseMove as any)
      document.body.style.cursor = 'auto'
      document.body.style.userSelect = 'auto'
    }
  }, [isDragging])

  // Transform control component
  const TransformControl = ({ 
    label, 
    width, 
    onWidthChange, 
    color = 'blue' 
  }: { 
    label: string; 
    width: number; 
    onWidthChange?: (width: number) => void; 
    color?: 'blue' | 'green' 
  }) => (
    <div className="bg-gray-800 rounded-lg p-3 mb-2">
      <div className="flex items-center gap-3">
        <label className="text-white font-medium text-sm min-w-[60px]">
          {label}:
        </label>
        <input
          type="number"
          value={width}
          onChange={(e) => onWidthChange?.(Number(e.target.value))}
          min="100"
          max="2000"
          step="50"
          className="w-16 px-2 py-1 rounded bg-gray-700 text-white text-sm border border-gray-600 focus:border-blue-500 focus:outline-none"
        />
        <span className="text-gray-400 text-xs">px</span>
        <div className="flex gap-1">
          {[400, 600, 800, 1000].map((w) => (
            <button
              key={w}
              onClick={() => onWidthChange?.(w)}
              className={`px-2 py-1 rounded text-xs transition-colors ${
                width === w
                  ? `bg-${color}-600 text-white`
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  // Loading skeleton component
  const LoadingSkeleton = ({ width, height }: { width: string, height: string }) => (
    <div 
      className="bg-gray-700 rounded-lg animate-pulse flex items-center justify-center"
      style={{ width, height }}
    >
      <div className="text-gray-400 text-sm">Loading...</div>
    </div>
  )

  // If component is in loading state, show skeleton
  if (isLoading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-center">{name}</h2>
        {mode === 'side-by-side' ? (
          <div className="flex gap-4 justify-center">
            <LoadingSkeleton width="600px" height="960px" />
            <LoadingSkeleton width="600px" height="806px" />
          </div>
        ) : (
          <LoadingSkeleton width="100%" height="84vh" />
        )}
        <div className="text-center text-gray-400 text-sm">
          <p>Loading images...</p>
        </div>
      </div>
    )
  }

  // Side-by-side mode
  if (mode === 'side-by-side') {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-center">{name}</h2>
        
        <div className="flex gap-4 justify-center">
          {/* Left image - ContentHero Mobile */}
          <div className="flex flex-col">
            {/* Transform control for original image */}
            {showTransformControls && transformEnabled && (
              <TransformControl
                label="ContentHero"
                width={originalWidth}
                onWidthChange={onOriginalWidthChange}
                color="blue"
              />
            )}
            <div className="relative">
              {!originalLoaded ? (
                <LoadingSkeleton width={`${originalWidth}px`} height={cropMode === 'css' ? `${originalWidth * 1.344}px` : 'auto'} />
              ) : cropMode === 'css' ? (
                <div 
                  className="overflow-hidden rounded-lg shadow-xl"
                  style={{ width: `${originalWidth}px`, height: `${originalWidth * 1.344}px` }}
                >
                  <img 
                    src={originalSrc} 
                    alt="Original" 
                    className="block"
                    draggable={false}
                    style={{ width: `${originalWidth}px`, height: 'auto' }}
                  />
                </div>
              ) : (
                <img 
                  src={originalSrc} 
                  alt="Original" 
                  className="block rounded-lg shadow-xl"
                  draggable={false}
                  style={{ width: `${originalWidth}px`, height: 'auto' }}
                />
              )}
              {originalLoaded && (
                <div className="absolute top-4 left-4 bg-black/70 text-white px-3 py-1 rounded-md text-sm font-medium">
                  {originalLabel}
                </div>
              )}
            </div>
          </div>

          {/* Right image - Quarter Card */}
          <div className="flex flex-col">
            {/* Transform control for cropped image */}
            {showTransformControls && transformEnabled && (
              <TransformControl
                label="Quarter Card"
                width={croppedWidth}
                onWidthChange={onCroppedWidthChange}
                color="green"
              />
            )}
            <div className="relative">
              {!croppedLoaded ? (
                <LoadingSkeleton width={`${croppedWidth}px`} height={cropMode === 'css' ? `${croppedWidth * 1.344}px` : 'auto'} />
              ) : cropMode === 'css' ? (
                <div 
                  className="overflow-hidden rounded-lg shadow-xl"
                  style={{ width: `${croppedWidth}px`, height: `${croppedWidth * 1.344}px` }}
                >
                  <img 
                    src={croppedSrc} 
                    alt="Quarter Card" 
                    className="block"
                    draggable={false}
                    style={{ width: `${croppedWidth}px`, height: 'auto' }}
                  />
                </div>
              ) : (
                <img 
                  src={croppedSrc} 
                  alt="Quarter Card" 
                  className="block rounded-lg shadow-xl"
                  draggable={false}
                  style={{ width: `${croppedWidth}px`, height: 'auto' }}
                />
              )}
              {croppedLoaded && (
                <div className="absolute top-4 right-4 bg-green-600/70 text-white px-3 py-1 rounded-md text-sm font-medium">
                  {croppedLabel}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="text-center text-gray-400 text-sm">
          <p>Both images scaled to 600px width for quality comparison</p>
        </div>
      </div>
    )
  }

  // Slider mode
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-center">{name}</h2>
      
      <div 
        ref={containerRef}
        className="relative w-full mx-auto overflow-hidden rounded-lg shadow-2xl cursor-ew-resize"
        style={{ maxWidth: `${maxWidth === 4 ? '56rem' : maxWidth + 'px'}` }}
        onMouseMove={handleMouseMove}
        onTouchMove={handleTouchMove}
        onMouseDown={() => setIsDragging(true)}
        onTouchStart={() => setIsDragging(true)}
        onTouchEnd={() => setIsDragging(false)}
      >
        {/* Original image (background) */}
        <div className="relative w-full">
          {!originalLoaded ? (
            <LoadingSkeleton 
              width={maxWidth === 4 ? '100%' : maxWidth + 'px'} 
              height={maxWidth === 4 ? '84vh' : (maxWidth * 1.344) + 'px'} 
            />
          ) : cropMode === 'css' ? (
            <div 
              className="overflow-hidden"
              style={{ 
                width: `${maxWidth === 4 ? '100%' : maxWidth + 'px'}`,
                height: `${maxWidth === 4 ? '84vh' : (maxWidth * 1.344) + 'px'}` // Maintain 1.344 ratio
              }}
            >
              <img 
                src={originalSrc} 
                alt="Original" 
                className="block"
                draggable={false}
                style={{ width: `${maxWidth === 4 ? '100%' : maxWidth + 'px'}`, height: 'auto' }}
              />
            </div>
          ) : (
            <img 
              src={originalSrc} 
              alt="Original" 
              className="block"
              draggable={false}
              style={{ width: `${maxWidth === 4 ? '100%' : maxWidth + 'px'}`, height: 'auto' }}
            />
          )}
          
          {/* Label Original */}
          {originalLoaded && (
            <div className="absolute top-4 left-4 bg-black/70 text-white px-3 py-1 rounded-md text-sm font-medium">
              {originalLabel}
            </div>
          )}
        </div>

        {/* Cropped image (foreground with mask) */}
        {croppedLoaded && (
          <div 
            className="absolute top-0 left-0 w-full h-full overflow-hidden"
            style={{ 
              clipPath: `inset(0 ${100 - sliderPosition}% 0 0)`
            }}
          >
            <div className="relative w-full h-full">
              {cropMode === 'css' ? (
                <div 
                  className="overflow-hidden"
                  style={{ 
                    width: `${maxWidth === 4 ? '100%' : maxWidth + 'px'}`,
                    height: `${maxWidth === 4 ? '84vh' : (maxWidth * 1.344) + 'px'}`
                  }}
                >
                  <img 
                    src={croppedSrc} 
                    alt="Cropped" 
                    className="block"
                    draggable={false}
                    style={{ width: `${maxWidth === 4 ? '100%' : maxWidth + 'px'}`, height: 'auto' }}
                  />
                </div>
              ) : (
                <img 
                  src={croppedSrc} 
                  alt="Cropped" 
                  className="block"
                  draggable={false}
                  style={{ width: `${maxWidth === 4 ? '100%' : maxWidth + 'px'}`, height: 'auto' }}
                />
              )}
              {/* Label Cropped */}
              <div className="absolute top-4 right-4 bg-green-600/70 text-white px-3 py-1 rounded-md text-sm font-medium">
                {croppedLabel}
              </div>
            </div>
          </div>
        )}

        {/* Separation line */}
        <div 
          className="absolute top-0 w-0.5 h-full bg-white shadow-lg transition-none"
          style={{ left: `${sliderPosition}%` }}
        >
          {/* Slider handle */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" transform="rotate(90 12 12)" />
            </svg>
          </div>
        </div>

      </div>

      {/* Controls */}
      <div className="flex justify-center items-center gap-4 text-sm">
        <button
          onClick={() => setSliderPosition(0)}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors"
        >
          Show ContentHero
        </button>
        <button
          onClick={() => setSliderPosition(50)}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors"
        >
          50/50
        </button>
        <button
          onClick={() => setSliderPosition(100)}
          className="px-4 py-2 bg-green-700 hover:bg-green-600 rounded-md transition-colors"
        >
          Show Quarter Card
        </button>
      </div>
    </div>
  )
}