import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { BrokerPublic } from '../types/domain';
import { getInitials } from '../lib/utils';

export function BrokerCard({ broker }: { broker: BrokerPublic }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Link
      to={`/corretor/${broker.slug}`}
      className="sa-card-lift group flex flex-col bg-white border border-[#E2E8F0] hover:border-[#0B3A6E]/40 p-6"
    >
      <div className="flex items-start gap-4 mb-5">
        <div className="w-16 h-16 shrink-0 bg-[#E8F1FA] overflow-hidden flex items-center justify-center">
          {broker.avatarUrl && !imgFailed ? (
            <img
              src={broker.avatarUrl}
              alt={broker.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <span className="font-display text-2xl text-[#0B3A6E]">{getInitials(broker.name)}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-2xl text-[#0F172A] group-hover:text-[#0B3A6E] transition-colors truncate">
            {broker.name}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5 truncate">
            {[broker.creci ? `CRECI ${broker.creci}` : '', broker.city].filter(Boolean).join(' · ') || 'Corretor parceiro SA Imóveis'}
          </p>
        </div>
      </div>

      {broker.bio && (
        <p className="text-sm text-[#64748B] line-clamp-2 leading-relaxed mb-5">{broker.bio}</p>
      )}

      <div className="mt-auto pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
        <span className="text-[#64748B] tabular-nums">
          {broker.publishedCount} {broker.publishedCount === 1 ? 'imóvel publicado' : 'imóveis publicados'}
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-[#0B3A6E] group-hover:text-[#1E6BB8]">
          Ver portfólio
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}
