import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getPublicLandingPageBySlug } from '../lib/repository';
import { updatePageSEO } from '../lib/seo';
import type { LandingPageRecord } from '../types/domain';
import { LeadForm } from '../components/LeadForm';

export function LandingPageView() {
  const { slug = '' } = useParams();
  const [lp, setLp] = useState<LandingPageRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getPublicLandingPageBySlug(slug);
        if (!active) return;
        setLp(res);
        if (res) {
          updatePageSEO({
            title: `${res.headline} — SA Imóveis`,
            description: res.subheadline,
            image: res.coverUrl,
          });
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
    return <div className="min-h-screen bg-white p-10"><div className="h-[420px] bg-[#F0F4F8] animate-pulse" /></div>;
  }

  if (!lp) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] flex flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-5xl text-[#0B3A6E] mb-4">Oferta não encontrada</h1>
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B3A6E] underline">
          <ArrowLeft className="w-4 h-4" />
          Voltar para SA Imóveis
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-[1200px] mx-auto px-5 md:px-10 py-14 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7">
          <Link to={`/corretor/${lp.brokerSlug}`} className="text-xs tracking-[0.16em] uppercase text-[#1E6BB8] mb-4 inline-block">
            {lp.brokerName} · SA Imóveis
          </Link>
          <h1 className="font-display text-5xl md:text-6xl text-[#0B3A6E] leading-[1.03] mb-5">{lp.headline}</h1>
          {lp.subheadline && <p className="text-base text-[#64748B] leading-relaxed mb-8">{lp.subheadline}</p>}
          {lp.coverUrl && (
            <div className="aspect-[16/10] bg-[#F0F4F8] overflow-hidden border border-[#E2E8F0]">
              <img src={lp.coverUrl} alt={lp.headline} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
        <div className="lg:col-span-5 bg-[#F7F9FC] border border-[#D6E6F5] p-6 md:p-8">
          <LeadForm
            brokerId={lp.ownerUid}
            propertyId={lp.propertyId}
            propertyTitle={lp.headline}
            source="landing_page"
            submitLabel={lp.ctaText || 'Solicitar atendimento'}
            heading="Receber apresentação"
          />
        </div>
      </div>
    </div>
  );
}
