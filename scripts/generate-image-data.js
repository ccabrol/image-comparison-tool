#!/usr/bin/env node

const fs = require('fs')
const path = require('path')

// Generate static data for both local and CDN image pairs
function generateImageData() {
  const results = {
    local: [],
    transform: []
  }

  try {
    // Paths to local folders
    const contentHeroDir = path.join(__dirname, '../public/images')
    const quarterCardDir = path.join(__dirname, '../public/quarterCard')

    // Read both directories
    const contentHeroFiles = fs.readdirSync(contentHeroDir)
    const quarterCardFiles = fs.readdirSync(quarterCardDir)

    console.log(`Found ${contentHeroFiles.length} ContentHero files`)
    console.log(`Found ${quarterCardFiles.length} QuarterCard files`)

    // Generate local image pairs (for /api/oldvsnew)
    const localImagePairs = []
    const localPhotosets = new Map()

    // Get photoset IDs from contentHero files, prioritizing cropped versions
    contentHeroFiles.forEach(file => {
      const match = file.match(/photoset-(\d+)-/)
      if (match && (file.endsWith('.jpg') || file.endsWith('.jpeg') || file.endsWith('.png'))) {
        const photosetId = match[1]
        if (!localPhotosets.has(photosetId)) {
          localPhotosets.set(photosetId, [])
        }
        localPhotosets.get(photosetId).push(file)
      }
    })

    // Prioritize cropped versions for each photoset
    localPhotosets.forEach((files, photosetId) => {
      const croppedFile = files.find(file => file.includes('_cropped'))
      if (croppedFile) {
        // Move cropped file to the front
        const filtered = files.filter(file => !file.includes('_cropped'))
        localPhotosets.set(photosetId, [croppedFile, ...filtered])
      }
    })

    // Match with quarterCard files
    quarterCardFiles.forEach(file => {
      const match = file.match(/photoset-(\d+)-/)
      if (match && (file.endsWith('.jpg') || file.endsWith('.jpeg') || file.endsWith('.png'))) {
        const photosetId = match[1]
        const contentHeroFiles = localPhotosets.get(photosetId)

        if (contentHeroFiles && contentHeroFiles.length > 0) {
          const contentHeroFile = contentHeroFiles[0]
          const uniqueId = `${photosetId}-${contentHeroFile}-${file}`

          localImagePairs.push({
            contentHero: `/images/${contentHeroFile}`,
            quarterCard: `/quarterCard/${file}`,
            photosetId: photosetId,
            uniqueId: uniqueId
          })
        }
      }
    })

    results.local = localImagePairs
    console.log(`Generated ${localImagePairs.length} local image pairs`)

    // Generate CDN transform pairs (for /api/transform)
    const transformImagePairs = []
    const transformPhotosets = new Map()

    // Get photoset IDs from contentHero CROPPED files only
    contentHeroFiles.forEach(file => {
      const match = file.match(/photoset-(\d+)-/)
      if (match && file.includes('_cropped') && (file.endsWith('.jpg') || file.endsWith('.jpeg') || file.endsWith('.png'))) {
        const photosetId = match[1]
        if (!transformPhotosets.has(photosetId)) {
          transformPhotosets.set(photosetId, [])
        }
        transformPhotosets.get(photosetId).push(file)
      }
    })

    // Find matching quarterCard files for CDN
    quarterCardFiles.forEach(file => {
      const match = file.match(/photoset-(\d+)-/)
      if (match && (file.endsWith('.jpg') || file.endsWith('.jpeg') || file.endsWith('.png'))) {
        const photosetId = match[1]
        const contentHeroFiles = transformPhotosets.get(photosetId)

        if (contentHeroFiles && contentHeroFiles.length > 0) {
          const contentHeroFile = contentHeroFiles[0]
          const uniqueId = `${photosetId}-${contentHeroFile}-${file}`

          // Transform URLs to external CDN
          const originalContentHeroName = contentHeroFile.replace('_cropped', '')
          const contentHeroUrl = `https://transform.gammacdn.com/media/${originalContentHeroName}`
          const quarterCardUrl = `https://transform.gammacdn.com/media/${file}`

          transformImagePairs.push({
            contentHero: contentHeroUrl,
            quarterCard: quarterCardUrl,
            photosetId: photosetId,
            uniqueId: uniqueId
          })
        }
      }
    })

    results.transform = transformImagePairs
    console.log(`Generated ${transformImagePairs.length} transform image pairs`)

    return results

  } catch (error) {
    console.error('Error generating image data:', error)
    throw error
  }
}

// Generate and save the data
const imageData = generateImageData()

// Save to JSON files
const outputDir = path.join(__dirname, '../app/data')
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true })
}

fs.writeFileSync(
  path.join(outputDir, 'image-pairs.json'),
  JSON.stringify(imageData, null, 2)
)

console.log('\n✅ Image data generated successfully!')
console.log(`📁 Saved to: app/data/image-pairs.json`)
console.log(`📊 Local pairs: ${imageData.local.length}`)
console.log(`🌐 Transform pairs: ${imageData.transform.length}`)