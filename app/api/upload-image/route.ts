import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

/**
 * Upload image to IPFS
 * 
 * Supports:
 * 1. Pinata (with JWT or API key)
 * 2. NFT.Storage
 * 3. Fallback: data URL (development only)
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('image') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No image file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'File must be an image' },
        { status: 400 }
      );
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'Image size must be less than 10MB' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Option 1: Use Pinata with JWT (preferred)
    if (process.env.PINATA_JWT_KEY) {
      try {
        const pinataFormData = new FormData();
        const blob = new Blob([buffer], { type: file.type });
        pinataFormData.append('file', blob, file.name);
        pinataFormData.append('pinataOptions', JSON.stringify({ cidVersion: 1 }));
        pinataFormData.append('pinataMetadata', JSON.stringify({ name: file.name }));

        const pinataResponse = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.PINATA_JWT_KEY}`,
          },
          body: pinataFormData,
        });

        if (pinataResponse.ok) {
          const pinataData = await pinataResponse.json();
          const imageUrl = `https://ipfs.io/ipfs/${pinataData.IpfsHash}`;
          console.log('[upload-image] Uploaded to Pinata IPFS:', imageUrl);
          return NextResponse.json({ imageUrl });
        } else {
          const errorData = await pinataResponse.json();
          console.error('Pinata JWT upload failed:', errorData);
        }
      } catch (pinataError) {
        console.error('Pinata JWT upload error:', pinataError);
      }
    }

    // Option 2: Use Pinata with API Key + Secret (fallback)
    if (process.env.PINATA_API_KEY && process.env.PINATA_SECRET_KEY) {
      try {
        const pinataFormData = new FormData();
        const blob = new Blob([buffer], { type: file.type });
        pinataFormData.append('file', blob, file.name);
        pinataFormData.append('pinataOptions', JSON.stringify({ cidVersion: 1 }));
        pinataFormData.append('pinataMetadata', JSON.stringify({ name: file.name }));

        const pinataResponse = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
          method: 'POST',
          headers: {
            'pinata_api_key': process.env.PINATA_API_KEY,
            'pinata_secret_api_key': process.env.PINATA_SECRET_KEY,
          },
          body: pinataFormData,
        });

        if (pinataResponse.ok) {
          const pinataData = await pinataResponse.json();
          const imageUrl = `https://ipfs.io/ipfs/${pinataData.IpfsHash}`;
          console.log('[upload-image] Uploaded to Pinata IPFS:', imageUrl);
          return NextResponse.json({ imageUrl });
        } else {
          const errorData = await pinataResponse.json();
          console.error('Pinata API key upload failed:', errorData);
        }
      } catch (pinataError) {
        console.error('Pinata API key upload error:', pinataError);
      }
    }

    // Option 3: Use NFT.Storage
    if (process.env.NFT_STORAGE_API_KEY) {
      try {
        const nftStorageFormData = new FormData();
        const blob = new Blob([buffer], { type: file.type });
        nftStorageFormData.append('file', blob, file.name);

        const nftStorageResponse = await fetch('https://api.nft.storage/upload', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.NFT_STORAGE_API_KEY}`,
          },
          body: nftStorageFormData,
        });

        if (nftStorageResponse.ok) {
          const nftStorageData = await nftStorageResponse.json();
          const cid = nftStorageData.value?.cid || nftStorageData.cid;
          if (cid) {
            const imageUrl = `https://ipfs.io/ipfs/${cid}`;
            console.log('[upload-image] Uploaded to NFT.Storage IPFS:', imageUrl);
            return NextResponse.json({ imageUrl });
          }
        }
      } catch (nftStorageError) {
        console.error('NFT.Storage upload error:', nftStorageError);
      }
    }

    // Fallback for development: Return data URL
    if (process.env.NODE_ENV === 'development') {
      console.log('[upload-image] Development mode: returning placeholder');
      
      // Create a placeholder image URL or data URL
      const base64 = buffer.toString('base64');
      const dataUrl = `data:${file.type};base64,${base64}`;
      
      // For development, you could also use a public placeholder service
      const placeholderUrl = 'https://placehold.co/400x400/orange/white?text=Token';
      
      return NextResponse.json({ 
        imageUrl: placeholderUrl,
        warning: 'Using placeholder - configure PINATA_JWT_KEY for real IPFS uploads'
      });
    }

    // No IPFS service configured
    return NextResponse.json(
      { 
        error: 'No IPFS service configured. Set PINATA_JWT_KEY, PINATA_API_KEY/PINATA_SECRET_KEY, or NFT_STORAGE_API_KEY in environment.' 
      },
      { status: 500 }
    );

  } catch (error) {
    console.error('Image upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    );
  }
}
