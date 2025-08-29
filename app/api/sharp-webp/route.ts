import { readFileSync } from 'fs'
import { NextRequest, NextResponse } from 'next/server'
import { join } from 'path'
import sharp from 'sharp'

interface WebPConfig {
  name: string
  options: sharp.WebpOptions
  description: string
}

const webpConfigurations: WebPConfig[] = [
  {
    name: 'WebP Default',
    options: {},
    description: 'WebP sans options - compression par défaut Sharp'
  },
  {
    name: 'Standard',
    options: { quality: 80 },
    description: 'Qualité standard (défaut Sharp)'
  },
  {
    name: 'Haute Qualité',
    options: { quality: 95, effort: 5 },
    description: 'Qualité élevée avec effort modéré'
  },
  {
    name: 'Lossless',
    options: { lossless: true },
    description: 'Compression sans perte'
  },
  {
    name: 'Near Lossless',
    options: { nearLossless: true },
    description: 'Compression quasi-sans perte'
  },
  {
    name: 'Maximum Optimisation',
    options: { 
      quality: 90, 
      effort: 6, 
      smartSubsample: true 
    },
    description: 'Optimisation maximale avec effort et smart subsample'
  },
  {
    name: 'Preset Photo',
    options: { 
      quality: 85, 
      preset: 'photo' as const,
      alphaQuality: 90 
    },
    description: 'Preset optimisé pour photos'
  },
  {
    name: 'Compress Max',
    options: { 
      quality: 10, 
      effort: 6,
      smartSubsample: true,
      preset: 'picture' as const,
      alphaQuality: 10
    },
    description: 'Compression maximale pour taille fichier minimale'
  }
]

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const width = parseInt(searchParams.get('width') || '400')
    const height = parseInt(searchParams.get('height') || '0') || undefined
    const imageName = searchParams.get('image') || 'klara-kulikova-Qvgn_dEEYTs-unsplash.jpg'
    const customConfigs = searchParams.get('customConfigs')

    // Lire l'image source
    const imagePath = join(process.cwd(), 'public', imageName)
    const imageBuffer = readFileSync(imagePath)

    // Utiliser les configurations personnalisées si fournies
    let configurationsToUse = webpConfigurations
    if (customConfigs) {
      try {
        const parsedConfigs = JSON.parse(customConfigs)
        configurationsToUse = parsedConfigs
      } catch (e) {
        console.error('Erreur parsing custom configs:', e)
      }
    }

    // Obtenir les métadonnées de l'image originale
    const originalMetadata = await sharp(imageBuffer).metadata()

    // Calculer les dimensions après resize (pour affichage)
    let displayWidth = width
    let displayHeight = height || Math.round(width * (originalMetadata.height || 1) / (originalMetadata.width || 1))
    
    // Appliquer withoutEnlargement logic
    if (originalMetadata.width && originalMetadata.height) {
      if (width > originalMetadata.width) {
        displayWidth = originalMetadata.width
        displayHeight = originalMetadata.height
      }
    }

    const originalResult = {
      index: -1,
      name: 'Original (No Processing)',
      description: 'Image originale brute - aucun traitement appliqué',
      options: {},
      fullParams: {
        resize: 'Display only - no server processing',
        webp: 'none - original format preserved'
      },
      buffer: imageBuffer.toString('base64'),
      fileSize: imageBuffer.length,
      fileSizeKB: Math.round(imageBuffer.length / 1024 * 100) / 100,
      processTime: 0,
      dimensions: {
        width: displayWidth,
        height: displayHeight
      }
    }

    // Générer toutes les versions WebP
    const webpResults = await Promise.all(
      configurationsToUse.map(async (config, index) => {
        const startTime = Date.now()
        
        let sharpInstance = sharp(imageBuffer).resize({ 
          width, 
          height,
          fit: 'inside',
          withoutEnlargement: true
        })

        const outputBuffer = await sharpInstance.webp(config.options).toBuffer()
        const processTime = Date.now() - startTime

        // Calculer les métadonnées
        const metadata = await sharp(outputBuffer).metadata()

        return {
          index,
          name: config.name,
          description: config.description,
          options: config.options,
          fullParams: {
            resize: { 
              width, 
              height: height || 'auto',
              fit: 'inside',
              withoutEnlargement: true
            },
            webp: config.options
          },
          buffer: outputBuffer.toString('base64'),
          fileSize: outputBuffer.length,
          fileSizeKB: Math.round(outputBuffer.length / 1024 * 100) / 100,
          processTime,
          dimensions: {
            width: metadata.width || 0,
            height: metadata.height || 0
          }
        }
      })
    )

    // Combiner l'image originale avec les résultats WebP
    const allResults = [originalResult, ...webpResults]

    // Calculer les ratios de compression
    const originalSize = imageBuffer.length
    const resultsWithRatio = allResults.map(result => ({
      ...result,
      compressionRatio: result.name.startsWith('Original') ? 0 : Math.round((1 - result.fileSize / originalSize) * 100 * 100) / 100
    }))

    return NextResponse.json({
      success: true,
      originalSize: originalSize,
      originalSizeKB: Math.round(originalSize / 1024 * 100) / 100,
      requestedDimensions: { width, height },
      results: resultsWithRatio
    })

  } catch (error) {
    console.error('Erreur Sharp WebP:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Erreur inconnue' 
      }, 
      { status: 500 }
    )
  }
}