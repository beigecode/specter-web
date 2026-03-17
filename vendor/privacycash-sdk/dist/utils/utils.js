/**
 * Utility functions for ZK Cash
 *
 * Provides common utility functions for the ZK Cash system
 * Based on: https://github.com/tornadocash/tornado-nova
 */
import BN from 'bn.js';
import { sha256 } from '@ethersproject/sha2';
import { PublicKey } from '@solana/web3.js';
import { RELAYER_API_URL, PROGRAM_ID } from './constants.js';
import { logger } from './logger.js';
import { getConfig } from '../config.js';
const I64_MIN = -(1n << 63n);
const I64_MAX = (1n << 63n) - 1n;
const U64_MAX = (1n << 64n) - 1n;
function encodeU32LE(value) {
    const encoded = Buffer.alloc(4);
    encoded.writeUInt32LE(value, 0);
    return encoded;
}
function encodeU64LE(value, fieldName) {
    const bigintValue = BigInt(value.toString());
    if (bigintValue < 0n || bigintValue > U64_MAX) {
        throw new Error(`${fieldName} does not fit in u64`);
    }
    const encoded = Buffer.alloc(8);
    let remaining = bigintValue;
    for (let i = 0; i < 8; i++) {
        encoded[i] = Number(remaining & 0xffn);
        remaining >>= 8n;
    }
    return encoded;
}
function encodeI64LE(value, fieldName) {
    const bigintValue = BigInt(value.toString());
    if (bigintValue < I64_MIN || bigintValue > I64_MAX) {
        throw new Error(`${fieldName} does not fit in i64`);
    }
    const normalized = bigintValue < 0n ? (1n << 64n) + bigintValue : bigintValue;
    return encodeU64LE(normalized, fieldName);
}
function encodeVecU8(value) {
    const encoded = Buffer.from(value);
    return Buffer.concat([encodeU32LE(encoded.length), encoded]);
}
function encodeFixedU8Array(value, length, fieldName) {
    const encoded = Buffer.from(value);
    if (encoded.length !== length) {
        throw new Error(`${fieldName} must be exactly ${length} bytes`);
    }
    return encoded;
}
/**
 * Calculate deposit fee based on deposit amount and fee rate
 * @param depositAmount Amount being deposited in lamports
 * @returns Fee amount in lamports
 */
export async function calculateDepositFee(depositAmount) {
    return Math.floor(depositAmount * (await getConfig('deposit_fee_rate')) / 10000);
}
/**
 * Calculate withdrawal fee based on withdrawal amount and fee rate
 * @param withdrawalAmount Amount being withdrawn in lamports
 * @returns Fee amount in lamports
 */
export async function calculateWithdrawalFee(withdrawalAmount) {
    return Math.floor(withdrawalAmount * (await getConfig('withdraw_fee_rate')) / 10000);
}
/**
 * Mock encryption function - in real implementation this would be proper encryption
 * For testing, we just return a fixed prefix to ensure consistent extDataHash
 * @param value Value to encrypt
 * @returns Encrypted string representation
 */
export function mockEncrypt(value) {
    return JSON.stringify(value);
}
/**
 * Calculates the hash of ext data using the exact Borsh byte layout expected by
 * the Privacy Cash program. This avoids runtime differences between borsh 0.7
 * and 2.x in serverless bundles.
 * @param extData External data object containing recipient, amount, encrypted outputs, fee, fee recipient, and mint address
 * @returns The hash as a Uint8Array (32 bytes)
 */
