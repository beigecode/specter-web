'use client';

import Image from 'next/image';

interface SpecterLogoProps {
  size?: number;
  className?: string;
  withText?: boolean;
}

export function SpecterLogo({ size = 24, className = '', withText = false }: SpecterLogoProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Image
        src="/specter-white.png"
        alt="Specter"
        width={size}
        height={size}
        className="object-contain"
        priority
      />
      {withText && (
        <span className="font-display text-lg tracking-wide">Specter</span>
      )}
    </div>
  );
}

export default SpecterLogo;
