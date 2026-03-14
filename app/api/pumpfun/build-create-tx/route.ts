import { NextRequest, NextResponse } from 'next/server';
import { Connection, Keypair, Transaction, PublicKey, SystemProgram, TransactionInstruction } from '@solana/web3.js';
import { getServerSolanaRpcUrl } from '@/src/lib/solana-rpc';

export const runtime = 'nodejs';

// Pump.fun program IDs (mainnet)
const PUMP_PROGRAM_ID = new PublicKey('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P');
const PUMP_GLOBAL_STATE = new PublicKey('4wTV1YmiEkRvAtNtsSGPtUrqRYQMe5SKy2uB4Jjaxnjf');
const PUMP_FEE_RECIPIENT = new PublicKey('CebN5WGQ4jvEPvsVU4EoHEpgzq1VV7AbicfhtW4xC9iM');
const PUMP_EVENT_AUTHORITY = new PublicKey('Ce6TQqeHC9p8KetsN6JsjHK7UTZk7nasjjnr7XxXp9F1');

// Token Metadata Program
const TOKEN_METADATA_PROGRAM_ID = new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s');

// SPL Token Program
const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');

// Associated Token Program
const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');

// System and Rent programs
const SYSTEM_PROGRAM_ID = SystemProgram.programId;
const RENT_SYSVAR = new PublicKey('SysvarRent111111111111111111111111111111111');

interface BuildCreateTxRequest {
  deployerSecretKey: number[];
  mintSecretKey: number[];
  name: string;
  symbol: string;
  uri: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: BuildCreateTxRequest = await request.json();
    const { deployerSecretKey, mintSecretKey, name, symbol, uri } = body;

    // Validate inputs
    if (!deployerSecretKey || !Array.isArray(deployerSecretKey) || deployerSecretKey.length !== 64) {
      return NextResponse.json(
        { error: 'Invalid deployer secret key' },
        { status: 400 }
      );
    }

    if (!mintSecretKey || !Array.isArray(mintSecretKey) || mintSecretKey.length !== 64) {
      return NextResponse.json(
        { error: 'Invalid mint secret key' },
        { status: 400 }
      );
    }

    if (!name || !symbol || !uri) {
      return NextResponse.json(
        { error: 'Missing required fields: name, symbol, uri' },
        { status: 400 }
      );
    }

    // Create keypairs from secret keys
    const deployerKeypair = Keypair.fromSecretKey(Uint8Array.from(deployerSecretKey));
    const mintKeypair = Keypair.fromSecretKey(Uint8Array.from(mintSecretKey));

    // Create connection
    const connection = new Connection(
      getServerSolanaRpcUrl(),
      { commitment: 'finalized' }
    );

    // Derive PDAs
    // Mint Authority PDA - this is the program's authority over the mint
    const [mintAuthority] = PublicKey.findProgramAddressSync(
      [Buffer.from('mint-authority')],
      PUMP_PROGRAM_ID
    );

    const [bondingCurve] = PublicKey.findProgramAddressSync(
      [Buffer.from('bonding-curve'), mintKeypair.publicKey.toBuffer()],
      PUMP_PROGRAM_ID
    );

    const [associatedBondingCurve] = PublicKey.findProgramAddressSync(
      [
        bondingCurve.toBuffer(),
        TOKEN_PROGRAM_ID.toBuffer(),
        mintKeypair.publicKey.toBuffer(),
      ],
      ASSOCIATED_TOKEN_PROGRAM_ID
    );

    const [metadata] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('metadata'),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        mintKeypair.publicKey.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );

    // Build the create instruction data
    // Discriminator for 'create' instruction (first 8 bytes of sha256("global:create"))
    const discriminator = Buffer.from([24, 30, 200, 40, 5, 28, 7, 119]); // 0x181ec828051c0777

    // Encode name (4-byte length + UTF8 bytes)
    const nameBytes = Buffer.from(name, 'utf8');
    const nameBuffer = Buffer.alloc(4 + nameBytes.length);
    nameBuffer.writeUInt32LE(nameBytes.length, 0);
    nameBytes.copy(nameBuffer, 4);

    // Encode symbol (4-byte length + UTF8 bytes)
    const symbolBytes = Buffer.from(symbol, 'utf8');
    const symbolBuffer = Buffer.alloc(4 + symbolBytes.length);
    symbolBuffer.writeUInt32LE(symbolBytes.length, 0);
    symbolBytes.copy(symbolBuffer, 4);

    // Encode URI (4-byte length + UTF8 bytes)
    const uriBytes = Buffer.from(uri, 'utf8');
    const uriBuffer = Buffer.alloc(4 + uriBytes.length);
    uriBuffer.writeUInt32LE(uriBytes.length, 0);
    uriBytes.copy(uriBuffer, 4);

    // Creator public key (32 bytes) - the deployer is the creator
    const creatorBuffer = deployerKeypair.publicKey.toBuffer();

    // Combine instruction data: discriminator + name + symbol + uri + creator
    const instructionData = Buffer.concat([
      discriminator,
      nameBuffer,
      symbolBuffer,
      uriBuffer,
      creatorBuffer,
    ]);

    // Build instruction with all required accounts in correct order:
    // See: https://docs.rs/pumpfun/latest/pumpfun/instructions/fn.create.html
    const createInstruction = new TransactionInstruction({
      programId: PUMP_PROGRAM_ID,
      keys: [
        { pubkey: mintKeypair.publicKey, isSigner: true, isWritable: true },      // 0: mint
        { pubkey: mintAuthority, isSigner: false, isWritable: false },            // 1: mintAuthority (PDA)
        { pubkey: bondingCurve, isSigner: false, isWritable: true },              // 2: bondingCurve
        { pubkey: associatedBondingCurve, isSigner: false, isWritable: true },    // 3: bondingCurveTokenAccount
        { pubkey: PUMP_GLOBAL_STATE, isSigner: false, isWritable: false },        // 4: global
        { pubkey: TOKEN_METADATA_PROGRAM_ID, isSigner: false, isWritable: false },// 5: mplTokenMetadata
        { pubkey: metadata, isSigner: false, isWritable: true },                  // 6: metadata
        { pubkey: deployerKeypair.publicKey, isSigner: true, isWritable: true },  // 7: user/payer
        { pubkey: SYSTEM_PROGRAM_ID, isSigner: false, isWritable: false },        // 8: systemProgram
        { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },         // 9: tokenProgram
        { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false }, // 10: associatedTokenProgram
        { pubkey: RENT_SYSVAR, isSigner: false, isWritable: false },              // 11: rent
        { pubkey: PUMP_EVENT_AUTHORITY, isSigner: false, isWritable: false },     // 12: eventAuthority
        { pubkey: PUMP_PROGRAM_ID, isSigner: false, isWritable: false },          // 13: program
      ],
      data: instructionData,
    });

    // Build transaction
    const transaction = new Transaction();
    transaction.add(createInstruction);

    // Get recent blockhash
    const { blockhash } = await connection.getLatestBlockhash('finalized');
    transaction.feePayer = deployerKeypair.publicKey;
    transaction.recentBlockhash = blockhash;

    // Serialize transaction (unsigned - client will sign with deployer and mint)
    const serialized = transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    });

    // Return base64-encoded transaction
    return NextResponse.json({
      transaction: Buffer.from(serialized).toString('base64'),
      mint: mintKeypair.publicKey.toBase58(),
    });

  } catch (error) {
    console.error('Build create transaction error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to build create transaction', 
        message: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
