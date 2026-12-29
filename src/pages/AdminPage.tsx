import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  LogOut,
  Mail,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { SALogo, downloadLogoAsset } from '../components/SALogo';
import { useAuth } from '../context/AuthContext';
import {
  activateBrokerPlanAdmin,
  deleteTestimonial,
  expireBrokerPlanAdmin,
  listAllBrokersAdmin,
  listAllLeadsAdmin,
  listAllPropertiesAdmin,
  listAllTestimonialsAdmin,
  listAuditLogsAdmin,
  moderatePropertyStatusAdmin,
  savePlatformConfig,
  saveTestimonial,
  setBrokerStatusAdmin,
} from '../lib/repository';
import { FIREBASE_META } from '../lib/firebase';
import {
  buildWhatsappUrl,
  calcPlanTotal,
  extractErrorMessage,
  formatBRL,
  formatBRLExact,
  formatDateBR,
  getBrokerRemainingDays,
  isBrokerPlanExpired,
} from '../lib/utils';
import { updatePageSEO } from '../lib/seo';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  BROKER_PLANS,
  MAX_PLAN_MONTHS,
  MIN_PLAN_MONTHS,
  type AuditLogRecord,
  type BrokerPlanId,
  type BrokerPrivate,
  type BrokerStatus,
  type LeadRecord,
  type PlatformConfig,
  type PropertyRecord,
  type TestimonialRecord,
} from '../types/domain';
import { useToast } from '../components/Toast';

type AdminTab = 'overview' | 'brokers' | 'properties' | 'config' | 'testimonials' | 'leads' | 'audit' | 'modules';

