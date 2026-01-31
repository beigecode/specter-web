'use client';

import { useState, useRef } from 'react';
import { Rocket, Loader2, Check, Upload, Image as ImageIcon } from 'lucide-react';
import type { WizardMachine, WizardState, TokenMetadata } from '@/src/core/mocat';

interface StepPumpfunProps {
  machine: WizardMachine;
  state: WizardState;
  onComplete: () => void;
}

export function StepPumpfun({ machine, state, onComplete }: StepPumpfunProps) {
  const [loading, setLoading] = useState(false);
  const [metadata, setMetadata] = useState<TokenMetadata>({
    name: '',
    symbol: '',
    description: '',
    twitter: '',
    telegram: '',
    website: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const pumpfunReceipt = state.receipts.pumpfun;
  const stepState = state.steps.pumpfun;

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBuildTx = async () => {
    if (!metadata.name || !metadata.symbol) {
      alert('Please enter token name and symbol');
      return;
    }

    setLoading(true);
    try {
      machine.setTokenMetadata(metadata, imageFile || undefined);
      await machine.handlePumpfunBuild();
      onComplete();
    } catch (error) {
      console.error('Pumpfun build error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    // Skip token creation - go to receipt
    machine.navigateToStep('receipt');
  };

  return (
    <div className="space-y-6">
      {/* Token Form */}
      <div className="bg-hairline/30 border border-hairline rounded-xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-ink/20 flex items-center justify-center">
            <Rocket className="w-6 h-6 text-ink" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-ink">Token Details</h3>
            <p className="text-sm text-muted">Configure your Pump.fun token</p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-ink mb-2">
              Token Image
            </label>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-hairline rounded-lg p-6 text-center cursor-pointer hover:border-ink/50 transition-colors"
            >
              {imagePreview ? (
                <div className="flex flex-col items-center">
                  <img 
                    src={imagePreview} 
                    alt="Token preview" 
                    className="w-24 h-24 rounded-lg object-cover mb-2"
                  />
                  <p className="text-sm text-muted">Click to change</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <ImageIcon className="w-12 h-12 text-muted mb-2" />
                  <p className="text-sm text-muted">Click to upload image</p>
                  <p className="text-xs text-muted mt-1">PNG, JPG up to 10MB</p>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
          </div>

          {/* Name & Symbol */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                Token Name *
              </label>
              <input
                type="text"
                value={metadata.name}
                onChange={(e) => setMetadata({ ...metadata, name: e.target.value })}
                placeholder="My Token"
                className="w-full bg-paper border border-hairline rounded-lg px-4 py-3 text-ink focus:outline-none focus:ring-2 focus:ring-ink/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                Symbol *
              </label>
              <input
                type="text"
                value={metadata.symbol}
                onChange={(e) => setMetadata({ ...metadata, symbol: e.target.value.toUpperCase() })}
                placeholder="TKN"
                maxLength={10}
                className="w-full bg-paper border border-hairline rounded-lg px-4 py-3 text-ink focus:outline-none focus:ring-2 focus:ring-ink/50"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-ink mb-2">
              Description
            </label>
            <textarea
              value={metadata.description}
              onChange={(e) => setMetadata({ ...metadata, description: e.target.value })}
              placeholder="Describe your token..."
              rows={3}
              className="w-full bg-paper border border-hairline rounded-lg px-4 py-3 text-ink focus:outline-none focus:ring-2 focus:ring-ink/50 resize-none"
            />
          </div>

          {/* Social Links */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                Twitter
              </label>
              <input
                type="text"
                value={metadata.twitter}
                onChange={(e) => setMetadata({ ...metadata, twitter: e.target.value })}
                placeholder="@handle"
                className="w-full bg-paper border border-hairline rounded-lg px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                Telegram
              </label>
              <input
                type="text"
                value={metadata.telegram}
                onChange={(e) => setMetadata({ ...metadata, telegram: e.target.value })}
                placeholder="t.me/..."
                className="w-full bg-paper border border-hairline rounded-lg px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                Website
              </label>
              <input
                type="text"
                value={metadata.website}
                onChange={(e) => setMetadata({ ...metadata, website: e.target.value })}
                placeholder="https://..."
                className="w-full bg-paper border border-hairline rounded-lg px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink/50"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Success */}
      {pumpfunReceipt && (
        <div className="bg-ink/10 border border-ink/20 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Check className="w-5 h-5 text-ink" />
            <h4 className="font-medium text-ink">Transaction Built</h4>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Mint Address</span>
              <span className="text-ink font-mono">
                {pumpfunReceipt.mintAddress 
                  ? `${pumpfunReceipt.mintAddress.slice(0, 8)}...${pumpfunReceipt.mintAddress.slice(-6)}`
                  : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-4">
        <button
          onClick={handleSkip}
          className="flex-1 py-3 px-4 bg-paper border border-hairline rounded-lg hover:bg-hairline transition-colors text-muted"
        >
          Skip Token Creation
        </button>
        <button
          onClick={handleBuildTx}
          disabled={loading || !metadata.name || !metadata.symbol}
          className="flex-1 py-3 px-4 bg-ink text-paper font-medium rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Building...
            </>
          ) : (
            <>
              <Rocket className="w-4 h-4" />
              Build Transaction
            </>
          )}
        </button>
      </div>

      {/* Info */}
      <div className="text-center text-sm text-muted">
        <p>
          Token will be created on Pump.fun with your deployer wallet as the creator
        </p>
      </div>
    </div>
  );
}
