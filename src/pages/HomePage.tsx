import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Building2,
  Home,
  KeyRound,
  LandPlot,
  Layers,
  Mail,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  listPublicBrokers,
  listPublicProperties,
  listPublicTestimonials,
} from '../lib/repository';
import {
  buildSupportMailtoUrl,
  buildSupportWhatsappSummaryUrl,
  EDITORIAL_ASSETS,
  formatSupportPhone,
} from '../lib/utils';
import { updatePageSEO } from '../lib/seo';
import {
  PROPERTY_TYPES,
  SUPPORT_EMAIL,
  SUPPORT_WHATSAPP,
  type BrokerPublic,
  type PropertyRecord,
  type TestimonialRecord,
} from '../types/domain';
import { Reveal } from '../components/Reveal';
import { PropertyCard } from '../components/PropertyCard';
import { BrokerCard } from '../components/BrokerCard';
import { LeadForm } from '../components/LeadForm';
import { FinancingSimulator } from '../components/FinancingSimulator';
import { PropertyAlertModal } from '../components/PropertyAlertModal';
import { PlanPricingSection } from '../components/PlanPricingSection';
import { SALogo } from '../components/SALogo';

function renderHeroHeadline(title: string, italicWord: string) {
  if (!italicWord || !title.toLowerCase().includes(italicWord.toLowerCase())) {
    return title;
  }
  const idx = title.toLowerCase().indexOf(italicWord.toLowerCase());
  const before = title.slice(0, idx);
  const match = title.slice(idx, idx + italicWord.length);
  const after = title.slice(idx + italicWord.length);
  return (
    <>
      {before}
      <em className="italic font-normal text-[#93C5FD]">{match}</em>
      {after}
    </>
  );
}

const CATEGORIES = [
  { key: 'Apartamento', label: 'Apartamentos', icon: Building2 },
  { key: 'Casa', label: 'Casas', icon: Home },
  { key: 'Cobertura', label: 'Coberturas', icon: Sparkles },
  { key: 'Casa em Condomínio', label: 'Condomínios', icon: KeyRound },
  { key: 'Terreno', label: 'Terrenos', icon: LandPlot },
  { key: 'Comercial', label: 'Comerciais', icon: Store },
] as const;

const MARQUEE_TERMS = [
  'Baixo, Médio e Alto Padrão',
  'Rede de Corretores Parceiros',
  'Site Individual Automático',
  'Painel Isolado Multi-Tenant',
  'Marca d’Água Transparente',
  'Simulador SAC e PRICE',
  'Assistente Virtual Sofia',
];

