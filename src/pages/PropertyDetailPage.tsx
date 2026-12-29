import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, ExternalLink, MessageCircle, Phone } from 'lucide-react';
import { getPublicPropertyBySlug, listPublicProperties } from '../lib/repository';
import { buildWhatsappUrl, formatArea, formatBRL, getInitials } from '../lib/utils';
import { updatePageSEO } from '../lib/seo';
import type { PropertyRecord } from '../types/domain';
import { LeadForm } from '../components/LeadForm';
import { PropertyCard } from '../components/PropertyCard';
import { FinancingSimulator } from '../components/FinancingSimulator';

export function PropertyDetailPage() {
  const { slug = '' } = useParams();
  const [property, setProperty] = useState<PropertyRecord | null>(null);
  const [similar, setSimilar] = useState<PropertyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const p = await getPublicPropertyBySlug(slug);
        if (!active) return;
        setProperty(p);
        if (p) {
          setActiveImage(p.coverUrl || p.galleryUrls?.[0] || '');
          updatePageSEO({
            title: `${p.title} — ${p.brokerName} | SA Imóveis`,
            description: `${p.purpose === 'venda' ? 'Venda' : 'Aluguel'} · ${p.neighborhood}, ${p.city} · ${formatBRL(p.price, p.priceOnRequest)}`,
            image: p.coverUrl,
          });
          const all = await listPublicProperties(40);
          if (!active) return;
          setSimilar(
            all
              .filter(
                (item) =>
                  item.id !== p.id &&
                  (item.brokerId === p.brokerId || item.city.toLowerCase() === p.city.toLowerCase())
              )
              .slice(0, 3)
          );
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
    return (
      <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-16">
        <div className="h-[460px] bg-[#F0F4F8] animate-pulse" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="max-w-[820px] mx-auto px-5 md:px-10 py-28 text-center">
        <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">Indisponível</p>
        <h1 className="font-display text-5xl text-[#0B3A6E] mb-4">Imóvel não encontrado</h1>
        <p className="text-sm text-[#64748B] mb-8">
          Este imóvel pode ter sido ocultado, removido ou ainda não está publicado.
        </p>
        <Link
          to="/imoveis"
          className="inline-flex px-7 py-3 bg-[#0B3A6E] text-white text-sm font-semibold rounded-full hover:bg-[#0A4A8A]"
        >
          Voltar ao catálogo
        </Link>
      </div>
    );
  }

  const gallery = [property.coverUrl, ...(property.galleryUrls || [])].filter(Boolean);
  const waUrl = property.brokerConfirmedWhatsapp
    ? buildWhatsappUrl(
        property.brokerConfirmedWhatsapp,
        `Olá ${property.brokerName}, tenho interesse no imóvel ${property.title} (${property.code}).`
      )
    : null;

  return (
    <div className="bg-white">
      <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-8">
        <Link
          to="/imoveis"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#64748B] hover:text-[#0B3A6E] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar ao catálogo
        </Link>

        {/* Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-[#E2E8F0]">
          <div className="lg:col-span-8">
            <p className="text-[11px] tracking-[0.16em] uppercase text-[#1E6BB8] mb-3 tabular-nums">
              {property.purpose === 'venda' ? 'Venda' : 'Aluguel'} · {property.type} · Cód. {property.code}
            </p>
            <h1 className="font-display text-4xl md:text-6xl leading-[1.03] text-[#0B3A6E] mb-3">
              {property.title}
            </h1>
            <p className="text-base text-[#64748B]">
              {property.neighborhood} · {property.city}
              {property.addressNote ? ` · ${property.addressNote}` : ''}
            </p>
          </div>
          <div className="lg:col-span-4 lg:text-right flex flex-col lg:items-end justify-end">
            <p className="text-xs tracking-[0.14em] uppercase text-[#64748B] mb-1">Valor</p>
            <p className="font-display text-4xl md:text-5xl text-[#0B3A6E] tabular-nums">
              {formatBRL(property.price, property.priceOnRequest)}
            </p>
            {(property.condoFee > 0 || property.iptu > 0) && (
              <p className="text-xs text-[#64748B] mt-2 tabular-nums">
                {[
                  property.condoFee > 0 ? `Cond. ${formatBRL(property.condoFee)}` : '',
                  property.iptu > 0 ? `IPTU ${formatBRL(property.iptu)}` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
        </div>

        {/* Media — Video real first, then gallery */}
        <div className="py-8 space-y-4">
          {property.videoUrl && (
            <div className="bg-[#F0F4F8] border border-[#E2E8F0] overflow-hidden relative">
              <video
                src={property.videoUrl}
                controls
                playsInline
                preload="metadata"
                className="w-full max-h-[620px] object-contain bg-[#0F172A]/5"
              />
              {property.videoDuration && (
                <div className="px-4 py-2 bg-[#F7F9FC] border-t border-[#E2E8F0] text-xs text-[#64748B] tabular-nums">
                  Vídeo real do imóvel · Duração {property.videoDuration}
                </div>
              )}
            </div>
          )}

          {activeImage && (
            <div className="aspect-[16/9] max-h-[620px] w-full bg-[#F0F4F8] overflow-hidden border border-[#E2E8F0]">
              <img
                src={activeImage}
                alt={property.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {gallery.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {gallery.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(url)}
                  className={`w-28 h-20 shrink-0 overflow-hidden border transition-colors cursor-pointer ${
                    activeImage === url ? 'border-[#0B3A6E]' : 'border-[#E2E8F0] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {property.virtualTourUrl && (
            <div>
              <a
                href={property.virtualTourUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#0B3A6E] text-[#0B3A6E] text-sm font-semibold rounded-full hover:bg-[#E8F1FA]"
              >
                Visita virtual
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>

        {/* Details + Broker Card & Lead Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 py-10 border-t border-[#E2E8F0]">
          <div className="lg:col-span-7 space-y-10">
            {/* Specs grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pb-8 border-b border-[#E2E8F0]">
              {[
                { label: 'Área privativa', value: formatArea(property.areaPrivate) },
                { label: 'Área total', value: formatArea(property.areaTotal) },
                { label: 'Dormitórios', value: property.bedrooms > 0 ? String(property.bedrooms) : '' },
                { label: 'Suítes', value: property.suites > 0 ? String(property.suites) : '' },
                { label: 'Banheiros', value: property.bathrooms > 0 ? String(property.bathrooms) : '' },
                { label: 'Vagas', value: property.parkingSpots > 0 ? String(property.parkingSpots) : '' },
              ]
                .filter((s) => s.value)
                .map((s) => (
                  <div key={s.label}>
                    <p className="text-[11px] tracking-[0.14em] uppercase text-[#64748B] mb-1">{s.label}</p>
                    <p className="font-display text-3xl text-[#0B3A6E] tabular-nums">{s.value}</p>
                  </div>
                ))}
            </div>

            {property.description && (
              <div>
                <h2 className="font-display text-3xl text-[#0B3A6E] mb-4">Sobre este imóvel</h2>
                <p className="text-[15px] text-[#0F172A]/85 leading-relaxed whitespace-pre-line">
                  {property.description}
                </p>
              </div>
            )}

            {property.features && property.features.length > 0 && (
              <div>
                <h2 className="font-display text-3xl text-[#0B3A6E] mb-4">Diferenciais</h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm text-[#0F172A]/85">
                  {property.features.map((f) => (
                    <li key={f} className="py-2 border-b border-[#E2E8F0]">
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!property.priceOnRequest && property.price > 0 && property.purpose === 'venda' && (
              <FinancingSimulator initialPrice={property.price} compact />
            )}
          </div>

          {/* Responsible broker & Lead form */}
          <aside className="lg:col-span-5 space-y-6">
            <div className="bg-[#F7F9FC] border border-[#D6E6F5] p-6">
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#1E6BB8] mb-4">
                Corretor responsável
              </p>
              <div className="flex items-center gap-4 mb-5">
                <div className="w-14 h-14 bg-[#E8F1FA] overflow-hidden flex items-center justify-center shrink-0">
                  {property.brokerAvatarUrl ? (
                    <img
                      src={property.brokerAvatarUrl}
                      alt={property.brokerName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-xl text-[#0B3A6E]">
                      {getInitials(property.brokerName)}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-display text-2xl text-[#0B3A6E] truncate">{property.brokerName}</p>
                  {property.brokerCreci && (
                    <p className="text-xs text-[#64748B]">CRECI {property.brokerCreci}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full h-11 inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-sm font-semibold rounded-full transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Conversar no WhatsApp
                  </a>
                )}
                {property.brokerPhone && (
                  <a
                    href={`tel:${property.brokerPhone}`}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 bg-white border border-[#D6E6F5] hover:border-[#0B3A6E] text-[#0B3A6E] text-sm font-semibold rounded-full transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    {property.brokerPhone}
                  </a>
                )}
                <Link
                  to={`/corretor/${property.brokerSlug}`}
                  className="w-full h-11 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#0B3A6E] hover:text-[#1E6BB8]"
                >
                  Ver site completo do corretor
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] p-6">
              <LeadForm
                brokerId={property.brokerId}
                propertyId={property.id}
                propertyTitle={property.title}
                source="property"
                defaultMessage={`Olá, tenho interesse no imóvel ${property.title} (Cód. ${property.code}).`}
                heading="Tenho interesse"
                submitLabel="Enviar ao corretor"
              />
            </div>
          </aside>
        </div>

        {/* Similar */}
        {similar.length > 0 && (
          <section className="py-16 border-t border-[#E2E8F0]">
            <h2 className="font-display text-4xl text-[#0B3A6E] mb-8">Imóveis semelhantes</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {similar.map((item) => (
                <PropertyCard key={item.id} property={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
