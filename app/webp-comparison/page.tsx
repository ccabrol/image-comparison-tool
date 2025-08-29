'use client'

import { useState, useEffect, useCallback } from 'react'

interface WebPResult {
  index: number
  name: string
  description: string
  options: any
  fullParams: {
    resize: any
    webp: any
  }
  buffer: string
  fileSize: number
  fileSizeKB: number
  processTime: number
  dimensions: { width: number; height: number }
  compressionRatio: number
}

interface ImageOption {
  name: string
  displayName: string
  category: string
}

interface APIResponse {
  success: boolean
  originalSize: number
  originalSizeKB: number
  requestedDimensions: { width: number; height?: number }
  results: WebPResult[]
  error?: string
}

export default function WebPComparison() {
  const [width, setWidth] = useState(400)
  const [results, setResults] = useState<WebPResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [originalSize, setOriginalSize] = useState(0)
  const [originalSizeKB, setOriginalSizeKB] = useState(0)
  const [availableImages, setAvailableImages] = useState<ImageOption[]>([])
  const [selectedImage, setSelectedImage] = useState('klara-kulikova-Qvgn_dEEYTs-unsplash.jpg')
  const [loadingImages, setLoadingImages] = useState(false)
  const [editingParams, setEditingParams] = useState<{[key: number]: any}>({})
  const [editMode, setEditMode] = useState(false)
  const [minimizedCards, setMinimizedCards] = useState<{[key: number]: boolean}>({})
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const [resultOrder, setResultOrder] = useState<number[]>([])
  const [zoomLevel, setZoomLevel] = useState(1)
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const [panStart, setPanStart] = useState({ x: 0, y: 0 })

  const fetchImages = useCallback(async (newWidth: number, imageName?: string) => {
    setLoading(true)
    setError(null)

    try {
      const imageParam = imageName || selectedImage
      const response = await fetch(`/api/sharp-webp?width=${newWidth}&image=${encodeURIComponent(imageParam)}`)
      const data: APIResponse = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Erreur lors du traitement des images')
      }

      setResults(data.results)
      setOriginalSize(data.originalSize)
      setOriginalSizeKB(data.originalSizeKB)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [selectedImage])

  const fetchAvailableImages = useCallback(async () => {
    setLoadingImages(true)
    try {
      const response = await fetch('/api/images')
      const data = await response.json()
      if (data.success) {
        setAvailableImages(data.images)
      }
    } catch (err) {
      console.error('Erreur lors du chargement des images:', err)
    } finally {
      setLoadingImages(false)
    }
  }, [])

  useEffect(() => {
    fetchAvailableImages()
  }, [fetchAvailableImages])

  useEffect(() => {
    fetchImages(width)
  }, [width, fetchImages])

  // Initialize result order when results change
  useEffect(() => {
    if (results.length > 0) {
      setResultOrder(results.map((_, index) => index))
    }
  }, [results])

  const handleWidthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newWidth = parseInt(e.target.value)
    setWidth(newWidth)
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newImage = e.target.value
    setSelectedImage(newImage)
    fetchImages(width, newImage)
  }

  const handleParamEdit = (resultIndex: number, paramPath: string, value: any) => {
    setEditingParams(prev => ({
      ...prev,
      [resultIndex]: {
        ...prev[resultIndex],
        [paramPath]: value
      }
    }))
  }

  const applyCustomParams = async () => {
    if (Object.keys(editingParams).length === 0) return

    setLoading(true)
    setError(null)

    try {
      // Créer les configurations personnalisées basées sur les résultats actuels
      const customConfigs = results.map((result, index) => {
        const editedParams = editingParams[index]
        if (!editedParams) return {
          name: result.name,
          description: result.description,
          options: result.options
        }

        // Appliquer les modifications
        const newOptions = { ...result.options }
        Object.keys(editedParams).forEach(key => {
          if (key.startsWith('webp.')) {
            const webpKey = key.replace('webp.', '')
            newOptions[webpKey] = editedParams[key]
          }
        })

        return {
          name: result.name,
          description: result.description + ' (Modifié)',
          options: newOptions
        }
      })

      const imageParam = selectedImage
      const response = await fetch(`/api/sharp-webp?width=${width}&image=${encodeURIComponent(imageParam)}&customConfigs=${encodeURIComponent(JSON.stringify(customConfigs))}`)
      const data: APIResponse = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Erreur lors du traitement des images')
      }

      setResults(data.results)
      setOriginalSize(data.originalSize)
      setOriginalSizeKB(data.originalSizeKB)
      setEditingParams({}) // Reset editing params
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }

  const toggleMinimized = (index: number) => {
    setMinimizedCards(prev => ({
      ...prev,
      [index]: !prev[index]
    }))
  }

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault()
    if (draggedIndex === null) return

    const newOrder = [...resultOrder]
    const draggedItem = newOrder[draggedIndex]
    
    // Remove dragged item and insert at new position
    newOrder.splice(draggedIndex, 1)
    newOrder.splice(dropIndex, 0, draggedItem)
    
    setResultOrder(newOrder)
    setDraggedIndex(null)
  }

  const zoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 0.2, 3))
  }

  const zoomOut = () => {
    setZoomLevel(prev => Math.max(prev - 0.2, 0.5))
  }

  const resetZoom = () => {
    setZoomLevel(1)
    setPanOffset({ x: 0, y: 0 })
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoomLevel > 1 && e.button === 0) { // Left click only
      setIsPanning(true)
      setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y })
      e.preventDefault()
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning && zoomLevel > 1) {
      setPanOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      })
    }
  }

  const handleMouseUp = () => {
    setIsPanning(false)
  }

  const handleWheel = (e: React.WheelEvent) => {
    if (zoomLevel > 1) {
      e.preventDefault()
      const deltaX = e.deltaX
      const deltaY = e.deltaY
      
      setPanOffset(prev => ({
        x: prev.x - deltaX,
        y: prev.y - deltaY
      }))
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024 * 100) / 100} KB`
    return `${Math.round(bytes / (1024 * 1024) * 100) / 100} MB`
  }

  const getCompressionColor = (ratio: number): string => {
    if (ratio > 80) return 'text-green-400'
    if (ratio > 60) return 'text-yellow-400'
    if (ratio > 40) return 'text-orange-400'
    return 'text-red-400'
  }

  return (
    <main 
      className={`min-h-screen p-8 bg-gray-900 ${zoomLevel > 1 ? 'overflow-hidden' : ''}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      style={{ cursor: zoomLevel > 1 ? (isPanning ? 'grabbing' : 'grab') : 'default' }}
    >
      <div 
        className="max-w-7xl mx-auto transition-transform duration-200"
        style={{ 
          transform: `scale(${zoomLevel}) translate(${panOffset.x / zoomLevel}px, ${panOffset.y / zoomLevel}px)`,
          transformOrigin: 'top left'
        }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            Comparaison WebP avec Sharp
          </h1>
          <p className="text-gray-400">
            Testez différents paramètres de compression WebP en temps réel
          </p>
        </div>

        {/* Controls */}
        <div className="bg-gray-800 rounded-lg p-6 mb-8">
          {/* Image Selector */}
          <div className="mb-6">
            <label htmlFor="image-select" className="block text-white font-medium mb-3">
              Sélectionner une image:
            </label>
            <select
              id="image-select"
              value={selectedImage}
              onChange={handleImageChange}
              disabled={loadingImages}
              className="w-full px-4 py-3 bg-gray-700 text-white rounded-md border border-gray-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
            >
              {loadingImages ? (
                <option>Chargement des images...</option>
              ) : (
                availableImages.map((image) => (
                  <option key={image.name} value={image.name}>
                    {image.displayName} {image.category === 'main' && '⭐'} {image.category === 'testimg' && '🧪'}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="flex items-center gap-4 flex-1">
              <label htmlFor="width" className="text-white font-medium min-w-[60px]">
                Largeur:
              </label>
              <input
                id="width"
                type="range"
                min="100"
                max="1200"
                step="50"
                value={width}
                onChange={handleWidthChange}
                className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
              />
              <input
                type="number"
                min="100"
                max="1200"
                step="50"
                value={width}
                onChange={handleWidthChange}
                className="w-20 px-3 py-2 bg-gray-700 text-white rounded-md border border-gray-600 focus:border-blue-500 focus:outline-none"
              />
              <span className="text-gray-400 min-w-[20px]">px</span>
            </div>
            
            {originalSizeKB > 0 && (
              <div className="text-center">
                <div className="text-sm text-gray-400">Image originale</div>
                <div className="text-lg font-semibold text-white">
                  {formatFileSize(originalSize)}
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={() => setEditMode(!editMode)}
                className={`px-4 py-2 rounded-md transition-colors font-medium ${
                  editMode 
                    ? 'bg-orange-600 hover:bg-orange-700 text-white' 
                    : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                }`}
              >
                {editMode ? '✏️ Mode Édition' : '⚙️ Éditer Params'}
              </button>
              
              {editMode && Object.keys(editingParams).length > 0 && (
                <button
                  onClick={applyCustomParams}
                  disabled={loading}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-md transition-colors text-white font-medium disabled:opacity-50"
                >
                  💾 Sauvegarder
                </button>
              )}
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setMinimizedCards({})}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors text-white text-sm"
                  title="Développer toutes les cartes"
                >
                  🔼 Tout
                </button>
                <button
                  onClick={() => {
                    const allMinimized = results.reduce((acc, _, index) => {
                      acc[index] = true
                      return acc
                    }, {} as {[key: number]: boolean})
                    setMinimizedCards(allMinimized)
                  }}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors text-white text-sm"
                  title="Minimiser toutes les cartes"
                >
                  🔽 Tout
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
            <p className="text-gray-400">Traitement des images...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-900/20 border border-red-500 text-red-400 px-6 py-4 rounded-lg mb-8">
            <p className="font-medium">Erreur :</p>
            <p>{error}</p>
          </div>
        )}

        {/* Results Grid */}
        {!loading && results.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
            {resultOrder.map((originalIndex, displayIndex) => {
              const result = results[originalIndex]
              const isMinimized = minimizedCards[originalIndex]
              return (
              <div 
                key={result.index} 
                className={`bg-gray-800 rounded-lg overflow-hidden shadow-xl transition-all duration-200 ${
                  zoomLevel > 1 ? 'cursor-default' : 'cursor-move'
                } ${
                  draggedIndex === displayIndex ? 'opacity-50 scale-95' : ''
                } ${isMinimized ? 'h-fit' : ''}`}
                draggable={zoomLevel <= 1}
                onDragStart={zoomLevel <= 1 ? (e) => handleDragStart(e, displayIndex) : undefined}
                onDragOver={zoomLevel <= 1 ? handleDragOver : undefined}
                onDrop={zoomLevel <= 1 ? (e) => handleDrop(e, displayIndex) : undefined}
              >
                {/* Image */}
                <div className="relative p-4 bg-gray-700">
                  <img
                    src={result.name.startsWith('Original') 
                      ? `data:image/jpeg;base64,${result.buffer}` 
                      : `data:image/webp;base64,${result.buffer}`
                    }
                    alt={result.name}
                    className="mx-auto"
                    style={result.name.startsWith('Original') ? {
                      maxWidth: 'none',
                      width: `${result.dimensions.width}px`,
                      height: `${result.dimensions.height}px`,
                      objectFit: 'cover'
                    } : { 
                      maxWidth: 'none',
                      width: 'auto',
                      height: 'auto'
                    }}
                  />
                  {/* Badge */}
                  <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-sm font-medium">
                    {result.name}
                  </div>
                  {/* Minimize Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleMinimized(originalIndex)
                    }}
                    className="absolute top-2 right-2 bg-black/70 hover:bg-black/90 text-white p-1 rounded text-sm font-medium transition-colors"
                    title={isMinimized ? "Développer" : "Minimiser"}
                  >
                    {isMinimized ? '🔼' : '🔽'}
                  </button>
                </div>

                {/* Info */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-semibold text-white">
                      {result.name}
                    </h3>
                    {isMinimized && (
                      <div className="text-xs text-gray-400">
                        {formatFileSize(result.fileSize)} • -{result.compressionRatio}%
                      </div>
                    )}
                  </div>
                  
                  {!isMinimized && (
                    <>
                      <p className="text-sm text-gray-400 mb-3">
                        {result.description}
                      </p>

                  {/* Stats */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Taille :</span>
                      <span className="text-white font-medium">
                        {formatFileSize(result.fileSize)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Compression :</span>
                      <span className={`font-medium ${getCompressionColor(result.compressionRatio)}`}>
                        -{result.compressionRatio}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Dimensions :</span>
                      <span className="text-white">
                        {result.dimensions.width}×{result.dimensions.height}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Traitement :</span>
                      <span className="text-white">
                        {result.processTime}ms
                      </span>
                    </div>
                  </div>

                  {/* Options */}
                  <div className="mt-3 pt-3 border-t border-gray-700">
                    {!editMode ? (
                      <>
                        <div className="text-xs text-gray-500 mb-2">
                          <strong>WebP Options :</strong>{' '}
                          {JSON.stringify(result.options, null, 0)
                            .replace(/[{}]/g, '')
                            .replace(/"/g, '')
                            .replace(/:/g, ': ')
                            .replace(/,/g, ', ')}
                        </div>
                        <div className="text-xs text-gray-600">
                          <strong>Full Sharp Params :</strong>
                          <pre className="mt-1 text-xs bg-gray-900 p-2 rounded overflow-x-auto">
{JSON.stringify(result.fullParams, null, 2)}
                          </pre>
                        </div>
                      </>
                    ) : result.name.startsWith('Original') ? (
                      <div className="text-xs text-gray-500">
                        <strong>Image originale :</strong> Aucun traitement appliqué
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="text-xs text-yellow-400 font-medium">
                          🔧 Mode Édition - WebP Options:
                        </div>
                        {Object.keys(result.options).map((key) => (
                          <div key={key} className="flex items-center gap-2">
                            <label className="text-xs text-gray-400 min-w-[80px]">{key}:</label>
                            {typeof result.options[key] === 'boolean' ? (
                              <input
                                type="checkbox"
                                checked={editingParams[result.index]?.[`webp.${key}`] ?? result.options[key]}
                                onChange={(e) => handleParamEdit(result.index, `webp.${key}`, e.target.checked)}
                                className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500 focus:ring-2"
                              />
                            ) : typeof result.options[key] === 'number' ? (
                              <input
                                type="number"
                                value={editingParams[result.index]?.[`webp.${key}`] ?? result.options[key]}
                                onChange={(e) => handleParamEdit(result.index, `webp.${key}`, parseInt(e.target.value))}
                                className="w-20 px-2 py-1 text-xs bg-gray-700 text-white border border-gray-600 rounded focus:border-blue-500 focus:outline-none"
                                min={key === 'quality' ? 0 : undefined}
                                max={key === 'quality' ? 100 : undefined}
                              />
                            ) : (
                              <input
                                type="text"
                                value={editingParams[result.index]?.[`webp.${key}`] ?? result.options[key]}
                                onChange={(e) => handleParamEdit(result.index, `webp.${key}`, e.target.value)}
                                className="flex-1 px-2 py-1 text-xs bg-gray-700 text-white border border-gray-600 rounded focus:border-blue-500 focus:outline-none"
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                    </>
                  )}
                </div>
              </div>
            )})}
          </div>
        )}

        {/* Summary */}
        {!loading && results.length > 0 && (
          <div className="mt-8 bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4">
              Résumé des Performances
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-sm text-gray-400">Meilleure Compression</div>
                <div className="text-lg font-semibold text-green-400">
                  {Math.max(...results.map(r => r.compressionRatio))}%
                </div>
                <div className="text-xs text-gray-500">
                  {results.find(r => r.compressionRatio === Math.max(...results.map(r => r.compressionRatio)))?.name}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-400">Plus Petit Fichier</div>
                <div className="text-lg font-semibold text-blue-400">
                  {formatFileSize(Math.min(...results.map(r => r.fileSize)))}
                </div>
                <div className="text-xs text-gray-500">
                  {results.find(r => r.fileSize === Math.min(...results.map(r => r.fileSize)))?.name}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-400">Plus Rapide</div>
                <div className="text-lg font-semibold text-yellow-400">
                  {Math.min(...results.map(r => r.processTime))}ms
                </div>
                <div className="text-xs text-gray-500">
                  {results.find(r => r.processTime === Math.min(...results.map(r => r.processTime)))?.name}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-400">Économie Moyenne</div>
                <div className="text-lg font-semibold text-purple-400">
                  {Math.round(results.reduce((acc, r) => acc + r.compressionRatio, 0) / results.length)}%
                </div>
                <div className="text-xs text-gray-500">
                  Sur {results.length} formats
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Zoom Controls */}
      <div className="fixed bottom-6 right-6 flex flex-col gap-2 z-50">
        <button
          onClick={zoomIn}
          disabled={zoomLevel >= 3}
          className="w-12 h-12 bg-black/80 hover:bg-black/90 text-white rounded-full flex items-center justify-center text-xl font-bold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
          title="Zoom In (+ 20%)"
        >
          +
        </button>
        <button
          onClick={resetZoom}
          className="w-12 h-12 bg-black/80 hover:bg-black/90 text-white rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 shadow-lg"
          title={`Zoom Reset (${Math.round(zoomLevel * 100)}%)`}
        >
          {Math.round(zoomLevel * 100)}%
        </button>
        <button
          onClick={zoomOut}
          disabled={zoomLevel <= 0.5}
          className="w-12 h-12 bg-black/80 hover:bg-black/90 text-white rounded-full flex items-center justify-center text-xl font-bold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
          title="Zoom Out (- 20%)"
        >
          -
        </button>
      </div>

      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #3B82F6;
          cursor: pointer;
        }
        
        .slider::-moz-range-thumb {
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #3B82F6;
          cursor: pointer;
          border: none;
        }
      `}</style>
    </main>
  )
}