export function AdminPage() {
  const {
    user,
    authReady,
    isAdmin,
    platformConfig,
    refreshPlatformConfig,
    reloadUserSession,
    resendVerificationEmail,
    signInWithGoogle,
    signOut,
  } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [verifyingBusy, setVerifyingBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [brokers, setBrokers] = useState<BrokerPrivate[]>([]);
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [cfg, setCfg] = useState<PlatformConfig>(platformConfig);
  const [loading, setLoading] = useState(true);
  const [savingCfg, setSavingCfg] = useState(false);

  const [tAuthor, setTAuthor] = useState('');
  const [tRole, setTRole] = useState('');
  const [tQuote, setTQuote] = useState('');

  // Broker plan filter & release modal state
  const [brokerFilter, setBrokerFilter] = useState<'all' | 'pending' | 'active' | 'expired'>('all');
  const [planModalBroker, setPlanModalBroker] = useState<BrokerPrivate | null>(null);
  const [modalPlanId, setModalPlanId] = useState<BrokerPlanId>('site_crm');
  const [modalMonths, setModalMonths] = useState(1);
  const [modalExtend, setModalExtend] = useState(false);
  const [releasing, setReleasing] = useState(false);

  useEffect(() => {
    updatePageSEO({ title: 'Super-Admin — SA Imóveis', noIndex: true });
  }, []);

  useEffect(() => {
    setCfg(platformConfig);
  }, [platformConfig]);

  useEffect(() => {
    if (authReady && !user) navigate('/login', { replace: true });
  }, [authReady, user, navigate]);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [b, p, l, t, a] = await Promise.all([
        listAllBrokersAdmin(),
        listAllPropertiesAdmin(),
        listAllLeadsAdmin(),
        listAllTestimonialsAdmin(),
        listAuditLogsAdmin(),
      ]);
      setBrokers(b);
      setProperties(p);
      setLeads(l);
      setTestimonials(t);
      setAuditLogs(a);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAll();
    } else if (authReady) {
      setLoading(false);
    }
  }, [authReady, isAdmin, loadAll]);

  if (!authReady) {
    return <div className="min-h-[60vh] bg-[#F7F9FC] flex items-center justify-center"><p className="text-sm text-[#64748B]">Verificando permissões...</p></div>;
  }

  const isPendingAdminVerification =
    Boolean(user) &&
    !isAdmin &&
    user?.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase() &&
    !user?.emailVerified;

  if (isPendingAdminVerification) {
    return (
      <div className="min-h-[75vh] bg-[#F7F9FC] flex items-center justify-center px-6 py-12">
        <div className="max-w-lg w-full bg-white border border-[#D6E6F5] rounded-3xl p-8 md:p-10 text-center space-y-5 shadow-[0_18px_48px_-24px_rgba(11,58,110,0.24)]">
          <span className="w-14 h-14 mx-auto rounded-full bg-[#E8F1FA] text-[#0B3A6E] flex items-center justify-center">
            <Mail className="w-6 h-6" />
          </span>
          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#1E6BB8]">
              Confirmação de segurança
            </p>
            <h1 className="font-display text-3xl md:text-4xl text-[#0B3A6E]">
              Confirme seu e-mail para liberar o Super-Admin
            </h1>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Enviamos um link de verificação para <strong className="text-[#0F172A]">{user?.email}</strong>. Abra o e-mail, clique no link de confirmação e depois clique no botão abaixo.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              disabled={verifyingBusy}
              onClick={async () => {
                setVerifyingBusy(true);
                try {
                  const ok = await reloadUserSession();
                  if (ok) {
                    showToast('E-mail verificado! Super-Admin liberado.', 'success');
                  } else {
                    showToast('O link ainda não foi confirmado na caixa de entrada. Confira também o spam.', 'info');
                  }
                } catch (err) {
                  showToast(extractErrorMessage(err), 'error');
                } finally {
                  setVerifyingBusy(false);
                }
              }}
              className="w-full h-12 rounded-full bg-[#0B3A6E] hover:bg-[#0A4A8A] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${verifyingBusy ? 'animate-spin' : ''}`} />
              Já cliquei no link — entrar no Super-Admin
            </button>

            <button
              type="button"
              disabled={verifyingBusy}
              onClick={async () => {
                setVerifyingBusy(true);
                try {
                  await resendVerificationEmail();
                  showToast(`Novo link enviado para ${user?.email}.`, 'success');
                } catch (err) {
                  showToast(extractErrorMessage(err), 'error');
                } finally {
                  setVerifyingBusy(false);
                }
              }}
              className="w-full h-11 rounded-full bg-[#F4F8FC] border border-[#D6E6F5] hover:bg-[#E8F1FA] text-[#0B3A6E] text-xs font-semibold cursor-pointer"
            >
              Reenviar e-mail de confirmação
            </button>

            <button
              type="button"
              disabled={verifyingBusy}
              onClick={async () => {
                setVerifyingBusy(true);
                try {
                  await signInWithGoogle();
                } catch (err) {
                  showToast(extractErrorMessage(err), 'error');
                } finally {
                  setVerifyingBusy(false);
                }
              }}
              className="w-full h-11 rounded-full bg-white border border-[#D6E6F5] hover:border-[#0B3A6E] text-[#0B3A6E] text-xs font-semibold cursor-pointer"
            >
              Ou entrar direto com Google ({ADMIN_BOOTSTRAP_EMAIL})
            </button>
          </div>

          <button
            type="button"
            onClick={() => void signOut()}
            className="text-xs text-[#64748B] hover:text-[#0B3A6E] cursor-pointer"
          >
            Sair desta conta
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] bg-[#F7F9FC] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white border border-[#D6E6F5] rounded-3xl p-10 text-center space-y-4">
          <ShieldCheck className="w-8 h-8 text-[#0B3A6E] mx-auto" />
          <h1 className="font-display text-3xl text-[#0B3A6E]">Acesso restrito ao Super-Admin</h1>
          <p className="text-sm text-[#64748B]">
            Esta área é exclusiva para o e-mail autorizado ({ADMIN_BOOTSTRAP_EMAIL}). Você está conectado como{' '}
            <strong>{user?.email || 'visitante'}</strong>.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link to="/painel" className="inline-flex items-center justify-center px-6 py-2.5 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full">
              Voltar ao meu painel
            </Link>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                navigate('/login');
              }}
              className="text-xs font-semibold text-[#1E6BB8] hover:underline cursor-pointer"
            >
              Trocar de conta
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleBrokerStatus = async (brokerUid: string, next: BrokerStatus) => {
    if (!user) return;
    try {
      await setBrokerStatusAdmin(user.uid, user.email || 'Admin', brokerUid, next);
      showToast(`Status atualizado para ${next}.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleSaveCfg = async (e: FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      await savePlatformConfig(cfg);
      await refreshPlatformConfig();
      showToast('Configurações da plataforma salvas.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleAddTestimonial = async (e: FormEvent) => {
    e.preventDefault();
    if (!tAuthor.trim() || !tQuote.trim()) return;
    try {
      await saveTestimonial({ authorName: tAuthor, role: tRole, quote: tQuote, published: true });
      setTAuthor('');
      setTRole('');
      setTQuote('');
      showToast('Depoimento publicado.', 'success');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const openPlanModal = (b: BrokerPrivate) => {
    setPlanModalBroker(b);
    const nextPlanId: BrokerPlanId =
      b.planId === 'site_only' || b.planId === 'site_crm' || b.planId === 'site_crm_annual'
        ? b.planId
        : 'site_only';
    setModalPlanId(nextPlanId);
    setModalMonths(
      nextPlanId === 'site_crm_annual'
        ? 12
        : Math.max(MIN_PLAN_MONTHS, Math.min(MAX_PLAN_MONTHS, b.planMonths || 1))
    );
    setModalExtend(b.planStatus === 'active' && !isBrokerPlanExpired(b));
  };

  const handleReleasePlan = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !planModalBroker) return;
    setReleasing(true);
    try {
      await activateBrokerPlanAdmin(
        user.uid,
        user.email || 'Admin',
        planModalBroker,
        modalPlanId,
        modalMonths,
        modalExtend
      );
      showToast(
        `Painel de ${planModalBroker.name} liberado (${BROKER_PLANS[modalPlanId].shortName} · ${modalMonths} ${modalMonths === 1 ? 'mês' : 'meses'}).`,
        'success'
      );
      setPlanModalBroker(null);
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setReleasing(false);
    }
  };

  const handleExpirePlan = async (brokerUid: string, brokerName: string) => {
    if (!user) return;
    try {
      await expireBrokerPlanAdmin(user.uid, user.email || 'Admin', brokerUid);
      showToast(`Plano de ${brokerName} marcado como vencido / suspenso.`, 'info');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const activeBrokers = brokers.filter((b) => b.status === 'active' && !isBrokerPlanExpired(b)).length;
  const awaitingReleaseBrokers = brokers.filter((b) => b.status === 'pending' || b.planStatus === 'pending_payment').length;
  const suspendedOrExpiredBrokers = brokers.filter((b) => b.status === 'suspended' || isBrokerPlanExpired(b)).length;
  const siteOnlyActive = brokers.filter((b) => b.status === 'active' && !isBrokerPlanExpired(b) && b.planId === 'site_only').length;
  const siteCrmActive = brokers.filter(
    (b) => b.status === 'active' && !isBrokerPlanExpired(b) && (b.planId === 'site_crm' || b.planId === 'site_crm_annual')
  ).length;
  const totalContractedRevenue = brokers
    .filter((b) => b.planStatus === 'active' && b.planTotalPrice)
    .reduce((acc, b) => acc + (Number(b.planTotalPrice) || 0), 0);

  const filteredBrokers = brokers.filter((b) => {
    const expired = isBrokerPlanExpired(b);
    if (brokerFilter === 'pending') return b.status === 'pending' || b.planStatus === 'pending_payment';
    if (brokerFilter === 'active') return b.status === 'active' && !expired;
    if (brokerFilter === 'expired') return b.status === 'suspended' || expired;
    return true;
  });

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'Visão Geral' },
    { id: 'brokers', label: `Corretores (${brokers.length})` },
    { id: 'properties', label: `Imóveis (${properties.length})` },
    { id: 'config', label: 'Configurações' },
    { id: 'testimonials', label: 'Depoimentos' },
    { id: 'leads', label: `Leads (${leads.length})` },
    { id: 'audit', label: 'Auditoria' },
    { id: 'modules', label: 'Módulos' },
  ];

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <div className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] tracking-[0.16em] uppercase text-[#1E6BB8] mb-1">Administração Global</p>
            <h1 className="font-display text-3xl md:text-4xl text-[#0B3A6E]">Super-Admin · {platformConfig.platformName}</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-xs font-semibold text-[#0B3A6E] hover:underline">Ver plataforma</Link>
            <button type="button" onClick={() => void signOut()} className="inline-flex items-center gap-1.5 text-xs text-[#64748B] hover:text-[#0B3A6E] cursor-pointer">
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
        <div className="max-w-[1360px] mx-auto px-5 md:px-10 flex gap-6 overflow-x-auto border-t border-[#F0F4F8]">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-3.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                tab === t.id ? 'border-[#0B3A6E] text-[#0B3A6E]' : 'border-transparent text-[#64748B] hover:text-[#0B3A6E]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-8">
        {loading ? (
          <div className="h-64 bg-white border border-[#E2E8F0] animate-pulse" />
        ) : (
          <>
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Corretores ativos', val: activeBrokers },
                    { label: 'Aguardando liberação', val: awaitingReleaseBrokers },
                    { label: 'Só Site ativos', val: siteOnlyActive },
                    { label: 'Site + CRM ativos', val: siteCrmActive },
                  ].map((k) => (
                    <div key={k.label} className="bg-white border border-[#D6E6F5] rounded-2xl p-6">
                      <p className="text-[11px] tracking-[0.12em] uppercase text-[#64748B] mb-2">{k.label}</p>
                      <p className="font-display text-4xl text-[#0B3A6E] tabular-nums">{k.val}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Vencidos / Suspensos', val: suspendedOrExpiredBrokers },
                    { label: 'Receita ativa registrada', val: formatBRLExact(totalContractedRevenue) },
                    { label: 'Imóveis totais', val: properties.length },
                    { label: 'Leads totais', val: leads.length },
                  ].map((k) => (
                    <div key={k.label} className="bg-white border border-[#E2E8F0] rounded-2xl p-6">
                      <p className="text-[11px] tracking-[0.12em] uppercase text-[#64748B] mb-2">{k.label}</p>
                      <p className="font-display text-3xl md:text-4xl text-[#0B3A6E] tabular-nums">{k.val}</p>
                    </div>
                  ))}
                </div>
                {awaitingReleaseBrokers > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3 text-sm text-amber-950">
                      <Clock className="w-5 h-5 text-amber-700 shrink-0" />
                      <span>
                        Há <strong>{awaitingReleaseBrokers}</strong> {awaitingReleaseBrokers === 1 ? 'corretor aguardando' : 'corretores aguardando'} confirmação de pagamento / liberação de plano.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBrokerFilter('pending');
                        setTab('brokers');
                      }}
                      className="px-5 py-2 rounded-full bg-[#0B3A6E] text-white text-xs font-semibold cursor-pointer"
                    >
                      Ver pendentes
                    </button>
                  </div>
                )}
              </div>
            )}

            {tab === 'brokers' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'all' as const, label: `Todos (${brokers.length})` },
                    { id: 'pending' as const, label: `Aguardando pgto (${awaitingReleaseBrokers})` },
                    { id: 'active' as const, label: `Ativos (${activeBrokers})` },
                    { id: 'expired' as const, label: `Vencidos / Suspensos (${suspendedOrExpiredBrokers})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBrokerFilter(f.id)}
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                        brokerFilter === f.id
                          ? 'bg-[#0B3A6E] border-[#0B3A6E] text-white'
                          : 'bg-white border-[#D6E6F5] text-[#0B3A6E] hover:bg-[#E8F1FA]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="bg-white border border-[#D6E6F5] rounded-3xl overflow-hidden overflow-x-auto">
                  {filteredBrokers.length === 0 ? (
                    <p className="p-10 text-sm text-[#64748B] text-center">Nenhum corretor neste filtro.</p>
                  ) : (
                    <table className="w-full text-left text-sm min-w-[920px]">
                      <thead className="bg-[#F7F9FC] border-b border-[#E2E8F0] text-[10px] font-bold uppercase tracking-[0.14em] text-[#64748B]">
                        <tr>
                          <th className="py-3.5 px-5">Corretor</th>
                          <th className="py-3.5 px-4">Plano Escolhido</th>
                          <th className="py-3.5 px-4">Meses / Total</th>
                          <th className="py-3.5 px-4">Status & Vencimento</th>
                          <th className="py-3.5 px-5 text-right">Controle</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F4F8]">
                        {filteredBrokers.map((b) => {
                          const expired = isBrokerPlanExpired(b);
                          const remaining = getBrokerRemainingDays(b);
                          const planDef = b.planId ? BROKER_PLANS[b.planId] : null;
                          const waBrokerUrl = b.whatsapp
                            ? buildWhatsappUrl(
                                b.whatsapp,
                                `Olá ${b.name}, aqui é do suporte SA Imóveis sobre o seu plano ${planDef ? planDef.shortName : ''}.`
                              )
                            : null;
                          return (
                            <tr key={b.ownerUid} className="hover:bg-[#FAFBFD]">
                              <td className="py-4 px-5">
                                <p className="font-semibold text-[#0F172A]">{b.name}</p>
                                <p className="text-xs text-[#64748B]">{b.email}</p>
                                <p className="text-[11px] text-[#1E6BB8] mt-0.5">
                                  /corretor/{b.slug}{b.creci ? ` · CRECI ${b.creci}` : ''}
                                </p>
                              </td>
                              <td className="py-4 px-4">
                                {planDef ? (
                                  <span
                                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold ${
                                      planDef.includesCrm
                                        ? 'bg-[#0B3A6E] text-white'
                                        : 'bg-[#E8F1FA] text-[#0B3A6E]'
                                    }`}
                                  >
                                    {planDef.includesCrm && <Sparkles className="w-3 h-3 text-[#93C5FD]" />}
                                    {planDef.shortName}
                                  </span>
                                ) : (
                                  <span className="text-xs text-[#94A3B8]">Não escolhido</span>
                                )}
                                {planDef && (
                                  <p className="text-[11px] text-[#64748B] mt-1 tabular-nums">
                                    {planDef.annualPrice
                                      ? `${formatBRLExact(planDef.annualPrice)}/ano`
                                      : `${formatBRLExact(planDef.monthlyPrice)}/mês`}
                                  </p>
                                )}
                              </td>
                              <td className="py-4 px-4 tabular-nums">
                                {b.planMonths ? (
                                  <>
                                    <p className="text-xs font-semibold text-[#0B3A6E]">
                                      {b.planMonths} {b.planMonths === 1 ? 'mês' : 'meses'}
                                    </p>
                                    <p className="text-xs text-[#64748B]">
                                      {formatBRLExact(b.planTotalPrice ?? (planDef ? calcPlanTotal(planDef.id, b.planMonths) : 0))}
                                    </p>
                                  </>
                                ) : (
                                  <span className="text-xs text-[#94A3B8]">—</span>
                                )}
                              </td>
                              <td className="py-4 px-4">
                                {b.status === 'active' && !expired ? (
                                  <div>
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Liberado
                                    </span>
                                    <p className="text-[11px] text-[#64748B] mt-1 tabular-nums">
                                      {b.planExpiresAt
                                        ? `Até ${formatDateBR(b.planExpiresAt)} (${remaining ?? 0}d)`
                                        : 'Sem vencimento definido'}
                                    </p>
                                  </div>
                                ) : expired ? (
                                  <div>
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 text-red-800 border border-red-200 text-[11px] font-semibold">
                                      Vencido
                                    </span>
                                    <p className="text-[11px] text-[#64748B] mt-1 tabular-nums">
                                      {formatDateBR(b.planExpiresAt)}
                                    </p>
                                  </div>
                                ) : b.planStatus === 'pending_payment' ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                                    <Clock className="w-3 h-3" />
                                    Aguardando pgto
                                  </span>
                                ) : b.status === 'suspended' ? (
                                  <span className="inline-flex px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                                    Suspenso
                                  </span>
                                ) : (
                                  <span className="inline-flex px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0B3A6E] text-[11px] font-semibold">
                                    Pendente
                                  </span>
                                )}
                              </td>
                              <td className="py-4 px-5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openPlanModal(b)}
                                    className="px-3.5 py-1.5 rounded-full bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-xs font-semibold cursor-pointer"
                                  >
                                    {b.status === 'active' && !expired ? 'Ajustar / Renovar' : 'Liberar painel'}
                                  </button>
                                  {waBrokerUrl && (
                                    <a
                                      href={waBrokerUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="Falar no WhatsApp do corretor"
                                      className="w-8 h-8 rounded-full bg-[#E8FBF0] hover:bg-[#25D366] text-[#128C43] hover:text-white inline-flex items-center justify-center transition-colors"
                                    >
                                      <MessageCircle className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                  {b.status === 'active' && !expired && (
                                    <button
                                      type="button"
                                      onClick={() => void handleExpirePlan(b.ownerUid, b.name)}
                                      className="px-3 py-1.5 rounded-full border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                                    >
                                      Expirar
                                    </button>
                                  )}
                                  {b.status !== 'suspended' && (
                                    <button
                                      type="button"
                                      onClick={() => void handleBrokerStatus(b.ownerUid, 'suspended')}
                                      className="text-xs text-amber-800 hover:underline cursor-pointer px-1"
                                    >
                                      Suspender
                                    </button>
                                  )}
                                  <Link
                                    to={`/corretor/${b.slug}`}
                                    className="inline-flex items-center gap-1 text-xs text-[#1E6BB8] hover:underline px-1"
                                  >
                                    Site
                                    <ExternalLink className="w-3 h-3" />
                                  </Link>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {tab === 'properties' && (
              <div className="bg-white border border-[#E2E8F0] overflow-x-auto">
                {properties.length === 0 ? (
                  <p className="p-10 text-sm text-[#64748B] text-center">Nenhum imóvel cadastrado na plataforma ainda.</p>
                ) : (
                  <table className="w-full text-left text-sm min-w-[700px]">
                    <thead className="bg-[#F7F9FC] border-b border-[#E2E8F0] text-[11px] uppercase tracking-[0.12em] text-[#64748B]">
                      <tr>
                        <th className="py-3 px-4">Imóvel</th>
                        <th className="py-3 px-4">Corretor</th>
                        <th className="py-3 px-4">Valor</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Moderação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F4F8]">
                      {properties.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 px-4 font-medium">{p.title}</td>
                          <td className="py-3 px-4 text-xs text-[#64748B]">{p.brokerName}</td>
                          <td className="py-3 px-4 tabular-nums">{formatBRL(p.price, p.priceOnRequest)}</td>
                          <td className="py-3 px-4 text-xs">{p.status}</td>
                          <td className="py-3 px-4 text-right space-x-3">
                            <button
                              type="button"
                              onClick={async () => {
                                if (!user) return;
                                await moderatePropertyStatusAdmin(
                                  user.uid,
                                  user.email || 'Admin',
                                  p.id,
                                  p.brokerId,
                                  p.status === 'published' ? 'hidden' : 'published'
                                );
                                await loadAll();
                              }}
                              className="text-xs font-semibold text-[#0B3A6E] hover:underline cursor-pointer"
                            >
                              {p.status === 'published' ? 'Ocultar' : 'Publicar'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {tab === 'config' && (
              <div className="space-y-6 max-w-3xl">
                <div className="bg-white border border-[#D6E6F5] p-6 md:p-8 space-y-5">
                  <div>
                    <p className="text-[11px] tracking-[0.16em] uppercase text-[#1E6BB8] mb-1">Identidade visual exclusiva</p>
                    <h2 className="font-display text-3xl text-[#0B3A6E]">Logo SA Imóveis (fundo transparente)</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sa-checkerboard border border-[#D6E6F5] p-6 flex items-center justify-center min-h-[110px]">
                      <SALogo variant="horizontal" size="md" name={cfg.shortName || 'SA Imóveis'} />
                    </div>
                    <div className="sa-checkerboard border border-[#D6E6F5] p-6 flex items-center justify-center min-h-[110px]">
                      <SALogo variant="mark" size="lg" />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => downloadLogoAsset('png')} className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full hover:bg-[#0A4A8A] cursor-pointer">
                      <Download className="w-3.5 h-3.5" />
                      Baixar Logo PNG transparente
                    </button>
                    <button type="button" onClick={() => downloadLogoAsset('mark-png')} className="inline-flex items-center gap-2 px-4 py-2 border border-[#D6E6F5] text-[#0B3A6E] text-xs font-semibold rounded-full hover:bg-[#E8F1FA] cursor-pointer">
                      <Download className="w-3.5 h-3.5" />
                      Baixar Monograma PNG
                    </button>
                    <button type="button" onClick={() => downloadLogoAsset('svg')} className="inline-flex items-center gap-2 px-4 py-2 border border-[#D6E6F5] text-[#0B3A6E] text-xs font-semibold rounded-full hover:bg-[#E8F1FA] cursor-pointer">
                      <Download className="w-3.5 h-3.5" />
                      Baixar SVG vetorial
                    </button>
                  </div>
                </div>

                <form onSubmit={handleSaveCfg} className="bg-white border border-[#E2E8F0] p-6 md:p-8 space-y-5">
                  <h2 className="font-display text-3xl text-[#0B3A6E]">Configurações da SA Imóveis</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Nome da plataforma</label>
                    <input type="text" value={cfg.platformName} onChange={(e) => setCfg({ ...cfg, platformName: e.target.value })} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Nome curto</label>
                    <input type="text" value={cfg.shortName} onChange={(e) => setCfg({ ...cfg, shortName: e.target.value })} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Modo de cadastro de corretores</label>
                    <select value={cfg.registrationMode} onChange={(e) => setCfg({ ...cfg, registrationMode: e.target.value as 'open' | 'manual' })} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm bg-white">
                      <option value="open">Aberto (ativa automaticamente)</option>
                      <option value="manual">Aprovação manual no Super-Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Domínio base</label>
                    <input type="text" value={cfg.baseDomain} onChange={(e) => setCfg({ ...cfg, baseDomain: e.target.value })} placeholder="saimoveis.com.br" className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Título Hero</label>
                    <input type="text" value={cfg.heroTitle} onChange={(e) => setCfg({ ...cfg, heroTitle: e.target.value })} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Palavra em itálico azul</label>
                    <input type="text" value={cfg.heroItalicWord} onChange={(e) => setCfg({ ...cfg, heroItalicWord: e.target.value })} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Subtítulo Hero</label>
                  <textarea rows={2} value={cfg.heroSubtitle} onChange={(e) => setCfg({ ...cfg, heroSubtitle: e.target.value })} className="w-full p-3 border border-[#E2E8F0] text-sm" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">CRECI institucional</label>
                    <input type="text" value={cfg.creci} onChange={(e) => setCfg({ ...cfg, creci: e.target.value })} className="w-full h-10 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">CNPJ</label>
                    <input type="text" value={cfg.cnpj} onChange={(e) => setCfg({ ...cfg, cnpj: e.target.value })} className="w-full h-10 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Telefone institucional</label>
                    <input type="text" value={cfg.phone} onChange={(e) => setCfg({ ...cfg, phone: e.target.value })} className="w-full h-10 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">E-mail institucional</label>
                    <input type="email" value={cfg.email} onChange={(e) => setCfg({ ...cfg, email: e.target.value })} className="w-full h-10 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">WhatsApp institucional</label>
                    <input type="tel" value={cfg.whatsapp} onChange={(e) => setCfg({ ...cfg, whatsapp: e.target.value })} className="w-full h-10 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Endereço</label>
                    <input type="text" value={cfg.address} onChange={(e) => setCfg({ ...cfg, address: e.target.value })} className="w-full h-10 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input type="checkbox" checked={cfg.whatsappConfirmed} onChange={(e) => setCfg({ ...cfg, whatsappConfirmed: e.target.checked })} className="accent-[#0B3A6E]" />
                  Confirmar exibição pública do WhatsApp institucional
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E2E8F0]">
                  <div>
                    <label className="block text-xs font-medium mb-1">SEO Title</label>
                    <input type="text" value={cfg.seoTitle} onChange={(e) => setCfg({ ...cfg, seoTitle: e.target.value })} className="w-full h-10 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">GA4 Measurement ID</label>
                    <input type="text" value={cfg.gaMeasurementId} onChange={(e) => setCfg({ ...cfg, gaMeasurementId: e.target.value })} placeholder="G-XXXXXXXXXX" className="w-full h-10 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                </div>
                <button type="submit" disabled={savingCfg} className="px-7 py-3 bg-[#0B3A6E] text-white text-sm font-semibold rounded-full hover:bg-[#0A4A8A] disabled:opacity-60 cursor-pointer">
                  {savingCfg ? 'Salvando...' : 'Salvar configurações'}
                </button>
              </form>
              </div>
            )}

            {tab === 'testimonials' && (
              <div className="space-y-6 max-w-3xl">
                <form onSubmit={handleAddTestimonial} className="bg-white border border-[#D6E6F5] p-6 space-y-4">
                  <h2 className="font-display text-3xl text-[#0B3A6E]">Adicionar depoimento real</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input type="text" required placeholder="Nome completo" value={tAuthor} onChange={(e) => setTAuthor(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm" />
                    <input type="text" placeholder="Cargo / Cidade" value={tRole} onChange={(e) => setTRole(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <textarea rows={3} required placeholder="Relato verdadeiro" value={tQuote} onChange={(e) => setTQuote(e.target.value)} className="w-full p-3 border border-[#E2E8F0] text-sm" />
                  <button type="submit" className="px-6 py-2.5 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full cursor-pointer">
                    Publicar depoimento
                  </button>
                </form>

                {testimonials.map((t) => (
                  <div key={t.id} className="bg-white border border-[#E2E8F0] p-5 flex justify-between gap-4">
                    <div>
                      <p className="text-sm text-[#0F172A] mb-1">“{t.quote}”</p>
                      <p className="text-xs text-[#64748B]">{t.authorName}{t.role ? ` · ${t.role}` : ''}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteTestimonial(t.id);
                        await loadAll();
                      }}
                      className="text-[#64748B] hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {tab === 'leads' && (
              <div className="space-y-3">
                {leads.length === 0 ? (
                  <p className="bg-white border border-[#E2E8F0] p-10 text-sm text-[#64748B] text-center">Nenhum lead registrado ainda.</p>
                ) : (
                  leads.map((l) => (
                    <div key={l.id} className="bg-white border border-[#E2E8F0] p-5">
                      <p className="text-sm font-semibold text-[#0B3A6E]">{l.name} <span className="font-normal text-[#64748B]">· Destino: {l.brokerId}</span></p>
                      <p className="text-xs text-[#64748B] mb-2">{l.email} · {l.source} · {formatDateBR(l.createdAt)}</p>
                      <p className="text-sm text-[#0F172A]/85">{l.message}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'audit' && (
              <div className="bg-white border border-[#E2E8F0] divide-y divide-[#F0F4F8]">
                {auditLogs.length === 0 ? (
                  <p className="p-10 text-sm text-[#64748B] text-center">Sem registros de auditoria ainda.</p>
                ) : (
                  auditLogs.map((a) => (
                    <div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-semibold text-[#0B3A6E]">{a.action}</span> · {a.summary || a.targetId}
                        <span className="text-[#64748B]"> ({a.actorLabel})</span>
                      </div>
                      <span className="text-[#64748B] tabular-nums">{formatDateBR(a.createdAt)}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'modules' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
                {[
                  { name: 'Firebase Firestore (Multi-Tenant)', status: 'Ativo e conectado', detail: `Projeto: ${FIREBASE_META.projectId} · Database: ${FIREBASE_META.databaseId}` },
                  { name: 'Firebase Auth (Google Login)', status: 'Ativo', detail: 'Isolamento de tenant validado via Security Rules publicadas.' },
                  { name: 'Firebase Storage (Upload de Mídia)', status: 'Configurado', detail: `Bucket: ${FIREBASE_META.storageBucket} (suporta upload resumível com progresso).` },
                  { name: 'IA / E-mail Transacional / Vercel Blob', status: 'Preparados e inativos', detail: 'Camada de repositório desacoplada pronta para ativação com credenciais reais.' },
                ].map((m) => (
                  <div key={m.name} className="bg-white border border-[#E2E8F0] p-6">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#1E6BB8] mb-1">{m.status}</p>
                    <h3 className="font-display text-2xl text-[#0B3A6E] mb-2">{m.name}</h3>
                    <p className="text-xs text-[#64748B] leading-relaxed">{m.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Plan Release / Edit Modal */}
      {planModalBroker && (
        <div
          className="fixed inset-0 z-[100] bg-[#071F3C]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Liberar plano do corretor"
        >
          <form
            onSubmit={handleReleasePlan}
            className="w-full max-w-lg bg-white rounded-3xl border border-[#D6E6F5] shadow-2xl p-6 md:p-8 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#1E6BB8] mb-1">
                  Controle de assinatura
                </p>
                <h2 className="font-display text-3xl text-[#0B3A6E]">
                  {planModalBroker.name}
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">{planModalBroker.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setPlanModalBroker(null)}
                className="w-9 h-9 rounded-full bg-[#F4F8FC] hover:bg-[#E8F1FA] text-[#0B3A6E] flex items-center justify-center cursor-pointer"
                aria-label="Fechar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {planModalBroker.planId && planModalBroker.planMonths && (
              <div className="bg-[#F4F8FC] border border-[#DCE6F2] rounded-2xl p-3.5 text-xs text-[#334155]">
                Solicitação do corretor:{' '}
                <strong className="text-[#0B3A6E]">
                  {BROKER_PLANS[planModalBroker.planId].name}
                </strong>{' '}
                por{' '}
                <strong className="text-[#0B3A6E]">
                  {planModalBroker.planMonths} {planModalBroker.planMonths === 1 ? 'mês' : 'meses'}
                </strong>{' '}
                ({formatBRLExact(planModalBroker.planTotalPrice ?? calcPlanTotal(planModalBroker.planId, planModalBroker.planMonths))})
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#0F172A]">Plano a liberar</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['site_only', 'site_crm', 'site_crm_annual'] as BrokerPlanId[]).map((pid) => {
                  const p = BROKER_PLANS[pid];
                  const active = modalPlanId === pid;
                  const isAnnual = Boolean(p.annualPrice && p.fixedMonths);
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => {
                        setModalPlanId(pid);
                        if (p.fixedMonths) setModalMonths(p.fixedMonths);
                      }}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#0B3A6E] bg-[#F4F8FC]'
                          : 'border-[#DCE6F2] bg-white hover:border-[#1E6BB8]/50'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#0B3A6E]">
                        {isAnnual ? 'Anual Completo' : p.shortName}
                      </p>
                      <p className="text-xs text-[#1E6BB8] font-semibold mt-0.5 tabular-nums">
                        {isAnnual ? `${formatBRLExact(p.annualPrice)}/ano` : `${formatBRLExact(p.monthlyPrice)}/mês`}
                      </p>
                      <p className="text-[10px] text-[#64748B] mt-1">
                        {isAnnual
                          ? '12 meses · Site + CRM'
                          : p.includesCrm
                            ? 'Libera site + CRM'
                            : 'Somente site'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#1E6BB8]" />
                  {modalPlanId === 'site_crm_annual' ? 'Período anual fixo (12 meses)' : 'Meses a liberar (1 a 12)'}
                </label>
                <span className="font-display text-2xl font-semibold text-[#0B3A6E] tabular-nums">
                  {modalPlanId === 'site_crm_annual' ? 12 : modalMonths}{' '}
                  {(modalPlanId === 'site_crm_annual' ? 12 : modalMonths) === 1 ? 'mês' : 'meses'}
                </span>
              </div>
              <input
                type="range"
                min={MIN_PLAN_MONTHS}
                max={MAX_PLAN_MONTHS}
                disabled={modalPlanId === 'site_crm_annual'}
                value={modalPlanId === 'site_crm_annual' ? 12 : modalMonths}
                onChange={(e) => setModalMonths(Number(e.target.value))}
                className="w-full accent-[#0B3A6E] cursor-pointer disabled:opacity-50"
              />
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 6, 9, 12].map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={modalPlanId === 'site_crm_annual'}
                    onClick={() => setModalMonths(q)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer disabled:opacity-50 ${
                      (modalPlanId === 'site_crm_annual' ? 12 : modalMonths) === q
                        ? 'bg-[#0B3A6E] border-[#0B3A6E] text-white'
                        : 'bg-white border-[#D6E6F5] text-[#0B3A6E]'
                    }`}
                  >
                    {q}m
                  </button>
                ))}
              </div>
            </div>

            {planModalBroker.planStatus === 'active' && !isBrokerPlanExpired(planModalBroker) && (
              <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={modalExtend}
                  onChange={(e) => setModalExtend(e.target.checked)}
                  className="accent-[#0B3A6E]"
                />
                <span>Somar estes meses a partir do vencimento atual ({formatDateBR(planModalBroker.planExpiresAt)})</span>
              </label>
            )}

            <div className="rounded-2xl bg-[#E8F1FA]/70 border border-[#D6E6F5] p-4 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0B3A6E]">Total referente ao período</span>
              <span className="font-display text-3xl font-semibold text-[#0B3A6E] tabular-nums">
                {formatBRLExact(calcPlanTotal(modalPlanId, modalMonths))}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPlanModalBroker(null)}
                className="px-5 py-2.5 rounded-full border border-[#D6E6F5] text-xs font-semibold text-[#0B3A6E] hover:bg-[#F4F8FC] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={releasing}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#0B3A6E] hover:bg-[#0A4A8A] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {releasing ? 'Liberando...' : 'Confirmar e liberar painel'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