export function HomePage() {
  const { platformConfig } = useAuth();
  const navigate = useNavigate();

  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [brokers, setBrokers] = useState<BrokerPublic[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchMode, setSearchMode] = useState<'venda' | 'aluguel' | ''>('venda');
  const [type, setType] = useState('');
  const [city, setCity] = useState('');
  const [q, setQ] = useState('');
  const [audienceTab, setAudienceTab] = useState<'corretor' | 'comprador'>('corretor');
  const [alertOpen, setAlertOpen] = useState(false);

  useEffect(() => {
    updatePageSEO({
      title: platformConfig.seoTitle || 'SA Imóveis — Plataforma Imobiliária Multi-Tenant',
      description: platformConfig.seoDescription || platformConfig.tagline,
    });
  }, [platformConfig.seoTitle, platformConfig.seoDescription, platformConfig.tagline]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [props, brks, tests] = await Promise.all([
          listPublicProperties(40),
          listPublicBrokers(12),
          listPublicTestimonials(),
        ]);
        if (!active) return;
        setProperties(props);
        setBrokers(brks);
        setTestimonials(tests);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const featuredProperties =
    properties.filter((p) => p.featured).length > 0
      ? properties.filter((p) => p.featured).slice(0, 6)
      : properties.slice(0, 6);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchMode) params.set('finalidade', searchMode);
    if (type) params.set('tipo', type);
    if (city.trim()) params.set('cidade', city.trim());
    if (q.trim()) params.set('q', q.trim());
    const qs = params.toString();
    navigate(qs ? `/imoveis?${qs}` : '/imoveis');
  };

  const countByType = (t: string) =>
    properties.filter((p) => p.type.toLowerCase() === t.toLowerCase()).length;

  return (
    <div className="bg-white">
      <PropertyAlertModal open={alertOpen} onClose={() => setAlertOpen(false)} />

      {/* HERO — Modern Match Imóveis-inspired full-bleed backdrop + floating glass Search Console */}
      <section className="relative overflow-hidden bg-[#0B3A6E]">
        <img
          src={EDITORIAL_ASSETS.hero}
          alt="Arquitetura contemporânea clara à beira-mar"
          referrerPolicy="no-referrer"
          className="sa-hero-media absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#07264A]/80 via-[#0B3A6E]/55 to-[#07264A]/78"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-[1360px] mx-auto px-5 md:px-10 pt-16 pb-14 md:pt-24 md:pb-20">
          <div className="max-w-3xl mb-10 md:mb-12">
            <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#DBEAFE] mb-4">
              {platformConfig.platformName || 'SA Imóveis'} · Baixo, Médio e Alto Padrão
            </p>
            <h1 className="font-display text-[clamp(2.7rem,5.2vw,4.75rem)] leading-[1.02] tracking-tight text-white mb-5">
              {renderHeroHeadline(platformConfig.heroTitle, platformConfig.heroItalicWord)}
            </h1>
            <p className="text-[15px] md:text-lg text-white/85 leading-relaxed max-w-2xl">
              {platformConfig.heroSubtitle}
            </p>
          </div>

          {/* Floating Glass Search Console */}
          <div className="sa-search-console border border-white/60 p-4 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div className="inline-flex items-center gap-1 p-1 bg-[#F0F4F8] rounded-full">
                {[
                  { id: 'venda', label: 'Comprar' },
                  { id: 'aluguel', label: 'Alugar' },
                  { id: '', label: 'Todos' },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setSearchMode(opt.id as typeof searchMode)}
                    className={`px-5 py-2 text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                      searchMode === opt.id
                        ? 'bg-[#0B3A6E] text-white'
                        : 'text-[#0F172A]/70 hover:text-[#0B3A6E]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setAlertOpen(true)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B3A6E] hover:text-[#1E6BB8] transition-colors cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                Avise-me quando aparecer
              </button>
            </div>

            <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-4">
                <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#64748B] mb-1.5">
                  Onde você procura?
                </label>
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Bairro, condomínio, código ou corretor"
                  className="w-full h-12 px-4 bg-[#F7F9FC] border border-[#D6E6F5] focus:border-[#0B3A6E] focus:bg-white text-sm text-[#0F172A] outline-none transition-colors"
                />
              </div>

              <div className="lg:col-span-3">
                <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#64748B] mb-1.5">
                  Cidade
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ex.: São Paulo, Curitiba"
                  className="w-full h-12 px-4 bg-[#F7F9FC] border border-[#D6E6F5] focus:border-[#0B3A6E] focus:bg-white text-sm text-[#0F172A] outline-none transition-colors"
                />
              </div>

              <div className="lg:col-span-3">
                <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#64748B] mb-1.5">
                  Tipo de imóvel
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full h-12 px-3.5 bg-[#F7F9FC] border border-[#D6E6F5] focus:border-[#0B3A6E] focus:bg-white text-sm text-[#0F172A] outline-none transition-colors"
                >
                  <option value="">Todos os tipos</option>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <button
                  type="submit"
                  className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-sm font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Search className="w-4 h-4" />
                  Buscar
                </button>
              </div>
            </form>

            {/* Quick action row inside hero console */}
            <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#64748B] mr-1">Padrão:</span>
                {[
                  { label: 'Econômico / Baixo', q: 'max=350000' },
                  { label: 'Médio padrão', q: 'max=900000' },
                  { label: 'Alto padrão', q: 'sort=price_desc' },
                ].map((tier) => (
                  <button
                    key={tier.label}
                    type="button"
                    onClick={() => navigate(`/imoveis?${tier.q}`)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-[#0B3A6E] bg-[#E8F1FA] hover:bg-[#D6E6F5] rounded-full cursor-pointer"
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3A6E] hover:text-[#1E6BB8]"
              >
                {platformConfig.ctaPrimaryLabel || 'Anunciar como corretor'}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live Honest Stats Strip */}
      <div className="bg-[#F7F9FC] border-b border-[#E2E8F0]">
        <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-6 grid grid-cols-2 md:grid-cols-4 gap-6 items-center">
          <div>
            <p className="font-display text-3xl md:text-4xl text-[#0B3A6E] tabular-nums leading-none">
              {loading ? '—' : properties.length}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              {properties.length === 1 ? 'Imóvel publicado' : 'Imóveis publicados'}
            </p>
          </div>
          <div>
            <p className="font-display text-3xl md:text-4xl text-[#0B3A6E] tabular-nums leading-none">
              {loading ? '—' : brokers.length}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              {brokers.length === 1 ? 'Corretor ativo' : 'Corretores ativos'}
            </p>
          </div>
          <div>
            <p className="font-display text-3xl md:text-4xl text-[#1E6BB8] leading-none">100%</p>
            <p className="text-xs text-[#64748B] mt-1">Painéis isolados por corretor</p>
          </div>
          <div className="flex md:justify-end">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#D6E6F5] hover:border-[#0B3A6E] text-[#0B3A6E] text-xs font-semibold rounded-full transition-colors whitespace-nowrap"
            >
              Criar meu site individual
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Category Explorer Tiles (Match Imóveis structural rhythm) */}
      <section className="max-w-[1360px] mx-auto px-5 md:px-10 py-16 md:py-24">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-2">
                Explore por categoria
              </p>
              <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E]">
                Encontre o perfil ideal
              </h2>
            </div>
            <Link to="/imoveis" className="editorial-link text-sm font-semibold text-[#0B3A6E] whitespace-nowrap">
              Ver catálogo completo →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const cnt = countByType(cat.key);
              return (
                <Link
                  key={cat.key}
                  to={`/imoveis?tipo=${encodeURIComponent(cat.key)}`}
                  className="sa-card-lift group bg-white border border-[#E2E8F0] hover:border-[#0B3A6E]/45 p-5 flex flex-col justify-between min-h-[140px]"
                >
                  <div className="w-10 h-10 bg-[#E8F1FA] group-hover:bg-[#0B3A6E] text-[#0B3A6E] group-hover:text-white flex items-center justify-center transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="mt-5">
                    <p className="font-semibold text-sm text-[#0F172A] group-hover:text-[#0B3A6E] transition-colors">
                      {cat.label}
                    </p>
                    <p className="text-xs text-[#64748B] tabular-nums mt-0.5">
                      {cnt === 0 ? 'Em formação' : `${cnt} ${cnt === 1 ? 'imóvel' : 'imóveis'}`}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </Reveal>
      </section>

      {/* Subtle Editorial Marquee */}
      <div className="border-y border-[#E2E8F0] overflow-hidden bg-[#F7F9FC] py-3.5">
        <div className="sa-marquee-track">
          {[...MARQUEE_TERMS, ...MARQUEE_TERMS].map((term, i) => (
            <span
              key={i}
              className="text-[11px] tracking-[0.18em] uppercase text-[#0B3A6E]/75 px-8 whitespace-nowrap"
            >
              {term}
              <span className="ml-8 text-[#D6E6F5]" aria-hidden="true">·</span>
            </span>
          ))}
        </div>
      </div>

      {/* FEATURED PROPERTIES */}
      <section className="max-w-[1360px] mx-auto px-5 md:px-10 py-20 md:py-24">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-2">
                Vitrine da rede
              </p>
              <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E]">
                Destaques publicados
              </h2>
            </div>
            <Link to="/imoveis" className="editorial-link text-sm font-semibold text-[#0B3A6E] whitespace-nowrap">
              Explorar todos →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-[380px] bg-[#F0F4F8] animate-pulse border border-[#E2E8F0]" />
              ))}
            </div>
          ) : featuredProperties.length === 0 ? (
            <div className="bg-[#F7F9FC] border border-[#D6E6F5] p-8 md:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">
                  Catálogo em formação
                </p>
                <h3 className="font-display text-3xl md:text-4xl text-[#0B3A6E] mb-3">
                  Seja um dos primeiros corretores a publicar na SA Imóveis
                </h3>
                <p className="text-sm text-[#64748B] max-w-xl leading-relaxed">
                  Não exibimos imóveis fictícios. Cada imóvel publicado no painel aparece automaticamente aqui e no site individual exclusivo do corretor responsável.
                </p>
              </div>
              <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-sm font-semibold rounded-full transition-colors whitespace-nowrap"
                >
                  Publicar primeiro imóvel
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setAlertOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-white border border-[#D6E6F5] hover:border-[#0B3A6E] text-[#0B3A6E] text-sm font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Bell className="w-4 h-4" />
                  Ativar alerta
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProperties.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          )}
        </Reveal>
      </section>

      {/* DUAL-AUDIENCE HUB (Inspired by Match Imóveis: Corretores vs Compradores) */}
      <section id="como-funciona" className="bg-[#F7F9FC] border-y border-[#E2E8F0] py-20 md:py-28">
        <div className="max-w-[1360px] mx-auto px-5 md:px-10">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-2">
                  Experiência integrada
                </p>
                <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E] max-w-2xl leading-[1.05]">
                  Uma única plataforma para <em className="italic font-normal text-[#1E6BB8]">corretores</em> e compradores
                </h2>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#D6E6F5] rounded-full self-start md:self-auto">
                <button
                  type="button"
                  onClick={() => setAudienceTab('corretor')}
                  className={`px-5 py-2 text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                    audienceTab === 'corretor' ? 'bg-[#0B3A6E] text-white' : 'text-[#64748B] hover:text-[#0B3A6E]'
                  }`}
                >
                  Para Corretores
                </button>
                <button
                  type="button"
                  onClick={() => setAudienceTab('comprador')}
                  className={`px-5 py-2 text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                    audienceTab === 'comprador' ? 'bg-[#0B3A6E] text-white' : 'text-[#64748B] hover:text-[#0B3A6E]'
                  }`}
                >
                  Para Quem Busca
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-6 divide-y divide-[#D6E6F5] border-y border-[#D6E6F5] flex flex-col justify-between">
                {(audienceTab === 'corretor'
                  ? [
                      {
                        num: '01',
                        title: 'Painel isolado e seguro',
                        desc: 'Cada corretor gerencia apenas seus imóveis, empreendimentos, landing pages e leads — com isolamento real no banco.',
                      },
                      {
                        num: '02',
                        title: 'Site individual automático',
                        desc: 'Ao se cadastrar, seu endereço /corretor/seu-slug nasce pronto com a mesma qualidade visual da plataforma.',
                      },
                      {
                        num: '03',
                        title: 'Marca d’água transparente via Canvas',
                        desc: 'Envie sua logo PNG/WebP transparente, ajuste posição e opacidade e preserve sempre a imagem original.',
                      },
                    ]
                  : [
                      {
                        num: '01',
                        title: 'Busca objetiva e filtros reais',
                        desc: 'Filtre por venda ou aluguel, cidade, tipo, metragem, dormitórios, valor ou corretor parceiro.',
                      },
                      {
                        num: '02',
                        title: 'Contato direto com quem conhece o imóvel',
                        desc: 'Cada ficha mostra nome, CRECI, portfólio completo e WhatsApp somente quando confirmado pelo corretor.',
                      },
                      {
                        num: '03',
                        title: 'Alerta “Avise-me quando aparecer”',
                        desc: 'Registre o perfil que procura com consentimento LGPD para receber retorno quando entrar um imóvel compatível.',
                      },
                    ]
                ).map((item) => (
                  <div key={item.num} className="py-7 flex items-start gap-6">
                    <span className="font-display text-4xl text-[#1E6BB8] tabular-nums leading-none shrink-0">
                      {item.num}
                    </span>
                    <div>
                      <h3 className="font-display text-2xl md:text-3xl text-[#0F172A] mb-1.5">{item.title}</h3>
                      <p className="text-sm text-[#64748B] leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}

                <div className="py-6">
                  {audienceTab === 'corretor' ? (
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-sm font-semibold rounded-full transition-colors"
                    >
                      Quero publicar meus imóveis
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAlertOpen(true)}
                      className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-sm font-semibold rounded-full transition-colors cursor-pointer"
                    >
                      <Bell className="w-4 h-4" />
                      Criar alerta personalizado
                    </button>
                  )}
                </div>
              </div>

              {/* Clean architectural preview mockup frame */}
              <div className="lg:col-span-6 bg-white border border-[#D6E6F5] p-5 flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E2E8F0] text-[11px] text-[#64748B]">
                  <span className="inline-flex items-center gap-2 font-medium text-[#0B3A6E]">
                    <Layers className="w-3.5 h-3.5 text-[#1E6BB8]" />
                    {audienceTab === 'corretor'
                      ? 'Prévia estrutural do site individual'
                      : 'Experiência limpa para compradores'}
                  </span>
                  <span className="truncate">/corretor/seu-nome</span>
                </div>
                <div className="relative flex-1 min-h-[280px] overflow-hidden bg-[#E8F1FA]">
                  <img
                    src={audienceTab === 'corretor' ? EDITORIAL_ASSETS.living : EDITORIAL_ASSETS.courtyard}
                    alt="Interior contemporâneo claro da SA Imóveis"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-x-4 bottom-4 bg-white/95 backdrop-blur-sm border border-[#D6E6F5] p-4 flex items-center justify-between gap-4">
                    <SALogo variant="horizontal" size="sm" />
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0B3A6E]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#1E6BB8]" />
                      Ambiente isolado
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* PLANS & PRICING */}
      <PlanPricingSection />

      {/* FINANCING SIMULATOR (Match Imóveis signature feature) */}
      <section id="simulador" className="max-w-[1360px] mx-auto px-5 md:px-10 py-20 md:py-28">
        <Reveal>
          <div className="mb-10 max-w-2xl">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-2">
              Planejamento financeiro
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E]">
              Simule seu financiamento em segundos
            </h2>
          </div>
          <FinancingSimulator />
        </Reveal>
      </section>

      {/* ACTIVE BROKERS */}
      <section className="bg-[#F7F9FC] border-y border-[#E2E8F0] py-20 md:py-24">
        <div className="max-w-[1360px] mx-auto px-5 md:px-10">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-2">
                  Especialistas da rede
                </p>
                <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E]">
                  Corretores ativos
                </h2>
              </div>
              <Link to="/corretores" className="editorial-link text-sm font-semibold text-[#0B3A6E] whitespace-nowrap">
                Ver diretório →
              </Link>
            </div>

            {brokers.length === 0 ? (
              <div className="bg-white border border-[#D6E6F5] p-10 md:p-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h3 className="font-display text-3xl text-[#0B3A6E] mb-2">
                    Espaço reservado para os primeiros corretores parceiros
                  </h3>
                  <p className="text-sm text-[#64748B] max-w-xl leading-relaxed">
                    Cadastre-se gratuitamente para ativar seu painel isolado e receber automaticamente sua página pública personalizada.
                  </p>
                </div>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0"
                >
                  Quero ser corretor parceiro
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {brokers.map((b) => (
                  <BrokerCard key={b.brokerId} broker={b} />
                ))}
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* TESTIMONIALS (only when published by Super-Admin) */}
      {testimonials.length > 0 && (
        <section className="max-w-[1360px] mx-auto px-5 md:px-10 py-20 border-b border-[#E2E8F0]">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">Relatos reais</p>
          <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E] mb-12">Quem publica na plataforma</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {testimonials.map((t) => (
              <blockquote key={t.id} className="pt-6 border-t border-[#D6E6F5]">
                <p className="font-display text-2xl leading-snug text-[#0F172A] mb-5">“{t.quote}”</p>
                <footer className="text-xs text-[#64748B]">
                  <strong className="text-[#0B3A6E] font-semibold">{t.authorName}</strong>
                  {t.role ? ` · ${t.role}` : ''}
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      {/* INSTITUTIONAL CONTACT */}
      <section id="contato" className="max-w-[1360px] mx-auto px-5 md:px-10 py-20 md:py-28">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-6">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">
                Atendimento institucional
              </p>
              <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E] leading-[1.06] mb-5">
                Fale com a equipe <em className="italic font-normal text-[#1E6BB8]">SA Imóveis</em>
              </h2>
              <p className="text-sm text-[#64748B] leading-relaxed mb-5 max-w-md">
                Dúvidas sobre parceria, publicação de portfólio ou suporte institucional. Retornamos pelos dados informados ou direto pelo WhatsApp.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 mb-8">
                <a
                  href={buildSupportWhatsappSummaryUrl(
                    platformConfig.whatsapp || SUPPORT_WHATSAPP,
                    {
                      origin: 'Página inicial (Seção Contato)',
                      subject: 'Atendimento / Suporte',
                      message: `Olá! Vim pela página inicial da ${platformConfig.platformName || 'SA Imóveis'} e preciso de atendimento.`,
                    },
                    platformConfig.platformName || 'SA Imóveis'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-xs font-semibold rounded-full transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  {formatSupportPhone(platformConfig.whatsapp || SUPPORT_WHATSAPP)}
                </a>
                <a
                  href={buildSupportMailtoUrl(
                    platformConfig.email || SUPPORT_EMAIL,
                    `Suporte — ${platformConfig.platformName || 'SA Imóveis'}`
                  )}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#F7F9FC] border border-[#D6E6F5] hover:bg-[#E8F1FA] text-[#0B3A6E] text-xs font-semibold rounded-full transition-colors break-all"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  {platformConfig.email || SUPPORT_EMAIL}
                </a>
              </div>
              <div className="aspect-[4/3] bg-[#E8F1FA] rounded-3xl overflow-hidden">
                <img
                  src={EDITORIAL_ASSETS.terrace}
                  alt="Terraço claro com vista para o mar"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
            </div>

            <div className="lg:col-span-5 lg:col-start-8 bg-[#F7F9FC] border border-[#D6E6F5] rounded-3xl p-6 md:p-10">
              <LeadForm
                brokerId="platform"
                source="platform"
                heading="Envie uma mensagem"
                submitLabel="Registrar e preparar resumo"
              />
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
