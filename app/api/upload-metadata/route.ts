import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

interface TokenMetadata {
  name: string;
  symbol: string;
  description?: string;
  image: string;
  showName?: boolean;
  createdOn?: string;
  twitter?: string;
  telegram?: string;
  website?: string;
}

/**
 * Upload token metadata to IPFS
 */
export async function POST(request: NextRequest) {
  try {
    const metadata: TokenMetadata = await request.json();

    if (!metadata.name || !metadata.symbol || !metadata.image) {
      return NextResponse.json(
        { error: 'Missing required fields: name, symbol, image' },
        { status: 400 }
      );
    }

    // Format metadata for Pump.fun
    const pumpMetadata = {
      name: metadata.name,
      symbol: metadata.symbol,
      description: metadata.description || '',
      image: metadata.image,
      showName: metadata.showName !== false,
      createdOn: metadata.createdOn || 'https://pump.fun',
      twitter: metadata.twitter || '',
      telegram: metadata.telegram || '',
      website: metadata.website || '',
    };

    const metadataJson = JSON.stringify(pumpMetadata);

    // Option 1: Use Pinata with JWT (preferred)
    if (process.env.PINATA_JWT_KEY) {
      try {
        const response = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.PINATA_JWT_KEY}`,
          },
          body: JSON.stringify({
            pinataContent: pumpMetadata,
            pinataOptions: { cidVersion: 1 },
            pinataMetadata: { name: `${metadata.symbol}_metadata` },
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const metadataUri = `https://ipfs.io/ipfs/${data.IpfsHash}`;
          console.log('[upload-metadata] Uploaded to Pinata IPFS:', metadataUri);
          return NextResponse.json({ metadataUri });
        }
      } catch (error) {
        console.error('Pinata metadata upload error:', error);
      }
    }

    // Option 2: Use Pinata with API Key + Secret
    if (process.env.PINATA_API_KEY && process.env.PINATA_SECRET_KEY) {
      try {
        const response = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'pinata_api_key': process.env.PINATA_API_KEY,
            'pinata_secret_api_key': process.env.PINATA_SECRET_KEY,
          },
          body: JSON.stringify({
            pinataContent: pumpMetadata,
            pinataOptions: { cidVersion: 1 },
            pinataMetadata: { name: `${metadata.symbol}_metadata` },
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const metadataUri = `https://ipfs.io/ipfs/${data.IpfsHash}`;
          console.log('[upload-metadata] Uploaded to Pinata IPFS:', metadataUri);
          return NextResponse.json({ metadataUri });
        }
      } catch (error) {
        console.error('Pinata metadata upload error:', error);
      }
    }

    // Option 3: Use NFT.Storage
    if (process.env.NFT_STORAGE_API_KEY) {
      try {
        const blob = new Blob([metadataJson], { type: 'application/json' });
        const formData = new FormData();
        formData.append('file', blob, 'metadata.json');

        const response = await fetch('https://api.nft.storage/upload', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.NFT_STORAGE_API_KEY}`,
          },
          body: formData,
        });

        if (response.ok) {
          const data = await response.json();
          const cid = data.value?.cid || data.cid;
          if (cid) {
            const metadataUri = `https://ipfs.io/ipfs/${cid}`;
            console.log('[upload-metadata] Uploaded to NFT.Storage IPFS:', metadataUri);
            return NextResponse.json({ metadataUri });
          }
        }
      } catch (error) {
        console.error('NFT.Storage metadata upload error:', error);
      }
    }

    // Fallback for development
    if (process.env.NODE_ENV === 'development') {
      console.log('[upload-metadata] Development mode: returning mock URI');
      
      // Create a mock metadata URI
      const mockUri = `https://example.com/metadata/${metadata.symbol.toLowerCase()}.json`;
      
      return NextResponse.json({ 
        metadataUri: mockUri,
        warning: 'Using mock URI - configure PINATA_JWT_KEY for real IPFS uploads'
      });
    }

    return NextResponse.json(
      { error: 'No IPFS service configured' },
      { status: 500 }
    );

  } catch (error) {
    console.error('Metadata upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload metadata' },
      { status: 500 }
    );
  }
}
