import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Globe, Instagram, MessageCircle, Phone } from 'lucide-react';
import {
  getPublicBrokerBySlug,
  listPublicDevelopmentsByBroker,
  listPublicPropertiesByBroker,
} from '../lib/repository';
import { buildWhatsappUrl, EDITORIAL_ASSETS, getInitials } from '../lib/utils';
import { updatePageSEO } from '../lib/seo';
import type { BrokerPublic, DevelopmentRecord, PropertyRecord } from '../types/domain';
import { PropertyCard } from '../components/PropertyCard';
import { LeadForm } from '../components/LeadForm';

export function BrokerSitePage() {
  const { slug = '' } = useParams();
  const [broker, setBroker] = useState<BrokerPublic | null>(null);
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [developments, setDevelopments] = useState<DevelopmentRecord[]>([]);
  const [loading, setLoading] = useState(true);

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

  if (loading) {
    return <div className="min-h-screen bg-white p-10"><div className="h-[460px] bg-[#F0F4F8] animate-pulse" /></div>;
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
    ? buildWhatsappUrl(broker.confirmedWhatsapp, `Olá ${broker.name}, visitei seu portfólio na SA Imóveis.`)
    : null;

  return (
    <div className="bg-white min-h-screen flex flex-col">
      {/* Individual Broker Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#D6E6F5]">
        <div className="max-w-[1360px] mx-auto h-16 px-5 md:px-10 flex items-center justify-between gap-6">
          <Link to={`/corretor/${broker.slug}`} className="flex items-center gap-3 min-w-0">
            {broker.logoUrl ? (
              <img src={broker.logoUrl} alt={broker.name} referrerPolicy="no-referrer" className="h-8 w-auto object-contain" />
            ) : (
              <span className="font-display text-2xl text-[#0B3A6E] truncate">{broker.name}</span>
            )}
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#0F172A]/75">
            <a href="#portfolio" className="editorial-link hover:text-[#0B3A6E]">Portfólio</a>
            {developments.length > 0 && (
              <a href="#empreendimentos" className="editorial-link hover:text-[#0B3A6E]">Empreendimentos</a>
            )}
            <a href="#sobre" className="editorial-link hover:text-[#0B3A6E]">Sobre</a>
            <a href="#contato" className="editorial-link hover:text-[#0B3A6E]">Contato</a>
          </nav>
          <a
            href="#contato"
            className="px-5 py-2 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full hover:bg-[#0A4A8A] whitespace-nowrap shrink-0"
          >
            Falar com corretor
          </a>
        </div>
      </header>

      {/* Hero Individual */}
      <section className="border-b border-[#E2E8F0]">
        <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 px-5 md:px-10 py-14 lg:py-24 flex flex-col justify-between">
            <div>
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-4">
                {[broker.creci ? `CRECI ${broker.creci}` : 'Consultoria Imobiliária', broker.city].filter(Boolean).join(' · ')}
              </p>
              <h1 className="font-display text-[clamp(2.8rem,4.8vw,4.5rem)] leading-[1.01] text-[#0B3A6E] mb-5">
                {broker.name}
              </h1>
              {broker.signature && (
                <p className="font-display italic text-2xl text-[#1E6BB8] mb-5">{broker.signature}</p>
              )}
              {broker.neighborhoods && (
                <p className="text-sm text-[#64748B] mb-8">Atuação: {broker.neighborhoods}</p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-sm font-semibold rounded-full transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </a>
                )}
                <a
                  href="#portfolio"
                  className="inline-flex items-center px-6 py-3 border border-[#D6E6F5] hover:border-[#0B3A6E] text-[#0B3A6E] text-sm font-semibold rounded-full transition-colors"
                >
                  Ver portfólio
                </a>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-[#E2E8F0] flex items-center gap-6">
              <div>
                <p className="font-display text-3xl text-[#0B3A6E] tabular-nums">{properties.length}</p>
                <p className="text-xs text-[#64748B]">Imóveis ativos</p>
              </div>
              {developments.length > 0 && (
                <div>
                  <p className="font-display text-3xl text-[#0B3A6E] tabular-nums">{developments.length}</p>
                  <p className="text-xs text-[#64748B]">Empreendimentos</p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[300px] lg:min-h-[540px] bg-[#E8F1FA] overflow-hidden">
            {broker.heroVideoUrl ? (
              <video
                src={broker.heroVideoUrl}
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={broker.heroUrl || EDITORIAL_ASSETS.courtyard}
                alt={broker.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}
          </div>
        </div>
      </section>

      {/* Portfolio */}
      <section id="portfolio" className="max-w-[1360px] mx-auto w-full px-5 md:px-10 py-20">
        <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">Seleção exclusiva</p>
        <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E] mb-10">Imóveis disponíveis</h2>

        {properties.length === 0 ? (
          <div className="bg-[#F7F9FC] border border-[#D6E6F5] p-12 text-center">
            <p className="font-display text-3xl text-[#0B3A6E] mb-2">Portfólio em atualização</p>
            <p className="text-sm text-[#64748B]">
              Entre em contato diretamente abaixo para consultar opções disponíveis com {broker.name}.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.map((p) => (
              <PropertyCard key={p.id} property={p} showBroker={false} />
            ))}
          </div>
        )}
      </section>

      {/* Developments */}
      {developments.length > 0 && (
        <section id="empreendimentos" className="bg-[#F7F9FC] border-y border-[#E2E8F0] py-20">
          <div className="max-w-[1360px] mx-auto px-5 md:px-10">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">Lançamentos e obras</p>
            <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E] mb-10">Empreendimentos</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {developments.map((d) => (
                <article key={d.id} className="bg-white border border-[#E2E8F0] overflow-hidden">
                  {d.coverUrl && (
                    <div className="aspect-[16/9] bg-[#F0F4F8]">
                      <img src={d.coverUrl} alt={d.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-6">
                    <p className="text-[11px] tracking-[0.14em] uppercase text-[#1E6BB8] mb-2">
                      {d.workStatus === 'lancamento' ? 'Lançamento' : d.workStatus === 'em_obras' ? 'Em obras' : 'Pronto'} · {d.city}
                    </p>
                    <h3 className="font-display text-3xl text-[#0B3A6E] mb-2">{d.title}</h3>
                    {d.typologies && <p className="text-sm text-[#64748B] mb-2">{d.typologies}</p>}
                    {d.description && <p className="text-sm text-[#0F172A]/80 leading-relaxed">{d.description}</p>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* About */}
      <section id="sobre" className="max-w-[1360px] mx-auto w-full px-5 md:px-10 py-20 border-b border-[#E2E8F0]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          <div className="md:col-span-4">
            <div className="aspect-square max-w-[260px] bg-[#E8F1FA] overflow-hidden flex items-center justify-center">
              {broker.avatarUrl ? (
                <img src={broker.avatarUrl} alt={broker.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <span className="font-display text-6xl text-[#0B3A6E]">{getInitials(broker.name)}</span>
              )}
            </div>
          </div>
          <div className="md:col-span-8">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">Sobre o profissional</p>
            <h2 className="font-display text-4xl text-[#0B3A6E] mb-5">{broker.name}</h2>
            <p className="text-[15px] text-[#0F172A]/80 leading-relaxed whitespace-pre-line mb-6 max-w-2xl">
              {broker.bio || 'Consultor imobiliário parceiro da plataforma SA Imóveis.'}
            </p>
            <div className="flex flex-wrap gap-5 text-sm text-[#0B3A6E]">
              {broker.publicPhone && (
                <a href={`tel:${broker.publicPhone}`} className="inline-flex items-center gap-1.5 hover:underline">
                  <Phone className="w-4 h-4" />
                  {broker.publicPhone}
                </a>
              )}
              {broker.instagram && (
                <a
                  href={broker.instagram.startsWith('http') ? broker.instagram : `https://instagram.com/${broker.instagram.replace('@', '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:underline"
                >
                  <Instagram className="w-4 h-4" />
                  {broker.instagram}
                </a>
              )}
              {broker.website && (
                <a
                  href={broker.website.startsWith('http') ? broker.website : `https://${broker.website}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:underline"
                >
                  <Globe className="w-4 h-4" />
                  Website
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contato" className="max-w-[1360px] mx-auto w-full px-5 md:px-10 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">Atendimento direto</p>
            <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E] mb-4">Converse com {broker.name}</h2>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Sua mensagem chega diretamente ao painel exclusivo deste corretor, sem intermediários.
            </p>
          </div>
          <div className="lg:col-span-6 lg:col-start-7 bg-[#F7F9FC] border border-[#D6E6F5] p-6 md:p-10">
            <LeadForm
              brokerId={broker.brokerId}
              source="broker_site"
              submitLabel="Enviar mensagem"
            />
          </div>
        </div>
      </section>

      {/* Discreet Powered-by Footer */}
      <footer className="mt-auto bg-[#F7F9FC] border-t border-[#D6E6F5] py-10">
        <div className="max-w-[1360px] mx-auto px-5 md:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <p>
            {broker.name}
            {broker.creci ? ` · CRECI ${broker.creci}` : ''}
          </p>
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
