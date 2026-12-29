import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { requestBrokerPlan } from '../lib/repository';
import {
  BROKER_PLANS,
  MAX_PLAN_MONTHS,
  MIN_PLAN_MONTHS,
  SUPPORT_EMAIL,
  SUPPORT_WHATSAPP,
  type BrokerPlanId,
} from '../types/domain';
import {
  buildPlanWhatsappSummaryUrl,
  buildSupportMailtoUrl,
  calcPlanTotal,
  extractErrorMessage,
  formatBRLExact,
  formatDateBR,
  formatSupportPhone,
  getBrokerRemainingDays,
  isBrokerPlanExpired,
  isBrokerPanelUnlocked,
} from '../lib/utils';
import { updatePageSEO } from '../lib/seo';
import { useToast } from '../components/Toast';

const QUICK_MONTHS = [1, 3, 6, 12];
const MONTHLY_PLANS = [BROKER_PLANS.site_only, BROKER_PLANS.site_crm];
const ANNUAL_PLAN = BROKER_PLANS.site_crm_annual;

function isValidPlanId(val: string | null | undefined): val is BrokerPlanId {
  return val === 'site_only' || val === 'site_crm' || val === 'site_crm_annual';
}

export function PlanSelectionPage() {
  const {
    user,
    authReady,
    isAdmin,
    broker,
    brokerLoaded,
    platformConfig,
    refreshBroker,
    signOut,
  } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const paramPlan = searchParams.get('plano');
  const paramMonths = Number(searchParams.get('meses'));

  const [selectedPlan, setSelectedPlan] = useState<BrokerPlanId>(
    isValidPlanId(paramPlan) ? paramPlan : 'site_crm_annual'
  );
  const [months, setMonths] = useState<number>(() => {
    if (paramPlan === 'site_crm_annual' || !isValidPlanId(paramPlan)) return 12;
    if (Number.isFinite(paramMonths) && paramMonths >= MIN_PLAN_MONTHS && paramMonths <= MAX_PLAN_MONTHS) {
      return Math.round(paramMonths);
    }
    return 1;
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedChoice, setSubmittedChoice] = useState<{ planId: BrokerPlanId; months: number } | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    updatePageSEO({
      title: 'Escolha seu Plano — SA Imóveis',
      description: 'Escolha entre Só Site (R$ 59,90/mês), Site + CRM (R$ 99,90/mês) ou o Plano Anual Completo 12 meses (R$ 999,00).',
      noIndex: true,
    });
  }, []);

  // Pre-fill broker's existing choice when broker loads (if no explicit URL query override)
  useEffect(() => {
    if (!broker) return;
    if (!paramPlan && isValidPlanId(broker.planId)) {
      setSelectedPlan(broker.planId);
      if (broker.planId === 'site_crm_annual') {
        setMonths(12);
        return;
      }
    }
    if ((!Number.isFinite(paramMonths) || paramMonths < 1) && broker.planMonths) {
      setMonths(Math.max(MIN_PLAN_MONTHS, Math.min(MAX_PLAN_MONTHS, broker.planMonths)));
    }
  }, [broker, paramPlan, paramMonths]);

  // If unauthenticated, send to login
  useEffect(() => {
    if (authReady && !user) {
      navigate('/login?modo=cadastro', { replace: true });
    }
  }, [authReady, user, navigate]);

  const clampMonths = (val: number) =>
    Math.max(MIN_PLAN_MONTHS, Math.min(MAX_PLAN_MONTHS, Math.round(val)));

  const handleSelectPlan = (pid: BrokerPlanId) => {
    setSelectedPlan(pid);
    if (BROKER_PLANS[pid].fixedMonths) {
      setMonths(BROKER_PLANS[pid].fixedMonths!);
    }
  };

  if (!authReady || (user && !brokerLoaded)) {
    return (
      <div className="min-h-[70vh] bg-[#F7F9FC] flex items-center justify-center p-8">
        <p className="text-sm text-[#64748B]">Carregando opções de planos...</p>
      </div>
    );
  }

  if (!user) return null;

  if (!broker) {
    return (
      <div className="min-h-[70vh] bg-[#F7F9FC] flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full bg-white border border-[#D6E6F5] rounded-3xl p-8 md:p-10 text-center space-y-5">
          <h1 className="font-display text-3xl text-[#0B3A6E]">Finalize seu cadastro primeiro</h1>
          <p className="text-sm text-[#64748B] leading-relaxed">
            Preencha os dados do seu perfil de corretor e endereço do site individual para depois escolher o plano.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center px-7 py-3 bg-[#0B3A6E] text-white text-sm font-semibold rounded-full hover:bg-[#0A4A8A]"
          >
            Concluir dados do corretor
          </Link>
        </div>
      </div>
    );
  }

  const activePlanObj = BROKER_PLANS[selectedPlan];
  const isAnnualSelected = Boolean(activePlanObj.fixedMonths && activePlanObj.annualPrice);
  const effectiveMonths = activePlanObj.fixedMonths ?? months;
  const totalValue = calcPlanTotal(selectedPlan, effectiveMonths);
  const unlocked = isBrokerPanelUnlocked(broker);
  const expired = isBrokerPlanExpired(broker);
  const remainingDays = getBrokerRemainingDays(broker);
  const isPendingPayment = broker.planStatus === 'pending_payment' || Boolean(submittedChoice);
  const isRenewal = unlocked || expired;

  const waUrl = buildPlanWhatsappSummaryUrl(
    platformConfig.whatsapp || SUPPORT_WHATSAPP,
    {
      brokerName: broker.name,
      brokerEmail: broker.email,
      brokerSlug: broker.slug,
      brokerCreci: broker.creci,
      brokerPhone: broker.whatsapp || broker.phone,
      planId: selectedPlan,
      months: effectiveMonths,
      isRenewal,
    },
    platformConfig.platformName || 'SA Imóveis'
  );

  const mailtoUrl = buildSupportMailtoUrl(
    platformConfig.email || SUPPORT_EMAIL,
    `Contratação ${activePlanObj.name} — ${effectiveMonths} ${effectiveMonths === 1 ? 'mês' : 'meses'} (${broker.name})`,
    [
      `Corretor: ${broker.name}`,
      `E-mail: ${broker.email}`,
      `Site: /corretor/${broker.slug}`,
      broker.creci ? `CRECI: ${broker.creci}` : '',
      `Plano: ${activePlanObj.name}`,
      isAnnualSelected
        ? `Modalidade: Anual Completo (12 meses — equivale a ${formatBRLExact(activePlanObj.monthlyPrice)}/mês)`
        : `Valor mensal: ${formatBRLExact(activePlanObj.monthlyPrice)}/mês`,
      `Duração: ${effectiveMonths} ${effectiveMonths === 1 ? 'mês' : 'meses'}`,
      `Total: ${formatBRLExact(totalValue)}`,
    ]
      .filter(Boolean)
      .join('\n')
  );

  const handleConfirmPlan = async () => {
    setSubmitting(true);
    try {
      await requestBrokerPlan(broker.ownerUid, broker.name, selectedPlan, effectiveMonths);
      await refreshBroker();
      setSubmittedChoice({ planId: selectedPlan, months: effectiveMonths });
      showToast('Plano registrado! Agora envie o resumo pelo WhatsApp para efetuar o pagamento.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckRelease = async () => {
    setChecking(true);
    try {
      await refreshBroker();
      showToast('Status atualizado! Caso já tenha sido liberado, seu painel abrirá automaticamente.', 'info');
    } finally {
      setChecking(false);
    }
  };

  const annualSelected = selectedPlan === 'site_crm_annual';
  const annualTotal = ANNUAL_PLAN.annualPrice ?? 999;
  const annualCompare = ANNUAL_PLAN.compareAtPrice ?? 1198.8;
  const annualSavings = annualCompare - annualTotal;

  return (
    <div className="min-h-screen bg-[#F7F9FC] py-10 md:py-16">
      <div className="max-w-[1260px] mx-auto px-5 md:px-10">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            {unlocked ? (
              <Link
                to="/painel"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#D6E6F5] text-xs font-semibold text-[#0B3A6E] hover:bg-[#E8F1FA] whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar ao meu painel
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3A6E]">
                <ShieldCheck className="w-4 h-4 text-[#1E6BB8]" />
                Passo final antes de liberar seu painel
              </span>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center px-4 py-2 rounded-full bg-white border border-[#D6E6F5] text-xs font-semibold text-[#1E6BB8] hover:bg-[#E8F1FA] whitespace-nowrap shrink-0"
              >
                Ir para Super-Admin
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#0B3A6E] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair ({user.email})
          </button>
        </div>

        {/* Heading */}
        <div className="max-w-3xl mb-10">
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#1E6BB8] mb-2">
            Olá, {broker.name}
          </p>
          <h1 className="font-display text-4xl md:text-5xl text-[#0B3A6E] leading-[1.05] mb-3">
            {unlocked
              ? 'Gerenciar, renovar ou fazer upgrade do seu plano'
              : expired
                ? 'Seu plano venceu — renove para reativar seu painel'
                : 'Escolha seu plano para liberar seu painel'}
          </h1>
          <p className="text-sm md:text-base text-[#64748B] leading-relaxed">
            Garanta o <strong>Plano Anual Completo (12 meses · Site + CRM por R$ 999,00)</strong> com economia de R$ 199,80, ou escolha entre{' '}
            <strong>Só Site (R$ 59,90/mês)</strong> e <strong>Site + CRM (R$ 99,90/mês)</strong> de 1 a 12 meses.
          </p>
        </div>

        {/* Status Alert Banners */}
        {unlocked && (
          <div className="mb-8 bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-sm text-emerald-950">
                <p className="font-semibold">
                  Plano ativo: {broker.planId ? BROKER_PLANS[broker.planId].name : 'Acesso liberado'}
                </p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  {remainingDays !== null
                    ? `${remainingDays} ${remainingDays === 1 ? 'dia restante' : 'dias restantes'} · Vence em ${formatDateBR(broker.planExpiresAt)}`
                    : 'Você pode escolher um novo período ou fazer upgrade abaixo.'}
                </p>
              </div>
            </div>
            <Link
              to="/painel"
              className="px-5 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Abrir meu painel
            </Link>
          </div>
        )}

        {!unlocked && expired && (
          <div className="mb-8 bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3">
            <Clock className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div className="text-sm text-red-900">
              <p className="font-semibold">Plano vencido em {formatDateBR(broker.planExpiresAt)}</p>
              <p className="text-xs mt-0.5">
                Escolha o período desejado abaixo e envie o resumo no WhatsApp para o suporte liberar novamente seu painel e seu site individual.
              </p>
            </div>
          </div>
        )}

        {!unlocked && !expired && isPendingPayment && (
          <div className="mb-8 bg-amber-50 border border-amber-200 rounded-2xl p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-950">
                <p className="font-semibold">
                  Solicitação enviada — aguardando confirmação de pagamento e liberação
                </p>
                <p className="text-xs text-amber-800 mt-1">
                  Plano atual registrado:{' '}
                  <strong>
                    {broker.planId ? BROKER_PLANS[broker.planId].name : activePlanObj.name}
                  </strong>{' '}
                  por{' '}
                  <strong>
                    {broker.planMonths || effectiveMonths} {(broker.planMonths || effectiveMonths) === 1 ? 'mês' : 'meses'}
                  </strong>{' '}
                  ({formatBRLExact(broker.planTotalPrice ?? totalValue)}). Assim que o suporte confirmar, seu painel será liberado automaticamente pelos meses contratados.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleCheckRelease()}
              disabled={checking}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
              Verificar liberação
            </button>
          </div>
        )}

        {/* Main Grid: Plans on left, Sticky Summary on right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            {/* Flagship Annual Card — 12 Meses Completo Site + CRM por R$ 999,00 */}
            <button
              type="button"
              onClick={() => handleSelectPlan('site_crm_annual')}
              className={`w-full text-left rounded-3xl p-6 md:p-8 transition-all cursor-pointer relative overflow-hidden ${
                annualSelected
                  ? 'bg-gradient-to-br from-[#0B3A6E] via-[#08305C] to-[#051F3E] text-white border-2 border-[#60A5FA] shadow-[0_26px_60px_-22px_rgba(11,58,110,0.52)]'
                  : 'bg-gradient-to-br from-[#0B3A6E] via-[#0A3566] to-[#07264A] text-white border-2 border-transparent opacity-95 hover:opacity-100 shadow-[0_18px_46px_-24px_rgba(11,58,110,0.4)]'
              }`}
            >
              {/* Top line: Clean unboxed metadata + selection radio */}
              <div className="flex items-center justify-between gap-4 pb-5 mb-6 border-b border-white/15">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase text-[#BFDBFE]">
                  <Crown className="w-3.5 h-3.5 text-[#FDE68A]" />
                  <span>Plano Anual Completo</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#FDE68A]">Economize {formatBRLExact(annualSavings)}</span>
                  <span aria-hidden="true">·</span>
                  <span>12 meses com tudo</span>
                </div>

                <span
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                    annualSelected
                      ? 'border-white bg-white text-[#0B3A6E]'
                      : 'border-white/45 text-transparent'
                  }`}
                >
                  {annualSelected && <CheckCircle2 className="w-4 h-4" />}
                </span>
              </div>

              {/* Split Body: Left price & value · Right complete checklist */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center">
                <div className="md:col-span-5 space-y-4">
                  <div>
                    <h2 className="font-display text-3xl md:text-4xl text-white leading-[1.06] mb-1.5">
                      Site + CRM por 1 Ano Completo
                    </h2>
                    <p className="text-xs text-[#DBEAFE] leading-relaxed">
                      Tudo liberado por 12 meses seguidos: site individual exclusivo, painel completo e gestão de leads sem mensalidades extras.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#BFDBFE] mb-1 tabular-nums">
                      <span className="line-through opacity-80">
                        De {formatBRLExact(annualCompare)} / ano
                      </span>
                      <span className="font-semibold text-[#FDE68A]">~2 meses grátis</span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-4xl md:text-5xl font-semibold text-white tabular-nums leading-none">
                        {formatBRLExact(annualTotal)}
                      </span>
                      <span className="text-xs font-medium text-[#BFDBFE]">/ 12 meses</span>
                    </div>
                    <p className="text-[11px] text-[#DBEAFE] mt-2 tabular-nums">
                      Equivale a <strong className="text-white">{formatBRLExact(ANNUAL_PLAN.monthlyPrice)}/mês</strong> · Pagamento anual único
                    </p>
                  </div>
                </div>

                <div className="md:col-span-7 md:border-l md:border-white/15 md:pl-7">
                  <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#93C5FD] mb-3">
                    Tudo incluído durante 1 ano
                  </p>
                  <ul className="space-y-2.5">
                    {ANNUAL_PLAN.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-xs md:text-sm text-white/92 leading-snug">
                        <CheckCircle2 className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </button>

            {/* Months Selector (active for monthly plans, locked to 12 when Annual is active) */}
            <div className="bg-white border border-[#D6E6F5] rounded-3xl p-6 shadow-[0_10px_30px_-20px_rgba(11,58,110,0.18)]">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#E8F1FA] text-[#0B3A6E] flex items-center justify-center shrink-0">
                    {isAnnualSelected ? <Lock className="w-4 h-4" /> : <Calendar className="w-5 h-5" />}
                  </span>
                  <div>
                    <h2 className="font-display text-2xl text-[#0B3A6E] leading-tight">
                      {isAnnualSelected
                        ? 'Período do Plano Anual: 12 meses completos'
                        : 'Quantos meses deseja contratar?'}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      {isAnnualSelected
                        ? 'Para simular de 1 a 12 meses avulsos, selecione Só Site ou Site + CRM mensal abaixo.'
                        : 'Escolha de 1 a 12 meses — o valor total é somado automaticamente.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMonths((m) => clampMonths(m - 1))}
                    disabled={isAnnualSelected || months <= MIN_PLAN_MONTHS}
                    className="w-9 h-9 rounded-full bg-[#F7F9FC] border border-[#D6E6F5] hover:border-[#0B3A6E] disabled:opacity-40 text-[#0B3A6E] flex items-center justify-center cursor-pointer"
                    aria-label="Diminuir meses"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="min-w-[92px] text-center font-display text-2xl font-semibold text-[#0B3A6E] tabular-nums">
                    {effectiveMonths} {effectiveMonths === 1 ? 'mês' : 'meses'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMonths((m) => clampMonths(m + 1))}
                    disabled={isAnnualSelected || months >= MAX_PLAN_MONTHS}
                    className="w-9 h-9 rounded-full bg-[#F7F9FC] border border-[#D6E6F5] hover:border-[#0B3A6E] disabled:opacity-40 text-[#0B3A6E] flex items-center justify-center cursor-pointer"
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
                value={effectiveMonths}
                disabled={isAnnualSelected}
                onChange={(e) => setMonths(clampMonths(Number(e.target.value)))}
                className="w-full accent-[#0B3A6E] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mb-4"
                aria-label="Quantidade de meses"
              />

              <div className="flex flex-wrap gap-2">
                {QUICK_MONTHS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isAnnualSelected}
                    onClick={() => setMonths(q)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 ${
                      effectiveMonths === q
                        ? 'bg-[#0B3A6E] border-[#0B3A6E] text-white'
                        : 'bg-[#F7F9FC] border-[#D6E6F5] text-[#0B3A6E] hover:bg-[#E8F1FA]'
                    }`}
                  >
                    {q} {q === 1 ? 'mês' : 'meses'}
                  </button>
                ))}
              </div>
            </div>

            {/* Two Monthly Plan Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {MONTHLY_PLANS.map((plan) => {
                const isSelected = selectedPlan === plan.id;
                const total = calcPlanTotal(plan.id, months);
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => handleSelectPlan(plan.id)}
                    className={`text-left rounded-3xl p-6 md:p-7 border-2 transition-all cursor-pointer flex flex-col ${
                      isSelected
                        ? 'bg-white border-[#0B3A6E] shadow-[0_22px_50px_-24px_rgba(11,58,110,0.34)]'
                        : 'bg-white border-[#DCE6F2] hover:border-[#1E6BB8]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#1E6BB8]">
                        {plan.badge} · {plan.includesCrm ? 'Site + CRM' : 'Somente Site'}
                      </span>
                      <span
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'border-[#0B3A6E] bg-[#0B3A6E] text-white'
                            : 'border-[#CBD5E1]'
                        }`}
                      >
                        {isSelected && <CheckCircle2 className="w-4 h-4" />}
                      </span>
                    </div>

                    <h3 className="font-display text-3xl text-[#0B3A6E] mb-1">{plan.shortName}</h3>
                    <p className="text-xs text-[#64748B] leading-relaxed mb-5">{plan.tagline}</p>

                    <div className="rounded-2xl bg-[#F4F8FC] border border-[#DCE6F2] p-4 mb-5">
                      <div className="flex items-baseline gap-1">
                        <span className="font-display text-4xl font-semibold text-[#0B3A6E] tabular-nums leading-none">
                          {formatBRLExact(plan.monthlyPrice)}
                        </span>
                        <span className="text-xs text-[#64748B]">/mês</span>
                      </div>
                      <p className="text-xs text-[#475569] mt-2 tabular-nums">
                        {months} {months === 1 ? 'mês' : 'meses'} ={' '}
                        <strong className="text-[#0B3A6E]">{formatBRLExact(total)}</strong>
                      </p>
                    </div>

                    <ul className="space-y-2.5 flex-1">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2 text-xs text-[#334155] leading-snug">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1E6BB8] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sticky Order Summary & WhatsApp Action */}
          <aside className="lg:col-span-4 lg:sticky lg:top-[92px]">
            <div className="bg-white border border-[#D6E6F5] rounded-3xl p-6 md:p-7 shadow-[0_20px_54px_-24px_rgba(11,58,110,0.28)] space-y-5">
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#1E6BB8] mb-1">
                  Resumo do pedido
                </p>
                <h2 className="font-display text-3xl text-[#0B3A6E]">
                  {activePlanObj.shortName}
                </h2>
              </div>

              <div className="space-y-2.5 text-sm border-y border-[#E6EEF7] py-4">
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">Corretor</span>
                  <span className="font-semibold text-[#0F172A] text-right truncate">{broker.name}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">Site individual</span>
                  <span className="font-medium text-[#1E6BB8] text-right truncate">/corretor/{broker.slug}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">
                    {isAnnualSelected ? 'Equivalente mensal' : 'Valor mensal'}
                  </span>
                  <span className="font-semibold text-[#0B3A6E] tabular-nums">
                    {formatBRLExact(activePlanObj.monthlyPrice)}/mês
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">Período</span>
                  <span className="font-semibold text-[#0B3A6E] tabular-nums">
                    {effectiveMonths} {effectiveMonths === 1 ? 'mês' : 'meses'}
                    {isAnnualSelected ? ' (1 ano)' : ''}
                  </span>
                </div>
                {isAnnualSelected && (
                  <div className="flex justify-between gap-2 text-emerald-700">
                    <span>Economia anual</span>
                    <span className="font-semibold tabular-nums">-{formatBRLExact(annualSavings)}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline gap-2 pt-3 border-t border-[#E6EEF7]">
                  <span className="font-semibold text-[#0F172A]">Total a pagar</span>
                  <span className="font-display text-3xl font-semibold text-[#0B3A6E] tabular-nums">
                    {formatBRLExact(totalValue)}
                  </span>
                </div>
              </div>

              {/* Step 1: Register choice in Firestore */}
              <button
                type="button"
                onClick={() => void handleConfirmPlan()}
                disabled={submitting}
                className="w-full h-12 rounded-full bg-[#0B3A6E] hover:bg-[#0A4A8A] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {submitting
                  ? 'Registrando plano...'
                  : isAnnualSelected
                    ? '1. Confirmar Plano Anual (R$ 999,00)'
                    : '1. Confirmar plano e meses escolhidos'}
              </button>

              {/* Step 2: Direct wa.me Payment Summary */}
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`w-full h-12 rounded-full inline-flex items-center justify-center gap-2 text-sm font-semibold transition-colors shadow-sm whitespace-nowrap ${
                  submittedChoice || isPendingPayment
                    ? 'bg-[#25D366] hover:bg-[#1ebe5a] text-white'
                    : 'bg-[#E8FBF0] hover:bg-[#25D366] text-[#128C43] hover:text-white border border-[#B8EED0]'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                2. Enviar resumo no WhatsApp
              </a>

              <p className="text-[11px] text-[#64748B] leading-relaxed text-center">
                Suporte oficial:{' '}
                <strong className="text-[#0B3A6E]">
                  {formatSupportPhone(platformConfig.whatsapp || SUPPORT_WHATSAPP)}
                </strong>
                . Após o pagamento, o Super-Admin libera seu painel imediatamente pelos meses contratados.
              </p>

              <a
                href={mailtoUrl}
                className="w-full h-10 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#0B3A6E] border border-[#D6E6F5] hover:bg-[#F4F8FC] transition-colors whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" />
                Preferir enviar por e-mail
              </a>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
