'use client'

import { useState, useEffect, useCallback } from 'react'

interface ImagePair {
  contentHero: string
  quarterCard: string
  photosetId: string
  uniqueId: string
}

interface ImageStatus {
  loading: boolean
  loaded: boolean
  error: boolean
}

interface PreloadedImages {
  [url: string]: ImageStatus
}

export function useImagePreloader(imagePairs: ImagePair[], currentIndex: number, bufferSize: number = 2) {
  const [preloadedImages, setPreloadedImages] = useState<PreloadedImages>({})
  
  // Preload an image and update its status
  const preloadImage = useCallback((url: string) => {
    if (preloadedImages[url]?.loaded || preloadedImages[url]?.loading) {
      return // Already loaded or loading
    }

    // Set loading state
    setPreloadedImages(prev => ({
      ...prev,
      [url]: { loading: true, loaded: false, error: false }
    }))

    const img = new Image()
    
    img.onload = () => {
      setPreloadedImages(prev => ({
        ...prev,
        [url]: { loading: false, loaded: true, error: false }
      }))
    }
    
    img.onerror = () => {
      setPreloadedImages(prev => ({
        ...prev,
        [url]: { loading: false, loaded: false, error: true }
      }))
    }
    
    img.src = url
  }, [preloadedImages])

  // Get indices to preload (current ± bufferSize)
  const getIndicesToPreload = useCallback((index: number) => {
    const indices: number[] = []
    for (let i = -bufferSize; i <= bufferSize; i++) {
      const targetIndex = index + i
      if (targetIndex >= 0 && targetIndex < imagePairs.length) {
        indices.push(targetIndex)
      }
    }
    return indices
  }, [bufferSize, imagePairs.length])

  // Clean up images that are too far from current index
  const cleanupDistantImages = useCallback((currentIndex: number) => {
    const indicesToKeep = getIndicesToPreload(currentIndex)
    const urlsToKeep = new Set<string>()
    
    indicesToKeep.forEach(index => {
      if (imagePairs[index]) {
        urlsToKeep.add(imagePairs[index].contentHero)
        urlsToKeep.add(imagePairs[index].quarterCard)
      }
    })

    setPreloadedImages(prev => {
      const cleaned: PreloadedImages = {}
      Object.keys(prev).forEach(url => {
        if (urlsToKeep.has(url)) {
          cleaned[url] = prev[url]
        }
      })
      return cleaned
    })
  }, [imagePairs, getIndicesToPreload])

  // Effect to preload images around current index
  useEffect(() => {
    if (imagePairs.length === 0) return

    const indicesToPreload = getIndicesToPreload(currentIndex)
    
    // Preload images for relevant indices
    indicesToPreload.forEach(index => {
      const pair = imagePairs[index]
      if (pair) {
        preloadImage(pair.contentHero)
        preloadImage(pair.quarterCard)
      }
    })

    // Clean up distant images after a delay to avoid flickering
    const cleanupTimer = setTimeout(() => {
      cleanupDistantImages(currentIndex)
    }, 1000)

    return () => clearTimeout(cleanupTimer)
  }, [currentIndex, imagePairs, preloadImage, getIndicesToPreload, cleanupDistantImages])

  // Helper function to check if current pair is ready
  const isCurrentPairReady = useCallback((index: number) => {
    if (!imagePairs[index]) return false
    
    const pair = imagePairs[index]
    const contentHeroStatus = preloadedImages[pair.contentHero]
    const quarterCardStatus = preloadedImages[pair.quarterCard]
    
    return contentHeroStatus?.loaded && quarterCardStatus?.loaded
  }, [imagePairs, preloadedImages])

  // Helper function to check if current pair is loading
  const isCurrentPairLoading = useCallback((index: number) => {
    if (!imagePairs[index]) return false
    
    const pair = imagePairs[index]
    const contentHeroStatus = preloadedImages[pair.contentHero]
    const quarterCardStatus = preloadedImages[pair.quarterCard]
    
    return contentHeroStatus?.loading || quarterCardStatus?.loading || 
           !contentHeroStatus || !quarterCardStatus
  }, [imagePairs, preloadedImages])

  // Helper function to get image status
  const getImageStatus = useCallback((url: string): ImageStatus => {
    return preloadedImages[url] || { loading: false, loaded: false, error: false }
  }, [preloadedImages])

  return {
    preloadedImages,
    isCurrentPairReady,
    isCurrentPairLoading,
    getImageStatus,
    preloadImage
  }
}