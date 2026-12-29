import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bath,
  BedDouble,
  Camera,
  Car,
  MapPin,
  Maximize2,
  Play,
  Sparkles,
} from 'lucide-react';
import type { PropertyRecord } from '../types/domain';
import { formatArea, formatBRL, getInitials } from '../lib/utils';

export function PropertyCard({
  property,
  showBroker = true,
  detailPath,
  variant = 'default',
}: {
  property: PropertyRecord;
  showBroker?: boolean;
  detailPath?: string;
  variant?: 'default' | 'premium';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [hoveringVideo, setHoveringVideo] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const targetUrl = detailPath || `/imovel/${property.slug}`;
  const isPremium = variant === 'premium';

  const uniquePhotos = Array.from(
    new Set([property.coverUrl, ...(property.galleryUrls || [])].filter(Boolean))
  );
  const photoCount = uniquePhotos.length;

  const refArea = property.areaPrivate > 0 ? property.areaPrivate : property.areaTotal;
  const pricePerSqm =
    !property.priceOnRequest && property.price > 0 && refArea > 0
      ? Math.round(property.price / refArea)
      : 0;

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

  const specChips = [
    refArea > 0 ? { icon: Maximize2, label: formatArea(refArea), title: 'Área' } : null,
    property.bedrooms > 0
      ? {
          icon: BedDouble,
          label: `${property.bedrooms} ${property.bedrooms === 1 ? 'dorm.' : 'dorms.'}`,
          title: 'Dormitórios',
        }
      : null,
    property.suites > 0
      ? {
          icon: Bath,
          label: `${property.suites} ${property.suites === 1 ? 'suíte' : 'suítes'}`,
          title: 'Suítes',
        }
      : property.bathrooms > 0
        ? {
            icon: Bath,
            label: `${property.bathrooms} ${property.bathrooms === 1 ? 'banh.' : 'banhs.'}`,
            title: 'Banheiros',
          }
        : null,
    property.parkingSpots > 0
      ? {
          icon: Car,
          label: `${property.parkingSpots} ${property.parkingSpots === 1 ? 'vaga' : 'vagas'}`,
          title: 'Vagas',
        }
      : null,
  ].filter(Boolean) as Array<{
    icon: typeof Maximize2;
    label: string;
    title: string;
  }>;

  const monthlyHint = [
    property.condoFee > 0 ? `Cond. ${formatBRL(property.condoFee)}` : '',
    property.iptu > 0 ? `IPTU ${formatBRL(property.iptu)}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <article
      className={`sa-card-lift group flex flex-col bg-white rounded-3xl overflow-hidden border transition-all duration-300 ${
        isPremium
          ? 'border-[#D6E6F5] shadow-[0_10px_34px_-18px_rgba(11,58,110,0.2)] hover:border-[#0B3A6E]/35 hover:shadow-[0_28px_60px_-24px_rgba(11,58,110,0.34)]'
          : 'border-[#DCE6F2] shadow-[0_6px_24px_-16px_rgba(11,58,110,0.16)] hover:border-[#0B3A6E]/35 hover:shadow-[0_22px_48px_-22px_rgba(11,58,110,0.28)]'
      }`}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      {/* Visual Cover */}
      <Link
        to={targetUrl}
        className={`relative block overflow-hidden bg-[#EFF5FB] ${
          isPremium ? 'aspect-[16/11]' : 'aspect-[4/3]'
        }`}
      >
        {property.coverUrl && !imgFailed ? (
          <img
            src={property.coverUrl}
            alt={property.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#F0F5FB] via-[#E8F1FA] to-[#D6E6F5] flex flex-col items-center justify-center p-6 text-center">
            <span className="font-display text-4xl text-[#0B3A6E]/65 mb-1">SA</span>
            <span className="text-xs text-[#64748B] max-w-[200px] truncate">{property.title}</span>
          </div>
        )}

        {/* Top & bottom subtle readability scrims */}
        <div
          className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#071F3C]/38 to-transparent pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#071F3C]/45 to-transparent pointer-events-none"
          aria-hidden="true"
        />

        {/* Top-left pills */}
        <div className="absolute top-3.5 left-3.5 flex flex-wrap items-center gap-1.5 z-[2]">
          <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-[#0B3A6E] text-[10px] font-bold tracking-[0.14em] uppercase shadow-sm">
            {property.purpose === 'venda' ? 'Venda' : 'Aluguel'}
          </span>
          {property.featured && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0B3A6E] text-white text-[10px] font-bold tracking-[0.14em] uppercase shadow-sm">
              <Sparkles className="w-3 h-3 text-[#93C5FD]" />
              Destaque
            </span>
          )}
        </div>

        {/* Top-right photo count or code */}
        <div className="absolute top-3.5 right-3.5 z-[2]">
          {photoCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#071F3C]/65 backdrop-blur-md text-white text-[11px] font-medium tabular-nums">
              <Camera className="w-3 h-3" />
              {photoCount}
            </span>
          ) : property.code ? (
            <span className="px-2.5 py-1 rounded-full bg-[#071F3C]/65 backdrop-blur-md text-white text-[10px] font-medium tracking-wider uppercase tabular-nums">
              {property.code}
            </span>
          ) : null}
        </div>

        {/* Video hover preview */}
        {property.videoUrl && (
          <>
            <video
              ref={videoRef}
              src={property.videoUrl}
              muted
              loop
              playsInline
              preload="none"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 pointer-events-none z-[1] ${
                hoveringVideo ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <span className="absolute bottom-3.5 left-3.5 z-[2] inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-md text-[#0B3A6E] px-3 py-1 rounded-full text-[11px] font-semibold shadow-sm">
              <Play className="w-3 h-3 fill-[#0B3A6E]" />
              {property.videoDuration || 'Vídeo'}
            </span>
          </>
        )}

        {/* Corner arrow micro-interaction */}
        <span
          className="absolute bottom-3.5 right-3.5 z-[2] w-9 h-9 rounded-full bg-white/95 backdrop-blur-md text-[#0B3A6E] flex items-center justify-center shadow-sm transition-all duration-300 group-hover:bg-[#0B3A6E] group-hover:text-white group-hover:scale-105"
          aria-hidden="true"
        >
          <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </Link>

      {/* Editorial Body */}
      <div className={`flex-1 flex flex-col ${isPremium ? 'p-6' : 'p-5'}`}>
        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-[0.16em] uppercase text-[#1E6BB8] mb-2">
          <span className="truncate">{property.type}</span>
          {property.code && (
            <span className="text-[#64748B] font-medium tabular-nums shrink-0">
              Cód. {property.code}
            </span>
          )}
        </div>

        <Link to={targetUrl} className="group/t">
          <h3
            className={`font-display leading-[1.18] text-[#0F172A] group-hover/t:text-[#0B3A6E] transition-colors line-clamp-2 mb-2 ${
              isPremium ? 'text-[25px]' : 'text-[22px]'
            }`}
          >
            {property.title}
          </h3>
        </Link>

        <p className="flex items-center gap-1.5 text-xs text-[#64748B] mb-4">
          <MapPin className="w-3.5 h-3.5 text-[#1E6BB8] shrink-0" />
          <span className="truncate">
            {[property.neighborhood, property.city].filter(Boolean).join(' · ')}
          </span>
        </p>

        {/* Price Block */}
        <div className="mb-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p
              className={`font-display font-semibold text-[#0B3A6E] tabular-nums leading-none ${
                isPremium ? 'text-[30px]' : 'text-[26px]'
              }`}
            >
              {formatBRL(property.price, property.priceOnRequest)}
            </p>
            {pricePerSqm > 0 && (
              <span className="text-[11px] font-medium text-[#1E6BB8] bg-[#EFF5FB] px-2.5 py-0.5 rounded-full tabular-nums">
                {formatBRL(pricePerSqm)}/m²
              </span>
            )}
          </div>
          {monthlyHint && (
            <p className="text-[11px] text-[#64748B] mt-1.5 tabular-nums">{monthlyHint}</p>
          )}
        </div>

        {/* Structured Spec Chips */}
        {specChips.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-5">
            {specChips.map((spec) => {
              const Icon = spec.icon;
              return (
                <span
                  key={spec.title}
                  title={spec.title}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7] text-[11px] font-medium text-[#0B3A6E] tabular-nums"
                >
                  <Icon className="w-3.5 h-3.5 text-[#1E6BB8] shrink-0" />
                  {spec.label}
                </span>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="mt-auto pt-4 border-t border-[#E6EEF7] flex items-center justify-between gap-3">
          {showBroker ? (
            <Link
              to={`/corretor/${property.brokerSlug}`}
              className="flex items-center gap-2.5 min-w-0 group/b"
            >
              <span className="w-8 h-8 rounded-full bg-[#E8F1FA] border border-[#D6E6F5] overflow-hidden flex items-center justify-center shrink-0">
                {property.brokerAvatarUrl ? (
                  <img
                    src={property.brokerAvatarUrl}
                    alt={property.brokerName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[10px] font-bold text-[#0B3A6E]">
                    {getInitials(property.brokerName)}
                  </span>
                )}
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-xs font-semibold text-[#0F172A] group-hover/b:text-[#0B3A6E] truncate">
                  {property.brokerName}
                </span>
                {property.brokerCreci && (
                  <span className="block text-[10px] text-[#64748B] truncate">
                    CRECI {property.brokerCreci}
                  </span>
                )}
              </span>
            </Link>
          ) : (
            <span className="text-[11px] font-medium text-[#64748B] truncate">
              Ficha completa
            </span>
          )}

          <Link
            to={targetUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E8F1FA] text-[#0B3A6E] group-hover:bg-[#0B3A6E] group-hover:text-white text-xs font-semibold transition-colors duration-300 whitespace-nowrap shrink-0"
          >
            Ver imóvel
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
