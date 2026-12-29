import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Crown,
  MessageCircle,
  Minus,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  BROKER_PLAN_LIST,
  MAX_PLAN_MONTHS,
  MIN_PLAN_MONTHS,
  SUPPORT_WHATSAPP,
  type BrokerPlanId,
} from '../types/domain';
import {
  buildSupportWhatsappSummaryUrl,
  calcPlanTotal,
  formatBRLExact,
} from '../lib/utils';

const QUICK_MONTHS = [1, 3, 6, 12];

export function PlanPricingSection() {
  const { user, broker, platformConfig } = useAuth();
  const [months, setMonths] = useState(1);

  const clampMonths = (val: number) =>
    Math.max(MIN_PLAN_MONTHS, Math.min(MAX_PLAN_MONTHS, Math.round(val)));

  const buildPlanLink = (planId: BrokerPlanId, planFixedMonths?: number) => {
    const targetMonths = planFixedMonths ?? months;
    const qs = new URLSearchParams({ plano: planId, meses: String(targetMonths) }).toString();
    if (user && broker) return `/planos?${qs}`;
    return `/login?modo=cadastro&${qs}`;
  };

  return (
    <section
      id="planos"
      className="bg-white border-b border-[#E2E8F0] py-20 md:py-28 scroll-mt-16"
    >
      <div className="max-w-[1360px] mx-auto px-5 md:px-10">
        {/* Heading */}
        <div className="max-w-3xl mx-auto text-center mb-12">
          <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#1E6BB8] mb-3">
            Planos para corretores
          </p>
          <h2 className="font-display text-4xl md:text-5xl text-[#0B3A6E] leading-[1.06] mb-4">
            Escolha o plano ideal para o seu{' '}
            <em className="italic font-normal text-[#1E6BB8]">crescimento</em>
          </h2>
          <p className="text-sm md:text-base text-[#64748B] leading-relaxed">
            Contrate planos mensais flexíveis de <strong>1 a 12 meses</strong> ou garanta o{' '}
            <strong>Plano Anual Completo (Site + CRM por 1 ano por R$ 999,00)</strong> com economia imediata e liberação pelo WhatsApp.
          </p>
        </div>

        {/* Interactive Months Selector (applies to flexible monthly plans) */}
        <div className="max-w-2xl mx-auto mb-12 bg-[#F7F9FC] border border-[#D6E6F5] rounded-3xl p-5 md:p-6 shadow-[0_10px_30px_-20px_rgba(11,58,110,0.18)]">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-[#E8F1FA] text-[#0B3A6E] flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#0B3A6E]">
                  Simulador para planos mensais
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Ajuste de 1 a 12 meses (o Plano Anual já inclui 12 meses fechados)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMonths((m) => clampMonths(m - 1))}
                disabled={months <= MIN_PLAN_MONTHS}
                className="w-9 h-9 rounded-full bg-white border border-[#D6E6F5] hover:border-[#0B3A6E] disabled:opacity-40 text-[#0B3A6E] flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Diminuir meses"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="min-w-[88px] text-center font-display text-2xl font-semibold text-[#0B3A6E] tabular-nums">
                {months} {months === 1 ? 'mês' : 'meses'}
              </span>
              <button
                type="button"
                onClick={() => setMonths((m) => clampMonths(m + 1))}
                disabled={months >= MAX_PLAN_MONTHS}
                className="w-9 h-9 rounded-full bg-white border border-[#D6E6F5] hover:border-[#0B3A6E] disabled:opacity-40 text-[#0B3A6E] flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Aumentar meses"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <input
            type="range"
            min={MIN_PLAN_MONTHS}
            max={MAX_PLAN_MONTHS}
            step={1}
            value={months}
            onChange={(e) => setMonths(clampMonths(Number(e.target.value)))}
            className="w-full accent-[#0B3A6E] cursor-pointer mb-3.5"
            aria-label="Selecionar quantidade de meses"
          />

          <div className="flex flex-wrap items-center justify-center gap-2">
            {QUICK_MONTHS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setMonths(q)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  months === q
                    ? 'bg-[#0B3A6E] border-[#0B3A6E] text-white'
                    : 'bg-white border-[#D6E6F5] text-[#0B3A6E] hover:bg-[#E8F1FA]'
                }`}
              >
                {q} {q === 1 ? 'mês' : 'meses'}
              </button>
            ))}
          </div>
        </div>

        {/* 3 Plan Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-6xl mx-auto items-stretch">
          {BROKER_PLAN_LIST.map((plan) => {
            const isAnnual = Boolean(plan.fixedMonths && plan.annualPrice);
            const effectiveMonths = plan.fixedMonths ?? months;
            const total = calcPlanTotal(plan.id, effectiveMonths);
            const waDuvidaUrl = buildSupportWhatsappSummaryUrl(
              platformConfig.whatsapp || SUPPORT_WHATSAPP,
              {
                origin: 'Página inicial — Seção Planos',
                subject: `Dúvida sobre ${plan.name} (${effectiveMonths} ${effectiveMonths === 1 ? 'mês' : 'meses'})`,
                extra: [
                  `*Plano consultado:* ${plan.name}`,
                  isAnnual
                    ? `*Valor anual (12 meses):* ${formatBRLExact(total)} (equivale a ${formatBRLExact(plan.monthlyPrice)}/mês)`
                    : `*Mensalidade:* ${formatBRLExact(plan.monthlyPrice)}/mês`,
                  `*Período:* ${effectiveMonths} ${effectiveMonths === 1 ? 'mês' : 'meses'}`,
                  `*Total calculado:* ${formatBRLExact(total)}`,
                ],
                message: isAnnual
                  ? `Olá! Tenho interesse no ${plan.name} por 1 ano completo (${formatBRLExact(total)}). Gostaria de mais informações.`
                  : `Olá! Gostaria de tirar uma dúvida sobre o ${plan.name} por ${effectiveMonths} ${effectiveMonths === 1 ? 'mês' : 'meses'}.`,
              },
              platformConfig.platformName || 'SA Imóveis'
            );

            return (
              <article
                key={plan.id}
                className={`relative rounded-3xl p-7 md:p-8 flex flex-col transition-all duration-300 ${
                  isAnnual
                    ? 'bg-gradient-to-b from-[#0B3A6E] via-[#093260] to-[#062346] text-white border border-[#1E6BB8]/60 shadow-[0_28px_64px_-24px_rgba(11,58,110,0.52)]'
                    : plan.includesCrm
                      ? 'bg-[#F4F8FC] text-[#0F172A] border border-[#BFD8F2] shadow-[0_14px_38px_-24px_rgba(11,58,110,0.22)] hover:border-[#0B3A6E]/50'
                      : 'bg-white text-[#0F172A] border border-[#D6E6F5] shadow-[0_14px_38px_-24px_rgba(11,58,110,0.16)] hover:border-[#0B3A6E]/40'
                }`}
              >
                {/* Clean typographic kicker (no noisy stacked capsules) */}
                <div className="flex items-center justify-between gap-3 mb-4 text-[11px] font-semibold">
                  <span
                    className={`inline-flex items-center gap-1.5 tracking-[0.12em] uppercase ${
                      isAnnual ? 'text-[#93C5FD]' : 'text-[#1E6BB8]'
                    }`}
                  >
                    {isAnnual && <Crown className="w-3.5 h-3.5 text-[#FDE68A]" />}
                    {plan.badge}
                  </span>
                  <span className={isAnnual ? 'text-white/75' : 'text-[#64748B]'}>
                    {isAnnual ? '12 meses fechados' : plan.includesCrm ? 'Site + Leads CRM' : 'Somente Site'}
                  </span>
                </div>

                <h3
                  className={`font-display text-3xl leading-tight mb-2 ${
                    isAnnual ? 'text-white' : 'text-[#0B3A6E]'
                  }`}
                >
                  {isAnnual ? 'Anual Completo' : plan.shortName}
                </h3>
                {isAnnual && (
                  <p className="text-xs font-semibold text-[#BFDBFE] mb-2">
                    Tudo incluído: Site Individual + CRM por 1 ano
                  </p>
                )}
                <p
                  className={`text-sm leading-relaxed mb-6 ${
                    isAnnual ? 'text-white/80' : 'text-[#64748B]'
                  }`}
                >
                  {plan.tagline}
                </p>

                {/* Price Block */}
                <div
                  className={`rounded-2xl p-5 mb-6 ${
                    isAnnual
                      ? 'bg-white/10 border border-white/15'
                      : 'bg-white border border-[#DCE6F2]'
                  }`}
                >
                  {isAnnual && plan.compareAtPrice ? (
                    <>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#BFDBFE] mb-1.5 tabular-nums">
                        <span className="line-through opacity-80">
                          De {formatBRLExact(plan.compareAtPrice)}
                        </span>
                        <span className="font-semibold text-[#FDE68A]">
                          Economize {formatBRLExact(plan.compareAtPrice - total)}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-5xl font-semibold tabular-nums leading-none text-white">
                          {formatBRLExact(total)}
                        </span>
                        <span className="text-xs font-medium text-[#BFDBFE]">
                          / 1 ano
                        </span>
                      </div>
                      <p className="text-xs mt-2.5 text-[#DBEAFE] tabular-nums">
                        12 meses completos · equivale a{' '}
                        <strong className="text-white">{formatBRLExact(plan.monthlyPrice)}/mês</strong>
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-5xl font-semibold tabular-nums leading-none text-[#0B3A6E]">
                          {formatBRLExact(plan.monthlyPrice)}
                        </span>
                        <span className="text-xs font-medium text-[#64748B]">/mês</span>
                      </div>
                      <p className="text-xs mt-2.5 tabular-nums text-[#475569]">
                        Total por <strong>{months} {months === 1 ? 'mês' : 'meses'}</strong>:{' '}
                        <strong className="text-[#0B3A6E] text-sm">{formatBRLExact(total)}</strong>
                      </p>
                    </>
                  )}
                </div>

                {/* Feature Checklist */}
                <ul className="space-y-2.5 mb-8 flex-1">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className={`flex items-start gap-2.5 text-sm leading-snug ${
                        isAnnual ? 'text-white/92' : 'text-[#334155]'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isAnnual ? 'text-[#93C5FD]' : 'text-[#1E6BB8]'
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {/* CTAs */}
                <div className="space-y-2.5 mt-auto">
                  <Link
                    to={buildPlanLink(plan.id, plan.fixedMonths)}
                    className={`w-full h-12 rounded-full inline-flex items-center justify-center gap-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isAnnual
                        ? 'bg-white text-[#0B3A6E] hover:bg-[#E8F1FA]'
                        : 'bg-[#0B3A6E] text-white hover:bg-[#0A4A8A]'
                    }`}
                  >
                    {isAnnual ? 'Garantir Anual por R$ 999,00' : `Escolher ${plan.shortName}`}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href={waDuvidaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full h-10 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isAnnual
                        ? 'text-[#DBEAFE] hover:bg-white/10'
                        : 'text-[#0B3A6E] hover:bg-[#E8F1FA]'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Tirar dúvidas no WhatsApp
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
