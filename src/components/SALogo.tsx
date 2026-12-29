export function SALogo({
  variant = 'horizontal',
  size = 'md',
  tone = 'blue',
  className = '',
  name = 'SA Imóveis',
}: {
  variant?: 'mark' | 'horizontal' | 'stacked';
  size?: 'sm' | 'md' | 'lg';
  tone?: 'blue' | 'white';
  className?: string;
  name?: string;
}) {
  const primary = tone === 'white' ? '#FFFFFF' : '#0B3A6E';
  const accent = tone === 'white' ? '#BFDBFE' : '#1E6BB8';
  const muted = tone === 'white' ? 'rgba(255,255,255,0.78)' : '#64748B';

  const markSize = size === 'sm' ? 30 : size === 'lg' ? 52 : 38;

  const mark = (
    <svg
      width={markSize}
      height={markSize}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M18 96V34L60 14L102 34V96"
        stroke={primary}
        strokeWidth="5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path d="M10 96H110" stroke={accent} strokeWidth="4" strokeLinecap="square" />
      <path d="M60 32L82 88" stroke={primary} strokeWidth="6" strokeLinecap="square" />
      <path d="M60 32L38 88" stroke={primary} strokeWidth="6" strokeLinecap="square" />
      <path
        d="M74 52C74 44.5 67 41 58.5 41C49 41 43 46 43 53C43 60.5 50 63.5 59.5 66C69.5 68.5 76 72 76 79.5C76 87 69 91 58.5 91C48.5 91 42 87 40 81"
        stroke={accent}
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <rect x="56.5" y="18" width="7" height="7" transform="rotate(45 60 21.5)" fill={accent} />
    </svg>
  );

  if (variant === 'mark') {
    return <span className={`inline-flex items-center justify-center ${className}`}>{mark}</span>;
  }

  if (variant === 'stacked') {
    return (
      <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
        {mark}
        <span
          className="font-display text-3xl font-semibold tracking-tight leading-none whitespace-nowrap"
          style={{ color: primary }}
        >
          {name}
        </span>
        <span
          className="text-[9px] font-semibold tracking-[0.28em] uppercase whitespace-nowrap"
          style={{ color: muted }}
        >
          Plataforma Imobiliária
        </span>
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {mark}
      <span className="inline-flex flex-col leading-none">
        <span
          className={`font-display font-semibold tracking-tight whitespace-nowrap ${
            size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-2xl'
          }`}
          style={{ color: primary }}
        >
          {name}
        </span>
      </span>
    </span>
  );
}

export function downloadLogoAsset(kind: 'svg' | 'png' | 'mark-png') {
  if (kind === 'svg') {
    const a = document.createElement('a');
    a.href = '/sa-imoveis-logo.svg';
    a.download = 'sa-imoveis-logo-transparente.svg';
    a.click();
    return;
  }

  const src = kind === 'mark-png' ? '/sa-imoveis-mark.svg' : '/sa-imoveis-logo.svg';
  const width = kind === 'mark-png' ? 800 : 1680;
  const height = kind === 'mark-png' ? 800 : 440;

  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = kind === 'mark-png' ? 'sa-imoveis-monograma-transparente.png' : 'sa-imoveis-logo-transparente.png';
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };
  img.src = src;
}
