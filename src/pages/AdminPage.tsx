import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, ExternalLink, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { SALogo, downloadLogoAsset } from '../components/SALogo';
import { useAuth } from '../context/AuthContext';
import {
  deleteTestimonial,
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
import { extractErrorMessage, formatBRL, formatDateBR } from '../lib/utils';
import { updatePageSEO } from '../lib/seo';
import type {
  AuditLogRecord,
  BrokerPrivate,
  BrokerStatus,
  LeadRecord,
  PlatformConfig,
  PropertyRecord,
  TestimonialRecord,
} from '../types/domain';
import { useToast } from '../components/Toast';

type AdminTab = 'overview' | 'brokers' | 'properties' | 'config' | 'testimonials' | 'leads' | 'audit' | 'modules';

export function AdminPage() {
  const { user, authReady, isAdmin, platformConfig, refreshPlatformConfig, signOut } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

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

  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] bg-[#F7F9FC] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white border border-[#D6E6F5] p-10 text-center">
          <ShieldCheck className="w-8 h-8 text-[#0B3A6E] mx-auto mb-4" />
          <h1 className="font-display text-3xl text-[#0B3A6E] mb-3">Acesso restrito ao Super-Admin</h1>
          <p className="text-sm text-[#64748B] mb-6">
            Esta área é exclusiva para administradores autorizados da SA Imóveis.
          </p>
          <Link to="/painel" className="inline-flex px-6 py-2.5 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full">
            Voltar ao meu painel
          </Link>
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

  const activeBrokers = brokers.filter((b) => b.status === 'active').length;
  const pendingBrokers = brokers.filter((b) => b.status === 'pending').length;
  const suspendedBrokers = brokers.filter((b) => b.status === 'suspended').length;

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
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Corretores ativos', val: activeBrokers },
                  { label: 'Pendentes', val: pendingBrokers },
                  { label: 'Suspensos', val: suspendedBrokers },
                  { label: 'Imóveis totais', val: properties.length },
                  { label: 'Leads totais', val: leads.length },
                ].map((k) => (
                  <div key={k.label} className="bg-white border border-[#E2E8F0] p-6">
                    <p className="text-[11px] tracking-[0.12em] uppercase text-[#64748B] mb-2">{k.label}</p>
                    <p className="font-display text-4xl text-[#0B3A6E] tabular-nums">{k.val}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === 'brokers' && (
              <div className="bg-white border border-[#E2E8F0] overflow-x-auto">
                {brokers.length === 0 ? (
                  <p className="p-10 text-sm text-[#64748B] text-center">Nenhum corretor cadastrado ainda.</p>
                ) : (
                  <table className="w-full text-left text-sm min-w-[720px]">
                    <thead className="bg-[#F7F9FC] border-b border-[#E2E8F0] text-[11px] uppercase tracking-[0.12em] text-[#64748B]">
                      <tr>
                        <th className="py-3 px-4">Corretor</th>
                        <th className="py-3 px-4">Slug / CRECI</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F4F8]">
                      {brokers.map((b) => (
                        <tr key={b.ownerUid}>
                          <td className="py-3 px-4">
                            <p className="font-medium text-[#0F172A]">{b.name}</p>
                            <p className="text-xs text-[#64748B]">{b.email}</p>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#64748B]">
                            /corretor/{b.slug}{b.creci ? ` · ${b.creci}` : ''}
                          </td>
                          <td className="py-3 px-4 text-xs font-medium text-[#0B3A6E] capitalize">{b.status}</td>
                          <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                            {b.status !== 'active' && (
                              <button type="button" onClick={() => void handleBrokerStatus(b.ownerUid, 'active')} className="text-xs font-semibold text-[#0B3A6E] hover:underline cursor-pointer">
                                Aprovar/Ativar
                              </button>
                            )}
                            {b.status !== 'suspended' && (
                              <button type="button" onClick={() => void handleBrokerStatus(b.ownerUid, 'suspended')} className="text-xs text-amber-800 hover:underline cursor-pointer">
                                Suspender
                              </button>
                            )}
                            <Link to={`/corretor/${b.slug}`} className="inline-flex items-center gap-1 text-xs text-[#1E6BB8] hover:underline">
                              Site
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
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
    </div>
  );
}
