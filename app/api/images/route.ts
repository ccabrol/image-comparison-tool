import { NextResponse } from 'next/server'
import { readdir } from 'fs'
import { promisify } from 'util'
import { join } from 'path'

const readdirAsync = promisify(readdir)

export async function GET() {
  try {
    const publicDir = join(process.cwd(), 'public')
    const quarterCardDir = join(publicDir, 'quarterCard')
    const testImgDir = join(publicDir, 'testimg')
    
    // Lire les images du dossier testimg
    const testImages = await readdirAsync(testImgDir)
    const validTestImages = testImages
      .filter(file => /\.(jpg|jpeg|png)$/i.test(file))
      .map(file => `testimg/${file}`)
    
    // Lire les images du dossier quarterCard
    const quarterCardImages = await readdirAsync(quarterCardDir)
    const validQuarterCardImages = quarterCardImages
      .filter(file => /\.(jpg|jpeg|png)$/i.test(file))
      .map(file => `quarterCard/${file}`)
    
    // Ajouter l'image principale
    const mainImage = 'klara-kulikova-Qvgn_dEEYTs-unsplash.jpg'
    
    const allImages = [
      { 
        name: mainImage, 
        displayName: 'Klara Kulikova (Principal)',
        category: 'main'
      },
      ...validTestImages.map(file => ({
        name: file,
        displayName: file.replace('testimg/', '').replace(/\.(jpg|jpeg|png)$/i, ''),
        category: 'testimg'
      })),
      ...validQuarterCardImages.map(file => ({
        name: file,
        displayName: file.replace('quarterCard/', '').replace(/\.(jpg|jpeg|png)$/i, ''),
        category: 'quarterCard'
      }))
    ]

    return NextResponse.json({
      success: true,
      images: allImages,
      count: allImages.length
    })

  } catch (error) {
    console.error('Erreur lors de la lecture des images:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Erreur inconnue' 
      }, 
      { status: 500 }
    )
  }
}