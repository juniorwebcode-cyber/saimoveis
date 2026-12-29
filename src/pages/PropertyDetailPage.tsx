import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Bath,
  BedDouble,
  Camera,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Play,
  Printer,
  Ruler,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getPublicBrokerBySlug,
  getPublicPropertyBySlug,
  listPublicProperties,
  listPublicPropertiesByBroker,
} from '../lib/repository';
import { buildWhatsappUrl, formatArea, formatBRL, getInitials } from '../lib/utils';
import { updatePageSEO } from '../lib/seo';
import type { BrokerPublic, PropertyRecord } from '../types/domain';
import { LeadForm } from '../components/LeadForm';
import { PropertyCard } from '../components/PropertyCard';
import { FinancingSimulator } from '../components/FinancingSimulator';
import { useToast } from '../components/Toast';

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

type MediaTab = 'photos' | 'video' | 'tour';

export function PropertyDetailPage({ brokerMode = false }: { brokerMode?: boolean }) {
  const { slug = '', brokerSlug } = useParams();
  const { showToast } = useToast();

  const [property, setProperty] = useState<PropertyRecord | null>(null);
  const [brokerProfile, setBrokerProfile] = useState<BrokerPublic | null>(null);
  const [similar, setSimilar] = useState<PropertyRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [mediaTab, setMediaTab] = useState<MediaTab>('photos');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(0);

  const isBrokerExperience = brokerMode || Boolean(brokerSlug);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setMediaTab('photos');
      setLightboxOpen(false);
      setLightboxIdx(0);
      try {
        const p = await getPublicPropertyBySlug(slug);
        if (!active) return;
        setProperty(p);

        if (p) {
          const targetBrokerSlug = brokerSlug || p.brokerSlug;
          if (isBrokerExperience && targetBrokerSlug) {
            const b = await getPublicBrokerBySlug(targetBrokerSlug);
            if (!active) return;
            setBrokerProfile(b);
          } else {
            setBrokerProfile(null);
          }

          updatePageSEO({
            title: `${p.title} — ${p.brokerName} | SA Imóveis`,
            description: `${p.purpose === 'venda' ? 'Venda' : 'Aluguel'} · ${p.neighborhood}, ${p.city} · ${formatBRL(p.price, p.priceOnRequest)}`,
            image: p.coverUrl,
          });

          if (isBrokerExperience && p.brokerId) {
            const brokerProps = await listPublicPropertiesByBroker(p.brokerId);
            if (!active) return;
            setSimilar(brokerProps.filter((item) => item.id !== p.id).slice(0, 3));
          } else {
            const all = await listPublicProperties(40);
            if (!active) return;
            setSimilar(
              all
                .filter(
                  (item) =>
                    item.id !== p.id &&
                    (item.brokerId === p.brokerId ||
                      item.city.toLowerCase() === p.city.toLowerCase())
                )
                .slice(0, 3)
            );
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug, brokerSlug, isBrokerExperience]);

  const gallery = useMemo(() => {
    if (!property) return [];
    return Array.from(
      new Set([property.coverUrl, ...(property.galleryUrls || [])].filter(Boolean))
    );
  }, [property]);

  // Keyboard navigation & scroll lock for fullscreen lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if (e.key === 'ArrowRight' && gallery.length > 1) {
        setLightboxIdx((i) => (i + 1) % gallery.length);
      } else if (e.key === 'ArrowLeft' && gallery.length > 1) {
        setLightboxIdx((i) => (i - 1 + gallery.length) % gallery.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxOpen, gallery.length]);

  const openLightboxAt = (index: number) => {
    if (gallery.length === 0) return;
    setLightboxIdx(Math.max(0, Math.min(index, gallery.length - 1)));
    setLightboxOpen(true);
  };

  const handleCopyLink = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
      }
      showToast('Link do imóvel copiado com sucesso.', 'success');
    } catch {
      showToast('Não foi possível copiar o link automaticamente.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F9FC]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 py-10 space-y-6">
          <div className="h-8 w-44 rounded-full bg-[#E8F1FA] animate-pulse" />
          <div className="h-[520px] rounded-3xl bg-[#E8F1FA] animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 h-72 rounded-3xl bg-[#E8F1FA] animate-pulse" />
            <div className="lg:col-span-5 h-72 rounded-3xl bg-[#E8F1FA] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!property) {
    const fallbackTo = brokerSlug ? `/corretor/${brokerSlug}` : '/imoveis';
    const fallbackLabel = brokerSlug ? 'Voltar ao portfólio do corretor' : 'Voltar ao catálogo';
    return (
      <div className="min-h-[70vh] bg-white flex flex-col items-center justify-center px-6 py-28 text-center">
        <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">Indisponível</p>
        <h1 className="font-display text-5xl text-[#0B3A6E] mb-4">Imóvel não encontrado</h1>
        <p className="text-sm text-[#64748B] max-w-md mb-8">
          Este imóvel pode ter sido ocultado, removido ou ainda não está publicado.
        </p>
        <Link
          to={fallbackTo}
          className="inline-flex items-center gap-2 px-7 py-3 bg-[#0B3A6E] text-white text-sm font-semibold rounded-full hover:bg-[#0A4A8A]"
        >
          <ArrowLeft className="w-4 h-4" />
          {fallbackLabel}
        </Link>
      </div>
    );
  }

  const effectiveBrokerSlug = brokerSlug || property.brokerSlug;
  const effectiveBrokerName = brokerProfile?.name || property.brokerName;
  const effectiveBrokerCreci = brokerProfile?.creci || property.brokerCreci;
  const effectiveBrokerAvatar = brokerProfile?.avatarUrl || property.brokerAvatarUrl;
  const effectiveBrokerLogo = brokerProfile?.logoUrl || '';
  const effectiveBrokerPhone = brokerProfile?.publicPhone || property.brokerPhone;
  const effectiveBrokerWa = brokerProfile?.confirmedWhatsapp || property.brokerConfirmedWhatsapp;
  const effectiveBrokerCity = brokerProfile?.city || property.city;

  const backTo =
    isBrokerExperience && effectiveBrokerSlug ? `/corretor/${effectiveBrokerSlug}` : '/imoveis';
  const backLabel =
    isBrokerExperience && effectiveBrokerName
      ? `Voltar ao portfólio de ${effectiveBrokerName}`
      : 'Voltar ao catálogo';

  const waUrl = effectiveBrokerWa
    ? buildWhatsappUrl(
        effectiveBrokerWa,
        `Olá ${effectiveBrokerName}, tenho interesse no imóvel "${property.title}"${property.code ? ` (Cód. ${property.code})` : ''} — ${formatBRL(property.price, property.priceOnRequest)}.`
      )
    : null;

  const shareMessage = `Confira este imóvel: ${property.title} — ${[property.neighborhood, property.city].filter(Boolean).join(', ')} (${formatBRL(property.price, property.priceOnRequest)}). ${typeof window !== 'undefined' ? window.location.href : ''}`;
  const shareWaUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const hasValidVideo = isSafeHttpUrl(property.videoUrl);
  const hasValidTour = isSafeHttpUrl(property.virtualTourUrl);

  const refArea = property.areaPrivate > 0 ? property.areaPrivate : property.areaTotal;
  const pricePerSqm =
    !property.priceOnRequest && property.price > 0 && refArea > 0
      ? Math.round(property.price / refArea)
      : 0;

  const specCards = [
    property.areaPrivate > 0
      ? { icon: Maximize2, label: 'Área privativa', value: formatArea(property.areaPrivate) }
      : null,
    property.areaTotal > 0
      ? { icon: Ruler, label: 'Área total', value: formatArea(property.areaTotal) }
      : null,
    property.bedrooms > 0
      ? { icon: BedDouble, label: 'Dormitórios', value: String(property.bedrooms) }
      : null,
    property.suites > 0
      ? { icon: Sparkles, label: 'Suítes', value: String(property.suites) }
      : null,
    property.bathrooms > 0
      ? { icon: Bath, label: 'Banheiros', value: String(property.bathrooms) }
      : null,
    property.parkingSpots > 0
      ? { icon: Car, label: 'Vagas', value: String(property.parkingSpots) }
      : null,
  ].filter(Boolean) as Array<{ icon: typeof Maximize2; label: string; value: string }>;

  const watermarkLogo = effectiveBrokerLogo || '/sa-imoveis-logo.svg';
  const sideThumbnails = gallery.slice(1, 5);
  const remainingPhotosCount = Math.max(0, gallery.length - 5);

  const pageBody = (
    <div className="bg-[#F8FAFD] min-h-screen pb-24 lg:pb-12">
      {/* Top Hero Header Area */}
      <div className="bg-white border-b border-[#E4EDF7]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 pt-6 pb-8">
          {/* Breadcrumb + Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 print:hidden">
            <Link
              to={backTo}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F4F8FC] hover:bg-[#E8F1FA] border border-[#D6E6F5] text-xs font-semibold text-[#0B3A6E] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="truncate max-w-[260px] sm:max-w-none">{backLabel}</span>
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#F4F8FC] border border-[#D6E6F5] text-xs font-semibold text-[#0B3A6E] transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Copiar link</span>
              </button>
              <a
                href={shareWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#F4F8FC] border border-[#D6E6F5] text-xs font-semibold text-[#0B3A6E] transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Compartilhar</span>
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#F4F8FC] border border-[#D6E6F5] text-xs font-semibold text-[#0B3A6E] transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir
              </button>
            </div>
          </div>

          {/* Title & Value Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2 mb-3.5">
                <span className="px-3 py-1 rounded-full bg-[#E8F1FA] text-[#0B3A6E] text-[10px] font-bold tracking-[0.16em] uppercase">
                  {property.purpose === 'venda' ? 'Venda' : 'Aluguel'}
                </span>
                <span className="px-3 py-1 rounded-full bg-[#F4F8FC] border border-[#DCE6F2] text-[#1E6BB8] text-[10px] font-bold tracking-[0.16em] uppercase">
                  {property.type}
                </span>
                {property.featured && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0B3A6E] text-white text-[10px] font-bold tracking-[0.16em] uppercase">
                    <Sparkles className="w-3 h-3 text-[#93C5FD]" />
                    Destaque
                  </span>
                )}
                {property.code && (
                  <span className="text-[11px] font-semibold text-[#64748B] tracking-wider uppercase tabular-nums ml-1">
                    Cód. {property.code}
                  </span>
                )}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.6rem] leading-[1.03] text-[#0B3A6E] mb-3">
                {property.title}
              </h1>

              <p className="inline-flex items-center gap-2 text-sm sm:text-base text-[#475569]">
                <MapPin className="w-4 h-4 text-[#1E6BB8] shrink-0" />
                <span>
                  {[property.neighborhood, property.city, property.addressNote]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </p>
            </div>

            <div className="lg:col-span-4 lg:text-right flex flex-col lg:items-end justify-end">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#64748B] mb-1">
                {property.purpose === 'venda' ? 'Valor de venda' : 'Valor da locação'}
              </p>
              <p className="font-display text-4xl sm:text-5xl font-semibold text-[#0B3A6E] tabular-nums leading-none">
                {formatBRL(property.price, property.priceOnRequest)}
              </p>
              <div className="flex flex-wrap lg:justify-end items-center gap-2 mt-2.5">
                {pricePerSqm > 0 && (
                  <span className="px-3 py-1 rounded-full bg-[#E8F1FA] text-[#0B3A6E] text-xs font-semibold tabular-nums">
                    {formatBRL(pricePerSqm)}/m²
                  </span>
                )}
                {property.condoFee > 0 && (
                  <span className="text-xs text-[#64748B] tabular-nums">
                    Cond. {formatBRL(property.condoFee)}
                  </span>
                )}
                {property.iptu > 0 && (
                  <span className="text-xs text-[#64748B] tabular-nums">
                    IPTU {formatBRL(property.iptu)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Media Switcher Pills */}
          {(hasValidVideo || hasValidTour) && (
            <div className="mt-7 flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => setMediaTab('photos')}
                className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  mediaTab === 'photos'
                    ? 'bg-[#0B3A6E] border-[#0B3A6E] text-white'
                    : 'bg-white border-[#D6E6F5] text-[#0B3A6E] hover:bg-[#E8F1FA]'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                Fotos ({gallery.length})
              </button>
              {hasValidVideo && (
                <button
                  type="button"
                  onClick={() => setMediaTab('video')}
                  className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    mediaTab === 'video'
                      ? 'bg-[#0B3A6E] border-[#0B3A6E] text-white'
                      : 'bg-white border-[#D6E6F5] text-[#0B3A6E] hover:bg-[#E8F1FA]'
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  Vídeo real {property.videoDuration ? `· ${property.videoDuration}` : ''}
                </button>
              )}
              {hasValidTour && (
                <button
                  type="button"
                  onClick={() => setMediaTab('tour')}
                  className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    mediaTab === 'tour'
                      ? 'bg-[#0B3A6E] border-[#0B3A6E] text-white'
                      : 'bg-white border-[#D6E6F5] text-[#0B3A6E] hover:bg-[#E8F1FA]'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Tour virtual
                </button>
              )}
            </div>
          )}

          {/* Editorial Showcase: Bento Gallery / Video / Tour */}
          <div className="mt-5">
            {mediaTab === 'video' && hasValidVideo ? (
              <div className="rounded-3xl overflow-hidden bg-[#071F3C] border border-[#D6E6F5] shadow-[0_24px_60px_-28px_rgba(11,58,110,0.4)]">
                <video
                  src={property.videoUrl}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  className="w-full max-h-[620px] object-contain bg-[#071F3C]"
                />
                {property.videoDuration && (
                  <div className="px-6 py-3 bg-white border-t border-[#E4EDF7] text-xs text-[#475569] tabular-nums flex items-center justify-between">
                    <span>Vídeo real do imóvel</span>
                    <span className="font-semibold text-[#0B3A6E]">Duração {property.videoDuration}</span>
                  </div>
                )}
              </div>
            ) : mediaTab === 'tour' && hasValidTour ? (
              <div className="rounded-3xl border border-[#D6E6F5] bg-gradient-to-br from-[#F4F8FC] via-white to-[#E8F1FA] p-12 md:p-20 text-center space-y-5">
                <span className="w-16 h-16 mx-auto rounded-full bg-[#0B3A6E] text-white flex items-center justify-center shadow-md">
                  <ExternalLink className="w-7 h-7" />
                </span>
                <div className="max-w-lg mx-auto">
                  <h2 className="font-display text-3xl text-[#0B3A6E] mb-2">
                    Experiência de Tour Virtual 360°
                  </h2>
                  <p className="text-sm text-[#475569]">
                    Explore cada ambiente em detalhes diretamente na visita interativa disponibilizada pelo corretor.
                  </p>
                </div>
                <a
                  href={property.virtualTourUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-sm font-semibold transition-colors"
                >
                  Abrir tour virtual
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            ) : gallery.length === 0 ? (
              <div className="aspect-[16/9] max-h-[520px] rounded-3xl bg-gradient-to-br from-[#F0F5FB] via-[#E8F1FA] to-[#D6E6F5] border border-[#D6E6F5] flex flex-col items-center justify-center text-center p-10">
                <span className="font-display text-6xl text-[#0B3A6E]/55 mb-2">SA</span>
                <p className="text-sm text-[#475569]">Fotos em atualização pelo corretor.</p>
              </div>
            ) : gallery.length === 1 ? (
              <button
                type="button"
                onClick={() => openLightboxAt(0)}
                className="group relative block w-full aspect-[16/9] max-h-[600px] rounded-3xl overflow-hidden bg-[#EFF5FB] border border-[#D6E6F5] shadow-[0_22px_54px_-28px_rgba(11,58,110,0.34)] cursor-zoom-in"
              >
                <img
                  src={gallery[0]}
                  alt={property.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-5 right-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/95 backdrop-blur-md text-[#0B3A6E] text-xs font-semibold shadow-md">
                  <Camera className="w-4 h-4" />
                  Ampliar foto
                </span>
              </button>
            ) : (
              /* Bento Mosaic Gallery */
              <div className="relative grid grid-cols-1 md:grid-cols-12 gap-3 rounded-3xl overflow-hidden shadow-[0_24px_60px_-28px_rgba(11,58,110,0.3)]">
                {/* Main Left Frame */}
                <button
                  type="button"
                  onClick={() => openLightboxAt(0)}
                  className={`group relative overflow-hidden bg-[#EFF5FB] cursor-zoom-in ${
                    sideThumbnails.length === 1
                      ? 'md:col-span-7 aspect-[4/3] md:aspect-auto md:h-[520px]'
                      : 'md:col-span-7 aspect-[4/3] md:aspect-auto md:h-[540px]'
                  }`}
                >
                  <img
                    src={gallery[0]}
                    alt={property.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071F3C]/30 via-transparent to-transparent pointer-events-none" />
                </button>

                {/* Right Mosaic Grid */}
                <div
                  className={`hidden md:grid md:col-span-5 gap-3 h-[540px] ${
                    sideThumbnails.length === 1
                      ? 'grid-cols-1 grid-rows-1'
                      : sideThumbnails.length === 2
                        ? 'grid-cols-1 grid-rows-2'
                        : 'grid-cols-2 grid-rows-2'
                  }`}
                >
                  {sideThumbnails.map((url, idx) => {
                    const actualIdx = idx + 1;
                    const isLast = idx === sideThumbnails.length - 1;
                    const spanFull = sideThumbnails.length === 3 && idx === 2;
                    return (
                      <button
                        key={`${url}-${actualIdx}`}
                        type="button"
                        onClick={() => openLightboxAt(actualIdx)}
                        className={`group relative overflow-hidden bg-[#EFF5FB] cursor-zoom-in ${
                          spanFull ? 'col-span-2' : ''
                        }`}
                      >
                        <img
                          src={url}
                          alt={`${property.title} — foto ${actualIdx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                        />
                        {isLast && remainingPhotosCount > 0 && (
                          <div className="absolute inset-0 bg-[#071F3C]/55 backdrop-blur-[2px] flex items-center justify-center">
                            <span className="text-white font-display text-3xl font-medium">
                              +{remainingPhotosCount} fotos
                            </span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Floating Bottom Controls */}
                <div className="absolute bottom-4 right-4 flex items-center gap-2 z-[2] print:hidden">
                  {hasValidVideo && (
                    <button
                      type="button"
                      onClick={() => setMediaTab('video')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0B3A6E]/92 hover:bg-[#0B3A6E] backdrop-blur-md text-white text-xs font-semibold shadow-lg cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      Assistir vídeo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openLightboxAt(0)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/95 hover:bg-white backdrop-blur-md text-[#0B3A6E] text-xs font-semibold shadow-lg cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Ver todas as fotos ({gallery.length})
                  </button>
                </div>
              </div>
            )}

            {/* Mobile quick thumbnails */}
            {mediaTab === 'photos' && gallery.length > 1 && (
              <div className="mt-3 flex md:hidden gap-2.5 overflow-x-auto pb-1">
                {gallery.map((url, idx) => (
                  <button
                    key={`mob-${url}-${idx}`}
                    type="button"
                    onClick={() => openLightboxAt(idx)}
                    className="w-24 h-16 shrink-0 rounded-xl overflow-hidden border border-[#D6E6F5] cursor-pointer"
                  >
                    <img
                      src={url}
                      alt={`Foto ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content + Sticky Broker Sidebar */}
      <div className="max-w-[1380px] mx-auto px-5 md:px-10 py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Editorial Details */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-8">
            {/* Architectural Specs Strip */}
            {specCards.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {specCards.map((s) => {
                  const Icon = s.icon;
                  return (
                    <div
                      key={s.label}
                      className="bg-white border border-[#DCE6F2] rounded-2xl p-5 flex items-center gap-3.5 shadow-[0_6px_20px_-14px_rgba(11,58,110,0.16)]"
                    >
                      <span className="w-11 h-11 rounded-2xl bg-[#EFF5FB] border border-[#D6E6F5] text-[#1E6BB8] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#64748B] truncate">
                          {s.label}
                        </p>
                        <p className="font-display text-2xl sm:text-[28px] text-[#0B3A6E] tabular-nums leading-tight">
                          {s.value}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Investment Breakdown Card */}
            <div className="bg-white border border-[#DCE6F2] rounded-3xl p-6 md:p-8 shadow-[0_8px_28px_-18px_rgba(11,58,110,0.18)]">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E6EEF7]">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#1E6BB8] mb-1">
                    Resumo financeiro
                  </p>
                  <h2 className="font-display text-3xl text-[#0B3A6E]">Investimento</h2>
                </div>
                <a
                  href="#contato-imovel"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#E8F1FA] hover:bg-[#0B3A6E] text-[#0B3A6E] hover:text-white text-xs font-semibold transition-colors print:hidden"
                >
                  Solicitar proposta
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-5">
                <div>
                  <p className="text-[11px] text-[#64748B] mb-1">Valor principal</p>
                  <p className="text-lg font-bold text-[#0B3A6E] tabular-nums">
                    {formatBRL(property.price, property.priceOnRequest)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B] mb-1">Preço por m²</p>
                  <p className="text-lg font-bold text-[#0B3A6E] tabular-nums">
                    {pricePerSqm > 0 ? formatBRL(pricePerSqm) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B] mb-1">Condomínio</p>
                  <p className="text-lg font-bold text-[#0B3A6E] tabular-nums">
                    {property.condoFee > 0 ? formatBRL(property.condoFee) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B] mb-1">IPTU</p>
                  <p className="text-lg font-bold text-[#0B3A6E] tabular-nums">
                    {property.iptu > 0 ? formatBRL(property.iptu) : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Editorial Description */}
            {property.description && (
              <div className="bg-white border border-[#DCE6F2] rounded-3xl p-6 md:p-9 shadow-[0_8px_28px_-18px_rgba(11,58,110,0.16)]">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#1E6BB8] mb-1">
                  Apresentação
                </p>
                <h2 className="font-display text-3xl md:text-4xl text-[#0B3A6E] mb-5">
                  Sobre este imóvel
                </h2>
                <p className="text-[15px] md:text-base text-[#334155] leading-[1.85] whitespace-pre-line">
                  {property.description}
                </p>
              </div>
            )}

            {/* Features & Differentiators */}
            {property.features && property.features.length > 0 && (
              <div className="bg-white border border-[#DCE6F2] rounded-3xl p-6 md:p-9 shadow-[0_8px_28px_-18px_rgba(11,58,110,0.16)]">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#1E6BB8] mb-1">
                  Comodidades & acabamentos
                </p>
                <h2 className="font-display text-3xl md:text-4xl text-[#0B3A6E] mb-6">
                  Diferenciais do imóvel
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {property.features.map((f) => (
                    <li
                      key={f}
                      className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#F4F8FC] border border-[#E2ECF7] text-sm font-medium text-[#0F172A]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#1E6BB8] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Financing Simulator */}
            {!property.priceOnRequest && property.price > 0 && property.purpose === 'venda' && (
              <div className="bg-white border border-[#DCE6F2] rounded-3xl overflow-hidden shadow-[0_8px_28px_-18px_rgba(11,58,110,0.16)] print:hidden">
                <FinancingSimulator initialPrice={property.price} compact />
              </div>
            )}
          </div>

          {/* Right Sticky Broker Sidebar */}
          <aside className="lg:col-span-5 xl:col-span-4 space-y-6 lg:sticky lg:top-[92px]">
            {/* Premium Broker Card */}
            <div className="bg-white border border-[#D6E6F5] rounded-3xl overflow-hidden shadow-[0_18px_48px_-24px_rgba(11,58,110,0.28)]">
              <div className="h-20 bg-gradient-to-r from-[#0B3A6E] via-[#134E8E] to-[#1E6BB8] relative">
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 80% 30%, rgba(255,255,255,0.5) 0%, transparent 55%)',
                  }}
                  aria-hidden="true"
                />
              </div>

              <div className="px-6 pb-6 -mt-10 relative">
                <div className="flex items-end gap-4 mb-4">
                  <div className="w-20 h-20 rounded-full bg-[#E8F1FA] border-4 border-white shadow-md overflow-hidden flex items-center justify-center shrink-0">
                    {effectiveBrokerAvatar ? (
                      <img
                        src={effectiveBrokerAvatar}
                        alt={effectiveBrokerName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="font-display text-2xl font-semibold text-[#0B3A6E]">
                        {getInitials(effectiveBrokerName)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 pb-1">
                    <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#1E6BB8]">
                      Especialista responsável
                    </p>
                    <p className="font-display text-2xl text-[#0B3A6E] truncate leading-tight">
                      {effectiveBrokerName}
                    </p>
                  </div>
                </div>

                {(effectiveBrokerCreci || effectiveBrokerCity) && (
                  <div className="flex flex-wrap items-center gap-2 mb-5">
                    {effectiveBrokerCreci && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F4F8FC] border border-[#D6E6F5] text-[11px] font-semibold text-[#0B3A6E]">
                        <Award className="w-3.5 h-3.5 text-[#1E6BB8]" />
                        CRECI {effectiveBrokerCreci}
                      </span>
                    )}
                    {effectiveBrokerCity && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F4F8FC] text-[11px] text-[#475569]">
                        <MapPin className="w-3 h-3 text-[#1E6BB8]" />
                        {effectiveBrokerCity}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-sm font-semibold rounded-full shadow-sm transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Conversar no WhatsApp
                    </a>
                  )}
                  {effectiveBrokerPhone && (
                    <a
                      href={`tel:${effectiveBrokerPhone}`}
                      className="w-full h-11 inline-flex items-center justify-center gap-2 bg-white border border-[#D6E6F5] hover:border-[#0B3A6E] hover:bg-[#F4F8FC] text-[#0B3A6E] text-sm font-semibold rounded-full transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      {effectiveBrokerPhone}
                    </a>
                  )}
                  {effectiveBrokerSlug && (
                    <Link
                      to={`/corretor/${effectiveBrokerSlug}`}
                      className="w-full h-10 inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-[#0B3A6E] hover:bg-[#E8F1FA] transition-colors"
                    >
                      {isBrokerExperience
                        ? 'Ver todos os imóveis do portfólio'
                        : 'Visitar site exclusivo do corretor'}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Direct Contact Lead Form */}
            <div
              id="contato-imovel"
              className="bg-white border border-[#DCE6F2] rounded-3xl p-6 md:p-7 shadow-[0_12px_36px_-22px_rgba(11,58,110,0.22)] print:hidden"
            >
              <LeadForm
                brokerId={property.brokerId}
                propertyId={property.id}
                propertyTitle={property.title}
                source="property"
                defaultMessage={`Olá ${effectiveBrokerName}, tenho interesse no imóvel ${property.title}${property.code ? ` (Cód. ${property.code})` : ''}.`}
                heading="Agendar visita"
                submitLabel="Enviar ao corretor"
              />
            </div>
          </aside>
        </div>

        {/* Similar Properties */}
        {similar.length > 0 && (
          <section className="mt-16 pt-14 border-t border-[#DCE6F2] print:hidden">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#1E6BB8] mb-1.5">
                  {isBrokerExperience ? `Mais de ${effectiveBrokerName}` : 'Curadoria relacionada'}
                </p>
                <h2 className="font-display text-3xl md:text-4xl text-[#0B3A6E]">
                  {isBrokerExperience ? 'Outros imóveis do portfólio' : 'Imóveis semelhantes'}
                </h2>
              </div>
              <Link
                to={backTo}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#D6E6F5] bg-white hover:bg-[#E8F1FA] text-xs font-semibold text-[#0B3A6E] transition-colors"
              >
                Ver carteira completa
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {similar.map((item) => (
                <PropertyCard
                  key={item.id}
                  property={item}
                  showBroker={!isBrokerExperience}
                  variant="premium"
                  detailPath={
                    isBrokerExperience && effectiveBrokerSlug
                      ? `/corretor/${effectiveBrokerSlug}/imovel/${item.slug}`
                      : undefined
                  }
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Bottom Conversion Bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#D6E6F5] px-4 py-3 shadow-[0_-8px_28px_-14px_rgba(11,58,110,0.25)] print:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold tracking-wider uppercase text-[#64748B]">
              {property.purpose === 'venda' ? 'Venda' : 'Aluguel'}
            </p>
            <p className="font-display text-xl font-semibold text-[#0B3A6E] tabular-nums truncate leading-tight">
              {formatBRL(property.price, property.priceOnRequest)}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="#contato-imovel"
              className="px-4 py-2.5 rounded-full bg-[#E8F1FA] text-[#0B3A6E] text-xs font-semibold"
            >
              Contato
            </a>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#25D366] text-white text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen Interactive Lightbox */}
      {lightboxOpen && gallery.length > 0 && (
        <div
          className="fixed inset-0 z-[100] bg-[#051427]/96 backdrop-blur-md flex flex-col justify-between"
          role="dialog"
          aria-modal="true"
          aria-label="Galeria de fotos em tela cheia"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4 px-5 md:px-8 py-4 text-white border-b border-white/10">
            <div className="min-w-0">
              <p className="font-display text-xl sm:text-2xl truncate">{property.title}</p>
              <p className="text-xs text-[#BFDBFE] tabular-nums">
                Foto {String(lightboxIdx + 1).padStart(2, '0')} de{' '}
                {String(gallery.length).padStart(2, '0')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/24 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Fechar galeria"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Main Image Stage */}
          <div className="relative flex-1 flex items-center justify-center p-4 md:p-8 min-h-0">
            {gallery.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIdx((i) => (i - 1 + gallery.length) % gallery.length)}
                className="absolute left-3 md:left-6 z-10 w-11 h-11 rounded-full bg-white/14 hover:bg-white/28 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Foto anterior"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <div className="relative max-w-[92vw] max-h-[72vh] flex items-center justify-center">
              <img
                src={gallery[lightboxIdx]}
                alt={`${property.title} — foto ${lightboxIdx + 1}`}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[72vh] object-contain rounded-2xl shadow-2xl"
              />
              <img
                src={watermarkLogo}
                alt=""
                className="absolute bottom-4 right-4 h-7 md:h-9 w-auto object-contain brightness-0 invert opacity-45 pointer-events-none select-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
              />
            </div>

            {gallery.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIdx((i) => (i + 1) % gallery.length)}
                className="absolute right-3 md:right-6 z-10 w-11 h-11 rounded-full bg-white/14 hover:bg-white/28 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Próxima foto"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Thumbnail Strip */}
          {gallery.length > 1 && (
            <div className="px-5 md:px-8 py-4 border-t border-white/10 overflow-x-auto">
              <div className="flex items-center justify-center gap-2.5 min-w-max mx-auto">
                {gallery.map((url, idx) => (
                  <button
                    key={`lb-${url}-${idx}`}
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className={`w-16 h-12 sm:w-20 sm:h-14 rounded-xl overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                      idx === lightboxIdx
                        ? 'border-white scale-105 opacity-100'
                        : 'border-transparent opacity-55 hover:opacity-90'
                    }`}
                    aria-label={`Ver foto ${idx + 1}`}
                  >
                    <img
                      src={url}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (!isBrokerExperience) {
    return pageBody;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Dedicated Broker-Branded Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/94 backdrop-blur-md border-b border-[#D6E6F5] print:hidden">
        <div className="max-w-[1380px] mx-auto h-[72px] px-5 md:px-10 flex items-center justify-between gap-4">
          <Link
            to={effectiveBrokerSlug ? `/corretor/${effectiveBrokerSlug}` : '/'}
            className="flex items-center gap-3 min-w-0"
          >
            {effectiveBrokerAvatar ? (
              <img
                src={effectiveBrokerAvatar}
                alt={effectiveBrokerName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-[#D6E6F5] shrink-0"
              />
            ) : (
              <span className="w-9 h-9 rounded-full bg-[#E8F1FA] text-[#0B3A6E] text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(effectiveBrokerName)}
              </span>
            )}
            {effectiveBrokerLogo ? (
              <img
                src={effectiveBrokerLogo}
                alt={effectiveBrokerName}
                referrerPolicy="no-referrer"
                className="h-9 w-auto object-contain max-w-[160px]"
              />
            ) : (
              <span className="min-w-0 leading-tight">
                <span className="block font-display text-2xl font-semibold text-[#0B3A6E] truncate">
                  {effectiveBrokerName}
                </span>
                {effectiveBrokerCreci && (
                  <span className="hidden sm:block text-[10px] tracking-wider uppercase text-[#64748B]">
                    CRECI {effectiveBrokerCreci}
                  </span>
                )}
              </span>
            )}
          </Link>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to={backTo}
              className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4F8FC] hover:bg-[#E8F1FA] text-[#0B3A6E] text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Portfólio
            </Link>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-xs font-semibold rounded-full transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
            )}
            <a
              href="#contato-imovel"
              className="px-5 py-2.5 bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-xs font-semibold rounded-full whitespace-nowrap transition-colors"
            >
              Agendar visita
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">{pageBody}</main>

      <footer className="bg-white border-t border-[#D6E6F5] py-8 print:hidden">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-3">
            {effectiveBrokerLogo && (
              <img
                src={effectiveBrokerLogo}
                alt=""
                referrerPolicy="no-referrer"
                className="h-6 w-auto object-contain"
              />
            )}
            <p>
              {effectiveBrokerName}
              {effectiveBrokerCreci ? ` · CRECI ${effectiveBrokerCreci}` : ''}
            </p>
          </div>
          <p>
            Powered by{' '}
            <Link to="/" className="font-semibold text-[#0B3A6E] hover:underline">
              SA Imóveis
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
