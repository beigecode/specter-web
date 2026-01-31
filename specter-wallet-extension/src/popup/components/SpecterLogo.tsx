interface Props {
  className?: string;
  showText?: boolean;
}

export function SpecterLogo({ className = 'w-6 h-6', showText = false }: Props) {
  return (
    <div className="flex items-center gap-2">
      {/* Ghost SVG - matches the Specter brand */}
      <svg 
        viewBox="0 0 24 24" 
        fill="currentColor" 
        className={className}
      >
        <path d="M12 2C6.48 2 2 6.48 2 12v8c0 1.1.9 2 2 2h1c1.1 0 2-.9 2-2v-1c0-.55.45-1 1-1s1 .45 1 1v1c0 1.1.9 2 2 2h2c1.1 0 2-.9 2-2v-1c0-.55.45-1 1-1s1 .45 1 1v1c0 1.1.9 2 2 2h1c1.1 0 2-.9 2-2v-8c0-5.52-4.48-10-10-10zm-2.5 11c-.83 0-1.5-.67-1.5-1.5S8.67 10 9.5 10s1.5.67 1.5 1.5S10.33 13 9.5 13zm5 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
      </svg>
      {showText && (
        <span className="text-sm font-medium tracking-wide uppercase">
          Specter
        </span>
      )}
    </div>
  );
}
