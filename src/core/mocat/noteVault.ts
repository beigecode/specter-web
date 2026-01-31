/**
 * Note Vault - Client-side persistence for Privacy Cash notes
 * 
 * This module manages localStorage storage of Privacy Cash notes (UTXOs).
 * All secrets remain client-side and are NEVER sent to server.
 * 
 * Storage format:
 * - Key: `mocat_notes_${walletPubkey}_${network}`
 * - Value: JSON array of NoteRecord
 */

'use client';

import { PublicKey } from '@solana/web3.js';
import type { NoteRecord, NoteVaultSummary } from './types';

// Storage key prefix
const VAULT_PREFIX = 'mocat_notes_';

// ============================================================================
// Storage Helpers
// ============================================================================

function getStorageKey(walletPubkey: PublicKey | string, network: string): string {
  const pubkeyStr = typeof walletPubkey === 'string' ? walletPubkey : walletPubkey.toBase58();
  return `${VAULT_PREFIX}${pubkeyStr}_${network}`;
}

function isClient(): boolean {
  return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
}

// ============================================================================
// Note CRUD Operations
// ============================================================================

/**
 * Get all notes for a wallet and network
 */
export function getNotes(
  walletPubkey: PublicKey | string,
  network: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta'
): NoteRecord[] {
  if (!isClient()) return [];
  
  try {
    const key = getStorageKey(walletPubkey, network);
    const data = localStorage.getItem(key);
    if (!data) return [];
    return JSON.parse(data) as NoteRecord[];
  } catch (error) {
    console.error('[noteVault] Failed to get notes:', error);
    return [];
  }
}

/**
 * Get unspent notes only
 */
export function getUnspentNotes(
  walletPubkey: PublicKey | string,
  network: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta'
): NoteRecord[] {
  return getNotes(walletPubkey, network).filter(
    note => note.status === 'confirmed' || note.status === 'pending'
  );
}

/**
 * Get a specific note by commitment
 */
export function getNoteByCommitment(
  walletPubkey: PublicKey | string,
  commitment: string,
  network: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta'
): NoteRecord | undefined {
  return getNotes(walletPubkey, network).find(note => note.commitment === commitment);
}

/**
 * Add a new note to the vault
 */
export function addNote(
  walletPubkey: PublicKey | string,
  note: NoteRecord
): void {
  if (!isClient()) return;
  
  try {
    const notes = getNotes(walletPubkey, note.network);
    
    // Check for duplicates by commitment
    const existingIndex = notes.findIndex(n => n.commitment === note.commitment);
    if (existingIndex >= 0) {
      // Update existing note
      notes[existingIndex] = { ...notes[existingIndex], ...note, updatedAt: Date.now() };
    } else {
      // Add new note
      notes.push(note);
    }
    
    const key = getStorageKey(walletPubkey, note.network);
    localStorage.setItem(key, JSON.stringify(notes));
    
    console.log(`[noteVault] Added/updated note: ${note.commitment.slice(0, 16)}...`);
  } catch (error) {
    console.error('[noteVault] Failed to add note:', error);
  }
}

/**
 * Update a note's status
 */
export function updateNoteStatus(
  walletPubkey: PublicKey | string,
  commitment: string,
  status: NoteRecord['status'],
  network: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta',
  errorMessage?: string
): void {
  if (!isClient()) return;
  
  try {
    const notes = getNotes(walletPubkey, network);
    const index = notes.findIndex(n => n.commitment === commitment);
    
    if (index >= 0) {
      notes[index] = {
        ...notes[index],
        status,
        errorMessage,
        updatedAt: Date.now(),
      };
      
      const key = getStorageKey(walletPubkey, network);
      localStorage.setItem(key, JSON.stringify(notes));
      
      console.log(`[noteVault] Updated note status: ${commitment.slice(0, 16)}... -> ${status}`);
    }
  } catch (error) {
    console.error('[noteVault] Failed to update note status:', error);
  }
}

/**
 * Mark a note as spent
 */
export function markNoteSpent(
  walletPubkey: PublicKey | string,
  commitment: string,
  withdrawSig: string,
  network: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta'
): void {
  if (!isClient()) return;
  
  try {
    const notes = getNotes(walletPubkey, network);
    const index = notes.findIndex(n => n.commitment === commitment);
    
    if (index >= 0) {
      notes[index] = {
        ...notes[index],
        status: 'spent',
        withdrawSig,
        updatedAt: Date.now(),
      };
      
      const key = getStorageKey(walletPubkey, network);
      localStorage.setItem(key, JSON.stringify(notes));
      
      console.log(`[noteVault] Marked note as spent: ${commitment.slice(0, 16)}...`);
    }
  } catch (error) {
    console.error('[noteVault] Failed to mark note spent:', error);
  }
}

/**
 * Delete a note from the vault
 */
