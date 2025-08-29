'use client'

import { useState, useEffect } from 'react'
import ImageComparisonSlider from '../components/ImageComparisonSlider'
import { useImagePreloader } from '../hooks/useImagePreloader'

interface ImagePair {
  contentHero: string
  quarterCard: string
  photosetId: string
  uniqueId: string
}

export default function Transform() {
  const [imagePairs, setImagePairs] = useState<ImagePair[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [comparisonMode, setComparisonMode] = useState<'slider' | 'side-by-side'>('side-by-side')
  const [transformEnabled, setTransformEnabled] = useState<boolean>(true)
  const [contentHeroWidth, setContentHeroWidth] = useState<number>(600)
  const [quarterCardWidth, setQuarterCardWidth] = useState<number>(600)

  // Add transform width to URLs
  const getTransformUrl = (url: string, width: number) => {
    return transformEnabled ? `${url}?width=${width}` : url
  }

  // Create transformed image pairs with width parameter
  const transformedImagePairs = imagePairs.map(pair => ({
    ...pair,
    contentHero: getTransformUrl(pair.contentHero, contentHeroWidth),
    quarterCard: getTransformUrl(pair.quarterCard, quarterCardWidth)
  }))

  // Initialize lazy loading with transformed URLs
  const { isCurrentPairReady, isCurrentPairLoading, getImageStatus } = useImagePreloader(transformedImagePairs, currentIndex)

  useEffect(() => {
    fetchImages()
  }, [])

  // Set initial index from URL after images are loaded
  useEffect(() => {
    if (imagePairs.length > 0) {
      const urlParams = new URLSearchParams(window.location.search)
      const indexParam = urlParams.get('index')
      if (indexParam) {
        const index = parseInt(indexParam)
        if (!isNaN(index) && index >= 0 && index < imagePairs.length) {
          setCurrentIndex(index)
        }
      }
    }
  }, [imagePairs])

  useEffect(() => {
    // Keyboard shortcuts
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        navigatePrevious()
      } else if (e.key === 'ArrowRight') {
        navigateNext()
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [currentIndex, imagePairs.length])

  const fetchImages = async () => {
    try {
      const response = await fetch('/api/transform')
      if (!response.ok) throw new Error('Failed to fetch images')
      
      const data = await response.json()
      setImagePairs(data.pairs)
      setLoading(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      setLoading(false)
    }
  }

  const navigatePrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : imagePairs.length - 1))
  }

  const navigateNext = () => {
    setCurrentIndex((prev) => (prev < imagePairs.length - 1 ? prev + 1 : 0))
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl">Loading images from CDN...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-red-500">Error: {error}</div>
      </div>
    )
  }

  if (imagePairs.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">No matching image pairs found</div>
      </div>
    )
  }

  const currentPair = transformedImagePairs[currentIndex]
  const originalPair = imagePairs[currentIndex]

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-4">
          <a
            href={`/?index=${currentIndex}`}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors text-white font-medium"
          >
            Local Compare
          </a>
          <h1 className="text-3xl font-bold text-center">
            Transform CDN Comparison
          </h1>
          <div></div>
        </div>

        {/* Transform Width Control */}
        <div className="flex justify-center mb-4">
          <div className="bg-gray-800 rounded-lg p-4 space-y-4">
            {/* Enable/Disable Transform */}
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-white font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={transformEnabled}
                  onChange={(e) => setTransformEnabled(e.target.checked)}
                  className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
                />
                Enable Transform Width
              </label>
            </div>
            
            {transformEnabled && (
              <>
                {/* ContentHero Width */}
                <div className="flex items-center gap-4">
                  <label className="text-white font-medium min-w-[140px]">
                    ContentHero Width:
                  </label>
                  <input
                    type="number"
                    value={contentHeroWidth}
                    onChange={(e) => setContentHeroWidth(Number(e.target.value))}
                    min="100"
                    max="2000"
                    step="50"
                    className="w-20 px-2 py-1 rounded bg-gray-700 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
                  />
                  <span className="text-gray-400 text-sm">px</span>
                  <div className="flex gap-2">
                    {[400, 600, 800, 1000].map((width) => (
                      <button
                        key={width}
                        onClick={() => setContentHeroWidth(width)}
                        className={`px-3 py-1 rounded text-sm transition-colors ${
                          contentHeroWidth === width
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        }`}
                      >
                        {width}px
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quarter Card Width */}
                <div className="flex items-center gap-4">
                  <label className="text-white font-medium min-w-[140px]">
                    Quarter Card Width:
                  </label>
                  <input
                    type="number"
                    value={quarterCardWidth}
                    onChange={(e) => setQuarterCardWidth(Number(e.target.value))}
                    min="100"
                    max="2000"
                    step="50"
                    className="w-20 px-2 py-1 rounded bg-gray-700 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
                  />
                  <span className="text-gray-400 text-sm">px</span>
                  <div className="flex gap-2">
                    {[400, 600, 800, 1000].map((width) => (
                      <button
                        key={width}
                        onClick={() => setQuarterCardWidth(width)}
                        className={`px-3 py-1 rounded text-sm transition-colors ${
                          quarterCardWidth === width
                            ? 'bg-green-600 text-white'
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        }`}
                      >
                        {width}px
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sync Button */}
                <div className="flex justify-center">
                  <button
                    onClick={() => {
                      setContentHeroWidth(600)
                      setQuarterCardWidth(600)
                    }}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded text-white text-sm transition-colors"
                  >
                    Reset Both to 600px
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="flex justify-center mb-6">
          <div className="bg-gray-800 rounded-lg p-1 flex gap-1">
            <button
              onClick={() => setComparisonMode('side-by-side')}
              className={`px-4 py-2 rounded-md transition-colors ${
                comparisonMode === 'side-by-side' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-transparent text-gray-400 hover:text-white'
              }`}
            >
              <svg className="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
              </svg>
              Side by Side
            </button>
            <button
              onClick={() => setComparisonMode('slider')}
              className={`px-4 py-2 rounded-md transition-colors ${
                comparisonMode === 'slider' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-transparent text-gray-400 hover:text-white'
              }`}
            >
              <svg className="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" transform="rotate(90 12 12)" />
              </svg>
              Slider
            </button>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={navigatePrevious}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Previous
          </button>

          <div className="text-center">
            <span className="text-lg">
              {currentIndex + 1} / {imagePairs.length}
            </span>
            <div className="text-sm text-gray-400">
              Photoset ID: {originalPair?.photosetId}
            </div>
          </div>

          <button
            onClick={navigateNext}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors flex items-center gap-2"
          >
            Next
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Image Comparison */}
        <ImageComparisonSlider
          key={`${currentPair.uniqueId}-${transformEnabled}-${contentHeroWidth}-${quarterCardWidth}`}
          originalSrc={currentPair.contentHero}
          croppedSrc={currentPair.quarterCard}
          name={`Photoset ${originalPair?.photosetId}`}
          originalLabel="ContentHero Mobile Cropped (CDN)"
          croppedLabel="Quarter Card (CDN)"
          maxWidth={Math.max(contentHeroWidth, quarterCardWidth)}
          mode={comparisonMode}
          cropMode="css"
          isLoading={isCurrentPairLoading(currentIndex)}
          originalLoaded={getImageStatus(currentPair.contentHero).loaded}
          croppedLoaded={getImageStatus(currentPair.quarterCard).loaded}
        />

        {/* Instructions */}
        <div className="mt-8 text-center text-gray-400 text-sm">
          {comparisonMode === 'side-by-side' ? (
            <>
              {transformEnabled ? (
                <p>Side-by-side view - ContentHero: {contentHeroWidth}px, Quarter Card: {quarterCardWidth}px from CDN</p>
              ) : (
                <p>Side-by-side view with original image sizes from CDN</p>
              )}
              <p>ContentHero Mobile is CSS-cropped to simulate 1000x1344</p>
              <p>Use arrow keys ← → to navigate</p>
            </>
          ) : (
            <>
              <p>Drag the slider to compare ContentHero Mobile vs Quarter Card from CDN</p>
              <p>Use arrow keys ← → to navigate</p>
              {transformEnabled ? (
                <p>Images scaled - ContentHero: {contentHeroWidth}px, Quarter Card: {quarterCardWidth}px</p>
              ) : (
                <p>Images displayed at original sizes</p>
              )}
            </>
          )}
        </div>

        {/* Image List */}
        <div className="mt-12">
          <h3 className="text-lg font-semibold mb-4">All Photosets ({imagePairs.length})</h3>
          <div className="grid grid-cols-8 gap-2 max-h-40 overflow-y-auto">
            {imagePairs.map((pair, index) => (
              <button
                key={pair.uniqueId}
                onClick={() => setCurrentIndex(index)}
                className={`p-2 text-xs rounded transition-colors ${
                  index === currentIndex 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-800 hover:bg-gray-700'
                }`}
              >
                {pair.photosetId}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}