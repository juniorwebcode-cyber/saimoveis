import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  Globe,
  Instagram,
  MapPin,
  Maximize2,
  MessageCircle,
  Pause,
  Phone,
  Play,
  Search,
} from 'lucide-react';
import {
  getPublicBrokerBySlug,
  listPublicDevelopmentsByBroker,
  listPublicPropertiesByBroker,
} from '../lib/repository';
import { buildWhatsappUrl, EDITORIAL_ASSETS, formatArea, formatBRL, getInitials } from '../lib/utils';
import { updatePageSEO } from '../lib/seo';
import type { BrokerPublic, DevelopmentRecord, PropertyRecord } from '../types/domain';
import { PropertyCard } from '../components/PropertyCard';
import { LeadForm } from '../components/LeadForm';

interface HeroSlide {
  id: string;
  image: string;
  video?: string;
  title: string;
  subtitle: string;
  price?: string;
  meta?: string;
  slug?: string;
  badge?: string;
}

const SLIDE_INTERVAL_MS = 6500;

export function BrokerSitePage() {
  const { slug = '' } = useParams();
  const [broker, setBroker] = useState<BrokerPublic | null>(null);
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [developments, setDevelopments] = useState<DevelopmentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Hero slideshow state
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  // Portfolio filtering state
  const [purposeFilter, setPurposeFilter] = useState<'all' | 'venda' | 'aluguel'>('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const b = await getPublicBrokerBySlug(slug);
        if (!active) return;
        setBroker(b);
        if (b) {
          updatePageSEO({
            title: `${b.name}${b.creci ? ` · CRECI ${b.creci}` : ''} — SA Imóveis`,
            description: b.bio || `Portfólio imobiliário exclusivo de ${b.name}.`,
            image: b.heroUrl || b.avatarUrl,
          });
          const [props, devs] = await Promise.all([
            listPublicPropertiesByBroker(b.brokerId),
            listPublicDevelopmentsByBroker(b.slug),
          ]);
          if (!active) return;
          setProperties(props);
          setDevelopments(devs);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  const slides = useMemo<HeroSlide[]>(() => {
    if (!broker) return [];
    const list: HeroSlide[] = [];

    if (broker.heroVideoUrl) {
      list.push({
        id: 'broker-hero-video',
        image: broker.heroUrl || EDITORIAL_ASSETS.courtyard,
        video: broker.heroVideoUrl,
        title: broker.name,
        subtitle: broker.signature || [broker.city, broker.neighborhoods].filter(Boolean).join(' · ') || 'Consultoria Imobiliária Exclusiva',
        badge: 'Apresentação',
      });
    }

    const withCover = properties.filter((p) => Boolean(p.coverUrl));
    for (const p of withCover.slice(0, 8)) {
      const specs = [
        p.areaPrivate || p.areaTotal ? formatArea(p.areaPrivate || p.areaTotal) : '',
        p.bedrooms ? `${p.bedrooms} dorm.` : '',
      ].filter(Boolean);
      list.push({
        id: p.id,
        image: p.coverUrl,
        title: p.title,
        subtitle: [p.neighborhood, p.city].filter(Boolean).join(', '),
        price: formatBRL(p.price, p.priceOnRequest),
        meta: specs.join(' · '),
        slug: p.slug,
        badge: p.featured ? 'Destaque' : p.purpose === 'venda' ? 'Venda' : 'Aluguel',
      });
    }

    if (list.length === 0) {
      list.push({
        id: 'fallback-hero',
        image: broker.heroUrl || EDITORIAL_ASSETS.hero,
        title: broker.name,
        subtitle: broker.signature || broker.city || 'Consultoria imobiliária de baixo, médio e alto padrão',
        badge: 'Portfólio Exclusivo',
      });
    } else if (broker.heroUrl && !broker.heroVideoUrl && withCover.length === 0) {
      list.unshift({
        id: 'broker-hero-img',
        image: broker.heroUrl,
        title: broker.name,
        subtitle: broker.signature || broker.city || 'Consultoria Imobiliária',
        badge: 'Capa',
      });
    }

    return list;
  }, [broker, properties]);

  // Keep slideIdx within bounds when slides change
  useEffect(() => {
    if (slideIdx >= slides.length) setSlideIdx(0);
  }, [slides.length, slideIdx]);

  // Auto-advance Ken Burns slideshow
  useEffect(() => {
    if (paused || slides.length <= 1) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const propertyTypes = useMemo(() => {
    const set = new Set(properties.map((p) => p.type).filter(Boolean));
    return Array.from(set);
  }, [properties]);

  const filteredProperties = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return properties.filter((p) => {
      if (purposeFilter !== 'all' && p.purpose !== purposeFilter) return false;
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (term) {
        const hay = `${p.title} ${p.neighborhood} ${p.city} ${p.type} ${p.code}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [properties, purposeFilter, typeFilter, searchTerm]);

  const saleCount = properties.filter((p) => p.purpose === 'venda').length;
  const rentCount = properties.filter((p) => p.purpose === 'aluguel').length;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] p-6 md:p-10 space-y-6">
        <div className="h-[72vh] rounded-3xl bg-[#E8F1FA] animate-pulse" />
        <div className="max-w-[1360px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-[340px] rounded-2xl bg-[#E8F1FA] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!broker) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] flex flex-col items-center justify-center px-6 text-center">
        <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">Página indisponível</p>
        <h1 className="font-display text-5xl text-[#0B3A6E] mb-4">Corretor não encontrado</h1>
        <p className="text-sm text-[#64748B] max-w-md mb-8">
          Este perfil pode estar pendente de aprovação, suspenso ou o endereço informado não existe.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-7 py-3 bg-[#0B3A6E] text-white text-sm font-semibold rounded-full hover:bg-[#0A4A8A]"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar à SA Imóveis
        </Link>
      </div>
    );
  }

  const waUrl = broker.confirmedWhatsapp
    ? buildWhatsappUrl(broker.confirmedWhatsapp, `Olá ${broker.name}, visitei seu portfólio exclusivo na SA Imóveis.`)
    : null;
  const activeSlide = slides[slideIdx] || slides[0];
  const watermarkLogo = broker.logoUrl || '/sa-imoveis-logo.svg';
  const igUrl = broker.instagram
    ? /^https?:\/\//i.test(broker.instagram)
      ? broker.instagram
      : `https://instagram.com/${broker.instagram.replace(/^@+/, '').replace(/[^a-zA-Z0-9._-]/g, '')}`
    : null;
  const webUrl = broker.website
    ? /^https?:\/\//i.test(broker.website)
      ? broker.website
      : /^javascript:/i.test(broker.website) || /^data:/i.test(broker.website)
        ? null
        : `https://${broker.website}`
    : null;

  return (
    <div className="bg-white min-h-screen flex flex-col">
      {/* Refined Sticky Broker Header */}
      <header className="sticky top-0 z-40 bg-white/92 backdrop-blur-md border-b border-[#D6E6F5]">
        <div className="max-w-[1380px] mx-auto h-[72px] px-5 md:px-10 flex items-center justify-between gap-4">
          <Link to={`/corretor/${broker.slug}`} className="flex items-center gap-3 min-w-0">
            {broker.avatarUrl && (
              <img
                src={broker.avatarUrl}
                alt={broker.name}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-[#D6E6F5] shrink-0"
              />
            )}
            {broker.logoUrl ? (
              <img src={broker.logoUrl} alt={broker.name} referrerPolicy="no-referrer" className="h-9 w-auto object-contain max-w-[170px]" />
            ) : (
              <span className="font-display text-2xl font-semibold text-[#0B3A6E] truncate">{broker.name}</span>
            )}
          </Link>

          <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-[#0F172A]/75">
            <a href="#portfolio" className="editorial-link hover:text-[#0B3A6E]">Portfólio</a>
            {developments.length > 0 && (
              <a href="#empreendimentos" className="editorial-link hover:text-[#0B3A6E]">Empreendimentos</a>
            )}
            <a href="#sobre" className="editorial-link hover:text-[#0B3A6E]">Sobre</a>
            <a href="#contato" className="editorial-link hover:text-[#0B3A6E]">Contato</a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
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
              href="#contato"
              className="px-5 py-2.5 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full hover:bg-[#0A4A8A] whitespace-nowrap"
            >
              Agendar visita
            </a>
          </div>
        </div>
      </header>

      {/* FULL-BLEED CINEMATIC KEN BURNS PROPERTY SLIDESHOW HERO */}
      <section className="relative w-full min-h-[78vh] lg:min-h-[84vh] flex flex-col justify-between overflow-hidden bg-[#0B3A6E]">
        {/* Cross-fading property image/video layers */}
        {slides.map((slide, idx) => {
          const isActive = idx === slideIdx;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-[1100ms] ease-in-out ${
                isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {slide.video ? (
                <video
                  src={slide.video}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  key={`${slide.id}-${isActive ? 'active' : 'idle'}`}
                  src={slide.image}
                  alt={slide.title}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${isActive ? 'sa-slide-ken-burns' : ''}`}
                />
              )}
            </div>
          );
        })}

        {/* Architectural Sapphire Scrim for impeccable readability */}
        <div
          className="absolute inset-0 z-[2] bg-gradient-to-t from-[#071F3C]/85 via-[#0B3A6E]/38 to-[#071F3C]/45"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 z-[2] bg-gradient-to-r from-[#071F3C]/78 via-[#071F3C]/28 to-transparent"
          aria-hidden="true"
        />

        {/* Subtle transparent brand watermark on active hero property */}
        <div className="absolute top-6 right-6 z-[3] hidden sm:flex items-center opacity-50 pointer-events-none select-none">
          <img
            src={watermarkLogo}
            alt=""
            className="h-9 md:h-11 w-auto object-contain brightness-0 invert drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
          />
        </div>

        {/* Top Broker Badge & Slide Counter */}
        <div className="relative z-[4] max-w-[1380px] mx-auto w-full px-5 md:px-10 pt-8 md:pt-12 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-3 pl-1.5 pr-4 py-1.5 bg-white/15 backdrop-blur-md border border-white/25 rounded-full text-white">
            <div className="w-9 h-9 rounded-full overflow-hidden bg-white/20 flex items-center justify-center shrink-0">
              {broker.avatarUrl ? (
                <img src={broker.avatarUrl} alt={broker.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-bold">{getInitials(broker.name)}</span>
              )}
            </div>
            <div className="leading-tight">
              <p className="text-xs font-semibold">{broker.name}</p>
              <p className="text-[10px] text-[#DBEAFE] tracking-wide">
                {[broker.creci ? `CRECI ${broker.creci}` : 'Corretor Parceiro', broker.city].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>

          {slides.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white flex items-center justify-center cursor-pointer"
                aria-label={paused ? 'Retomar transição' : 'Pausar transição'}
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white flex items-center justify-center cursor-pointer"
                aria-label="Imóvel anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white flex items-center justify-center cursor-pointer"
                aria-label="Próximo imóvel"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Bottom Editorial Hero Content + Featured Slide Spotlight */}
        <div className="relative z-[4] max-w-[1380px] mx-auto w-full px-5 md:px-10 pb-10 md:pb-14 pt-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 text-white">
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#BFDBFE] mb-3 flex items-center gap-2.5">
                <span className="h-px w-8 bg-[#60A5FA]" />
                {broker.signature || 'Portfólio Imobiliário Exclusivo'}
              </p>
              <h1 className="font-display text-[clamp(2.8rem,6vw,5.2rem)] leading-[0.98] font-medium mb-4">
                {broker.name}
              </h1>
              <p className="text-sm md:text-base text-white/85 max-w-xl leading-relaxed mb-7">
                {broker.bio
                  ? broker.bio.slice(0, 180) + (broker.bio.length > 180 ? '...' : '')
                  : [broker.city, broker.neighborhoods].filter(Boolean).join(' — ') ||
                    'Atendimento personalizado para compra, venda e locação de imóveis de baixo, médio e alto padrão.'}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#portfolio"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#0B3A6E] hover:bg-[#E8F1FA] text-sm font-semibold rounded-full transition-colors"
                >
                  Explorar imóveis
                  <ArrowUpRight className="w-4 h-4" />
                </a>
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-sm font-semibold rounded-full transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Falar no WhatsApp
                  </a>
                )}
              </div>
            </div>

            {/* Active Slide Property Spotlight Glass Card */}
            {activeSlide && (
              <div className="lg:col-span-5 flex lg:justify-end">
                <div className="w-full max-w-md bg-white/95 backdrop-blur-md border border-white/60 rounded-3xl p-5 md:p-6 shadow-[0_24px_60px_-20px_rgba(7,31,60,0.45)]">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="px-3 py-1 bg-[#E8F1FA] text-[#0B3A6E] text-[10px] font-bold tracking-[0.14em] uppercase rounded-full">
                      {activeSlide.badge || 'Em destaque'}
                    </span>
                    {slides.length > 1 && (
                      <span className="text-[11px] font-semibold text-[#64748B] tabular-nums">
                        {String(slideIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-2xl md:text-[26px] leading-tight text-[#0B3A6E] line-clamp-2">
                    {activeSlide.title}
                  </h2>
                  {activeSlide.subtitle && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#64748B]">
                      <MapPin className="w-3.5 h-3.5 text-[#1E6BB8] shrink-0" />
                      <span className="truncate">{activeSlide.subtitle}</span>
                    </p>
                  )}
                  {(activeSlide.price || activeSlide.meta) && (
                    <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                      {activeSlide.price && (
                        <p className="font-display text-2xl font-semibold text-[#0B3A6E] tabular-nums">
                          {activeSlide.price}
                        </p>
                      )}
                      {activeSlide.meta && (
                        <p className="text-xs text-[#64748B] flex items-center gap-1">
                          <Maximize2 className="w-3 h-3 text-[#1E6BB8]" />
                          {activeSlide.meta}
                        </p>
                      )}
                    </div>
                  )}
                  {activeSlide.slug && (
                    <Link
                      to={`/corretor/${broker.slug}/imovel/${activeSlide.slug}`}
                      className="mt-4 w-full h-10 bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-xs font-semibold rounded-full inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      Ver detalhes do imóvel
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  )}

                  {/* Slide indicator progress segments */}
                  {slides.length > 1 && (
                    <div className="mt-4 flex items-center gap-1.5">
                      {slides.map((s, i) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSlideIdx(i)}
                          className="h-1 flex-1 bg-[#D6E6F5] rounded-full overflow-hidden cursor-pointer"
                          aria-label={`Ver slide ${i + 1}: ${s.title}`}
                        >
                          <div
                            key={`${s.id}-${slideIdx}-${paused}`}
                            className={`h-full bg-[#0B3A6E] rounded-full ${
                              i < slideIdx
                                ? 'w-full'
                                : i === slideIdx
                                  ? paused
                                    ? 'w-1/2'
                                    : 'w-full sa-slide-progress-bar'
                                  : 'w-0'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* REAL DATA KPI STRIP */}
      <section className="bg-[#F7F9FC] border-b border-[#D6E6F5]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="font-display text-4xl text-[#0B3A6E] tabular-nums leading-none">{properties.length}</p>
            <p className="text-xs text-[#64748B] mt-1.5">Imóveis ativos</p>
          </div>
          <div>
            <p className="font-display text-4xl text-[#0B3A6E] tabular-nums leading-none">{saleCount}</p>
            <p className="text-xs text-[#64748B] mt-1.5">À venda</p>
          </div>
          <div>
            <p className="font-display text-4xl text-[#0B3A6E] tabular-nums leading-none">{rentCount}</p>
            <p className="text-xs text-[#64748B] mt-1.5">Para locação</p>
          </div>
          <div>
            <p className="font-display text-4xl text-[#0B3A6E] tabular-nums leading-none">{developments.length}</p>
            <p className="text-xs text-[#64748B] mt-1.5">Empreendimentos</p>
          </div>
        </div>
      </section>

      {/* INTERACTIVE PORTFOLIO */}
      <section id="portfolio" className="max-w-[1380px] mx-auto w-full px-5 md:px-10 py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-2">Carteira exclusiva</p>
            <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E]">Imóveis selecionados</h2>
          </div>

          {properties.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar bairro ou título..."
                  className="h-9 pl-9 pr-4 bg-[#F7F9FC] border border-[#D6E6F5] text-xs rounded-full outline-none focus:border-[#0B3A6E] w-48 sm:w-56"
                />
              </div>
              <div className="inline-flex items-center p-1 bg-[#F7F9FC] border border-[#D6E6F5] rounded-full">
                {[
                  { id: 'all' as const, label: 'Todos' },
                  { id: 'venda' as const, label: 'Venda' },
                  { id: 'aluguel' as const, label: 'Aluguel' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPurposeFilter(opt.id)}
                    className={`px-3.5 py-1 text-xs font-semibold rounded-full cursor-pointer ${
                      purposeFilter === opt.id ? 'bg-[#0B3A6E] text-white' : 'text-[#64748B] hover:text-[#0B3A6E]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {propertyTypes.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-8">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full border cursor-pointer ${
                typeFilter === 'all'
                  ? 'bg-[#0B3A6E] border-[#0B3A6E] text-white'
                  : 'bg-white border-[#D6E6F5] text-[#0B3A6E] hover:bg-[#E8F1FA]'
              }`}
            >
              Todos os tipos
            </button>
            {propertyTypes.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-4 py-1.5 text-xs font-semibold rounded-full border cursor-pointer ${
                  typeFilter === t
                    ? 'bg-[#0B3A6E] border-[#0B3A6E] text-white'
                    : 'bg-white border-[#D6E6F5] text-[#0B3A6E] hover:bg-[#E8F1FA]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {properties.length === 0 ? (
          <div className="bg-[#F7F9FC] border border-[#D6E6F5] rounded-3xl p-14 text-center">
            <p className="font-display text-3xl text-[#0B3A6E] mb-2">Portfólio em atualização</p>
            <p className="text-sm text-[#64748B] max-w-md mx-auto">
              Entre em contato diretamente abaixo para consultar opções disponíveis com {broker.name}.
            </p>
          </div>
        ) : filteredProperties.length === 0 ? (
          <div className="bg-[#F7F9FC] border border-[#D6E6F5] rounded-3xl p-12 text-center space-y-3">
            <p className="font-display text-3xl text-[#0B3A6E]">Nenhum imóvel corresponde aos filtros</p>
            <button
              type="button"
              onClick={() => {
                setPurposeFilter('all');
                setTypeFilter('all');
                setSearchTerm('');
              }}
              className="px-6 py-2.5 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full cursor-pointer"
            >
              Mostrar todos os imóveis
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProperties.map((p) => (
              <PropertyCard
                key={p.id}
                property={p}
                showBroker={false}
                variant="premium"
                detailPath={`/corretor/${broker.slug}/imovel/${p.slug}`}
              />
            ))}
          </div>
        )}
      </section>

      {/* DEVELOPMENTS */}
      {developments.length > 0 && (
        <section id="empreendimentos" className="bg-[#F7F9FC] border-y border-[#E2E8F0] py-20">
          <div className="max-w-[1380px] mx-auto px-5 md:px-10">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-2">Lançamentos e obras</p>
            <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E] mb-10">Empreendimentos</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {developments.map((d) => (
                <article
                  key={d.id}
                  className="bg-white border border-[#D6E6F5] rounded-3xl overflow-hidden sa-card-lift group"
                >
                  {d.coverUrl && (
                    <div className="aspect-[16/9] bg-[#E8F1FA] overflow-hidden">
                      <img
                        src={d.coverUrl}
                        alt={d.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>
                  )}
                  <div className="p-7">
                    <span className="inline-block px-3 py-1 bg-[#E8F1FA] text-[#0B3A6E] text-[10px] font-bold tracking-[0.14em] uppercase rounded-full mb-3">
                      {d.workStatus === 'lancamento' ? 'Lançamento' : d.workStatus === 'em_obras' ? 'Em obras' : 'Pronto'} · {d.city}
                    </span>
                    <h3 className="font-display text-3xl text-[#0B3A6E] mb-2">{d.title}</h3>
                    {d.typologies && (
                      <p className="text-sm text-[#1E6BB8] font-medium mb-2 flex items-center gap-1.5">
                        <BedDouble className="w-4 h-4" />
                        {d.typologies}
                      </p>
                    )}
                    {d.description && <p className="text-sm text-[#0F172A]/80 leading-relaxed">{d.description}</p>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* MAGAZINE-STYLE ABOUT THE BROKER */}
      <section id="sobre" className="max-w-[1380px] mx-auto w-full px-5 md:px-10 py-24 border-b border-[#E2E8F0]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 relative">
            <div className="absolute -inset-3 rounded-[2rem] border border-[#D6E6F5] translate-x-2 translate-y-2 pointer-events-none hidden sm:block" />
            <div className="relative aspect-[4/5] rounded-3xl bg-[#E8F1FA] overflow-hidden flex items-center justify-center shadow-[0_24px_60px_-28px_rgba(11,58,110,0.35)]">
              {broker.avatarUrl ? (
                <img
                  src={broker.avatarUrl}
                  alt={broker.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <span className="font-display text-7xl text-[#0B3A6E]">{getInitials(broker.name)}</span>
              )}
              {broker.creci && (
                <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white/95 backdrop-blur-md text-[#0B3A6E] text-[11px] font-bold rounded-full shadow-sm">
                  <Award className="w-3.5 h-3.5 text-[#1E6BB8]" />
                  CRECI {broker.creci}
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#1E6BB8] mb-2">Sobre o especialista</p>
              <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E] leading-tight">{broker.name}</h2>
              {broker.signature && (
                <p className="font-display italic text-2xl text-[#1E6BB8] mt-2">{broker.signature}</p>
              )}
            </div>

            <p className="text-[15px] md:text-base text-[#0F172A]/80 leading-relaxed whitespace-pre-line max-w-2xl">
              {broker.bio || 'Consultor imobiliário parceiro da plataforma SA Imóveis, dedicado a oferecer transparência, curadoria personalizada e atendimento direto.'}
            </p>

            {(broker.city || broker.neighborhoods) && (
              <div className="bg-[#F7F9FC] border border-[#D6E6F5] rounded-2xl p-4 inline-flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#1E6BB8] shrink-0 mt-0.5" />
                <div className="text-xs text-[#0F172A]/80">
                  <p className="font-semibold text-[#0B3A6E]">Regiões de atuação</p>
                  <p>{[broker.city, broker.neighborhoods].filter(Boolean).join(' · ')}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-xs font-semibold rounded-full transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Conversar no WhatsApp
                </a>
              )}
              {broker.publicPhone && (
                <a
                  href={`tel:${broker.publicPhone}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-[#D6E6F5] hover:bg-[#E8F1FA] text-[#0B3A6E] text-xs font-semibold rounded-full"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {broker.publicPhone}
                </a>
              )}
              {igUrl && (
                <a
                  href={igUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-[#D6E6F5] hover:bg-[#E8F1FA] text-[#0B3A6E] text-xs font-semibold rounded-full"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  {broker.instagram}
                </a>
              )}
              {webUrl && (
                <a
                  href={webUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-[#D6E6F5] hover:bg-[#E8F1FA] text-[#0B3A6E] text-xs font-semibold rounded-full"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Website
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* DIRECT CONTACT */}
      <section id="contato" className="max-w-[1380px] mx-auto w-full px-5 md:px-10 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8]">Atendimento direto</p>
            <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E] leading-tight">
              Converse com {broker.name}
            </h2>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Sua mensagem chega diretamente ao painel exclusivo deste corretor, sem intermediários e com proteção LGPD.
            </p>
            {broker.avatarUrl && (
              <div className="pt-2 flex items-center gap-3">
                <img src={broker.avatarUrl} alt={broker.name} referrerPolicy="no-referrer" className="w-12 h-12 rounded-full object-cover border border-[#D6E6F5]" />
                <div className="text-xs">
                  <p className="font-semibold text-[#0B3A6E]">{broker.name}</p>
                  <p className="text-[#64748B]">{broker.creci ? `CRECI ${broker.creci}` : 'Consultor imobiliário'}</p>
                </div>
              </div>
            )}
          </div>
          <div className="lg:col-span-6 lg:col-start-7 bg-[#F7F9FC] border border-[#D6E6F5] rounded-3xl p-6 md:p-10">
            <LeadForm
              brokerId={broker.brokerId}
              source="broker_site"
              submitLabel="Enviar mensagem ao corretor"
            />
          </div>
        </div>
      </section>

      {/* Subtle Powered-by Footer */}
      <footer className="mt-auto bg-[#F7F9FC] border-t border-[#D6E6F5] py-10">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-3">
            {broker.logoUrl && <img src={broker.logoUrl} alt="" referrerPolicy="no-referrer" className="h-6 w-auto object-contain" />}
            <p>
              {broker.name}
              {broker.creci ? ` · CRECI ${broker.creci}` : ''}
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
