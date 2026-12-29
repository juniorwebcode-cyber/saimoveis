interface BrandMarkProps {
  compact?: boolean;
  inverted?: boolean;
}

export function BrandMark({ compact = false, inverted = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="8"
          fill={inverted ? 'rgba(255,255,255,0.12)' : '#0C1E3C'}
        />
        <path
          d="M10 25V14.5L18 9L26 14.5V25"
          stroke={inverted ? '#FFFFFF' : '#F8FAFC'}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 25V18.5H21.5V25"
          stroke={inverted ? '#93C5FD' : '#60A5FA'}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="8.5"
          y1="25.5"
          x2="27.5"
          y2="25.5"
          stroke={inverted ? '#FFFFFF' : '#F8FAFC'}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span
          className={`font-display text-[15px] font-bold tracking-[0.04em] whitespace-nowrap ${
            inverted ? 'text-white' : 'text-[#0C1E3C] dark:text-slate-100'
          }`}
        >
          SARMENTO IMÓVEIS
        </span>
      )}
    </div>
  );
}