export function getExtDataHash(extData) {
    // Convert all inputs to their appropriate types
    const recipient = extData.recipient instanceof PublicKey
        ? extData.recipient
        : new PublicKey(extData.recipient);
    const feeRecipient = extData.feeRecipient instanceof PublicKey
        ? extData.feeRecipient
        : new PublicKey(extData.feeRecipient);
    const mintAddress = extData.mintAddress instanceof PublicKey
        ? extData.mintAddress
        : new PublicKey(extData.mintAddress);
    // Convert to BN for proper i64/u64 handling
    const extAmount = new BN(extData.extAmount.toString());
    const fee = new BN(extData.fee.toString());
    // Handle encrypted outputs - they might not be present in Account Data Separation approach
    const encryptedOutput1 = extData.encryptedOutput1
        ? Buffer.from(extData.encryptedOutput1)
        : Buffer.alloc(0); // Empty buffer if not provided
    const encryptedOutput2 = extData.encryptedOutput2
        ? Buffer.from(extData.encryptedOutput2)
        : Buffer.alloc(0); // Empty buffer if not provided
    // Borsh layout:
    // recipient: [u8; 32]
    // extAmount: i64
    // encryptedOutput1: Vec<u8>
    // encryptedOutput2: Vec<u8>
    // fee: u64
    // feeRecipient: [u8; 32]
    // mintAddress: [u8; 32]
    const serializedData = Buffer.concat([
        encodeFixedU8Array(recipient.toBytes(), 32, 'recipient'),
        encodeI64LE(extAmount, 'extAmount'),
        encodeVecU8(encryptedOutput1),
        encodeVecU8(encryptedOutput2),
        encodeU64LE(fee, 'fee'),
        encodeFixedU8Array(feeRecipient.toBytes(), 32, 'feeRecipient'),
        encodeFixedU8Array(mintAddress.toBytes(), 32, 'mintAddress'),
    ]);
    // Calculate the SHA-256 hash
    const hashHex = sha256(serializedData);
    // Convert from hex string to Uint8Array
    return Buffer.from(hashHex.slice(2), 'hex');
}
// Function to fetch Merkle proof from API for a given commitment
export async function fetchMerkleProof(commitment, tokenName) {
    try {
        logger.debug(`Fetching Merkle proof for commitment: ${commitment}`);
        let url = `${RELAYER_API_URL}/merkle/proof/${commitment}`;
        if (tokenName) {
            url += '?token=' + tokenName;
        }
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to fetch Merkle proof: ${url}`);
        }
        const data = await response.json();
        logger.debug(`✓ Fetched Merkle proof with ${data.pathElements.length} elements`);
        return data;
    }
    catch (error) {
        console.error(`Failed to fetch Merkle proof for commitment ${commitment}:`, error);
        throw error;
    }
}
// Find nullifier PDAs for the given proof
export function findNullifierPDAs(proof) {
    const [nullifier0PDA] = PublicKey.findProgramAddressSync([Buffer.from("nullifier0"), Buffer.from(proof.inputNullifiers[0])], PROGRAM_ID);
    const [nullifier1PDA] = PublicKey.findProgramAddressSync([Buffer.from("nullifier1"), Buffer.from(proof.inputNullifiers[1])], PROGRAM_ID);
    return { nullifier0PDA, nullifier1PDA };
}
// Function to query remote tree state from indexer API
export async function queryRemoteTreeState(tokenName) {
    try {
        logger.debug('Fetching Merkle root and nextIndex from API...');
        let url = `${RELAYER_API_URL}/merkle/root`;
        if (tokenName) {
            url += '?token=' + tokenName;
        }
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to fetch Merkle root and nextIndex: ${response.status} ${response.statusText}`);
        }
        const data = await response.json();
        logger.debug(`Fetched root from API: ${data.root}`);
        logger.debug(`Fetched nextIndex from API: ${data.nextIndex}`);
        return data;
    }
    catch (error) {
        console.error('Failed to fetch root and nextIndex from API:', error);
        throw error;
    }
}
export function getProgramAccounts() {
    // Derive PDA (Program Derived Addresses) for the tree account and other required accounts
    const [treeAccount] = PublicKey.findProgramAddressSync([Buffer.from('merkle_tree')], PROGRAM_ID);
    const [treeTokenAccount] = PublicKey.findProgramAddressSync([Buffer.from('tree_token')], PROGRAM_ID);
    const [globalConfigAccount] = PublicKey.findProgramAddressSync([Buffer.from('global_config')], PROGRAM_ID);
    return { treeAccount, treeTokenAccount, globalConfigAccount };
}
export function findCrossCheckNullifierPDAs(proof) {
    const [nullifier2PDA] = PublicKey.findProgramAddressSync([Buffer.from("nullifier0"), Buffer.from(proof.inputNullifiers[1])], PROGRAM_ID);
    const [nullifier3PDA] = PublicKey.findProgramAddressSync([Buffer.from("nullifier1"), Buffer.from(proof.inputNullifiers[0])], PROGRAM_ID);
    return { nullifier2PDA, nullifier3PDA };
}
export function getMintAddressField(mint) {
    const mintStr = mint.toString();
    // Special case for SOL (system program)
    if (mintStr === '11111111111111111111111111111112') {
        return mintStr;
    }
    // For SPL tokens (USDC, USDT, etc): use first 31 bytes (248 bits)
    // This provides better collision resistance than 8 bytes while still fitting in the field
    // We will only suppport private SOL, USDC and USDT send, so there won't be any collision.
    const mintBytes = mint.toBytes();
    return new BN(mintBytes.slice(0, 31), 'be').toString();
}
