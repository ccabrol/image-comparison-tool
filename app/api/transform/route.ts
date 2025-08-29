import { NextResponse } from 'next/server'
import imageData from '../../data/image-pairs.json'


export async function GET() {
  try {
    const imagePairs = imageData.transform
    
    return NextResponse.json({ 
      pairs: imagePairs,
      total: imagePairs.length 
    })
  } catch (error) {
    console.error('Error loading image data:', error)
    return NextResponse.json({ error: 'Failed to load image data' }, { status: 500 })
  }
}