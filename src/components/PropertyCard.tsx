import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Play } from 'lucide-react';
import type { PropertyRecord } from '../types/domain';
import { formatArea, formatBRL } from '../lib/utils';

export function PropertyCard({
  property,
  showBroker = true,
}: {
  property: PropertyRecord;
  showBroker?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [hoveringVideo, setHoveringVideo] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleEnter = () => {
    if (!property.videoUrl) return;
    setHoveringVideo(true);
    videoRef.current?.play().catch(() => {});
  };

  const handleLeave = () => {
    if (!property.videoUrl) return;
    setHoveringVideo(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  const specs = [
    property.areaPrivate ? formatArea(property.areaPrivate) : property.areaTotal ? formatArea(property.areaTotal) : '',
    property.bedrooms > 0 ? `${property.bedrooms} dorm.` : '',
    property.suites > 0 ? `${property.suites} suítes` : '',
    property.parkingSpots > 0 ? `${property.parkingSpots} vagas` : '',
  ].filter(Boolean);

  return (
    <article
      className="sa-card-lift group flex flex-col bg-white border border-[#E2E8F0] hover:border-[#0B3A6E]/40"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      <Link to={`/imovel/${property.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-[#F0F4F8]">
        {property.coverUrl && !imgFailed ? (
          <img
            src={property.coverUrl}
            alt={property.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#F0F4F8] via-[#E8F1FA] to-[#D6E6F5] flex flex-col items-center justify-center p-6 text-center">
            <span className="font-display text-3xl text-[#0B3A6E]/70 mb-1">SA</span>
            <span className="text-xs text-[#64748B] max-w-[200px] truncate">{property.title}</span>
          </div>
        )}

        {property.videoUrl && (
          <>
            <video
              ref={videoRef}
              src={property.videoUrl}
              muted
              loop
              playsInline
              preload="none"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 pointer-events-none ${
                hoveringVideo ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-white/95 text-[#0B3A6E] px-2.5 py-1 text-[11px] font-medium">
              <Play className="w-3 h-3 fill-[#0B3A6E]" />
              {property.videoDuration || 'Vídeo'}
            </span>
          </>
        )}
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-3 text-[11px] tracking-[0.14em] uppercase text-[#64748B] mb-2.5">
          <span>
            {property.purpose === 'venda' ? 'Venda' : 'Aluguel'} · {property.type}
          </span>
          <span className="tabular-nums">{property.code}</span>
        </div>

        <Link to={`/imovel/${property.slug}`} className="group/t">
          <h3 className="font-display text-2xl leading-snug text-[#0F172A] group-hover/t:text-[#0B3A6E] transition-colors line-clamp-2 mb-1.5">
            {property.title}
          </h3>
        </Link>

        <p className="text-sm text-[#64748B] mb-4">
          {property.neighborhood} · {property.city}
        </p>

        <p className="text-lg font-semibold text-[#0B3A6E] tabular-nums mb-3">
          {formatBRL(property.price, property.priceOnRequest)}
        </p>

        {specs.length > 0 && (
          <p className="text-xs text-[#64748B] tabular-nums mb-4">
            {specs.join(' · ')}
          </p>
        )}

        <div className="mt-auto pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
          {showBroker ? (
            <Link
              to={`/corretor/${property.brokerSlug}`}
              className="text-xs text-[#0F172A]/80 hover:text-[#0B3A6E] transition-colors truncate"
            >
              <span className="font-medium">{property.brokerName}</span>
              {property.brokerCreci ? ` · CRECI ${property.brokerCreci}` : ''}
            </Link>
          ) : (
            <span className="text-xs text-[#64748B]">Ver detalhes</span>
          )}
          <Link
            to={`/imovel/${property.slug}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3A6E] hover:text-[#1E6BB8] whitespace-nowrap shrink-0"
          >
            Abrir
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