export function deleteNote(
  walletPubkey: PublicKey | string,
  commitment: string,
  network: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta'
): void {
  if (!isClient()) return;
  
  try {
    const notes = getNotes(walletPubkey, network);
    const filtered = notes.filter(n => n.commitment !== commitment);
    
    const key = getStorageKey(walletPubkey, network);
    localStorage.setItem(key, JSON.stringify(filtered));
    
    console.log(`[noteVault] Deleted note: ${commitment.slice(0, 16)}...`);
  } catch (error) {
    console.error('[noteVault] Failed to delete note:', error);
  }
}

/**
 * Clear all notes for a wallet and network
 */
export function clearNotes(
  walletPubkey: PublicKey | string,
  network: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta'
): void {
  if (!isClient()) return;
  
  try {
    const key = getStorageKey(walletPubkey, network);
    localStorage.removeItem(key);
    console.log(`[noteVault] Cleared all notes for ${typeof walletPubkey === 'string' ? walletPubkey : walletPubkey.toBase58()}`);
  } catch (error) {
    console.error('[noteVault] Failed to clear notes:', error);
  }
}

// ============================================================================
// Balance Summary
// ============================================================================

/**
 * Get vault balance summary
 */
export function getVaultBalance(
  walletPubkey: PublicKey | string,
  network: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta'
): NoteVaultSummary {
  const notes = getNotes(walletPubkey, network);
  
  let total = 0;
  let available = 0;
  let pending = 0;
  let spent = 0;
  
  for (const note of notes) {
    total += note.amount;
    
    if (note.status === 'confirmed') {
      available += note.amount;
    } else if (note.status === 'pending') {
      pending += note.amount;
    } else if (note.status === 'spent') {
      spent += note.amount;
    }
  }
  
  return {
    total,
    available,
    pending,
    spent,
    noteCount: notes.length,
  };
}

// ============================================================================
// Export / Import
// ============================================================================

/**
 * Export all notes as JSON (for backup/certificate)
 */
export function exportNotes(
  walletPubkey: PublicKey | string,
  network: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta'
): string {
  const notes = getNotes(walletPubkey, network);
  const exportData = {
    version: 1,
    exportedAt: Date.now(),
    wallet: typeof walletPubkey === 'string' ? walletPubkey : walletPubkey.toBase58(),
    network,
    notes,
  };
  return JSON.stringify(exportData, null, 2);
}

/**
 * Import notes from JSON backup
 */
export function importNotes(
  walletPubkey: PublicKey | string,
  jsonData: string,
  merge: boolean = true
): { imported: number; skipped: number } {
  if (!isClient()) return { imported: 0, skipped: 0 };
  
  try {
    const data = JSON.parse(jsonData);
    
    if (!data.notes || !Array.isArray(data.notes)) {
      throw new Error('Invalid note data format');
    }
    
    const network = data.network || 'mainnet-beta';
    let imported = 0;
    let skipped = 0;
    
    if (merge) {
      // Merge with existing notes
      const existingNotes = getNotes(walletPubkey, network);
      const existingCommitments = new Set(existingNotes.map(n => n.commitment));
      
      for (const note of data.notes as NoteRecord[]) {
        if (existingCommitments.has(note.commitment)) {
          skipped++;
        } else {
          addNote(walletPubkey, note);
          imported++;
        }
      }
    } else {
      // Replace all notes
      const key = getStorageKey(walletPubkey, network);
      localStorage.setItem(key, JSON.stringify(data.notes));
      imported = data.notes.length;
    }
    
    return { imported, skipped };
  } catch (error) {
    console.error('[noteVault] Failed to import notes:', error);
    throw error;
  }
}

// ============================================================================
// Cleanup Utilities
// ============================================================================

/**
 * Clear old pending notes (older than specified age)
 */
export function clearOldPendingNotes(
  walletPubkey: PublicKey | string,
  network: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta',
  maxAgeMs: number = 60 * 60 * 1000 // 1 hour default
): number {
  if (!isClient()) return 0;
  
  try {
    const notes = getNotes(walletPubkey, network);
    const now = Date.now();
    let cleared = 0;
    
    const filtered = notes.filter(note => {
      if (note.status === 'pending' && (now - note.createdAt) > maxAgeMs) {
        cleared++;
        return false;
      }
      return true;
    });
    
    if (cleared > 0) {
      const key = getStorageKey(walletPubkey, network);
      localStorage.setItem(key, JSON.stringify(filtered));
      console.log(`[noteVault] Cleared ${cleared} old pending notes`);
    }
    
    return cleared;
  } catch (error) {
    console.error('[noteVault] Failed to clear old pending notes:', error);
    return 0;
  }
}

/**
 * Get all wallet/network combinations with stored notes
 */
export function getAllVaultKeys(): string[] {
  if (!isClient()) return [];
  
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(VAULT_PREFIX)) {
      keys.push(key);
    }
  }
  return keys;
}
