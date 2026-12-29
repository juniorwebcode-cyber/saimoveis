import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  ExternalLink,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { ConfirmDialog, EmptyState } from '../components/Modal';
import { LeadFormModal } from '../components/LeadFormModal';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMContext';
import { useToast } from '../context/ToastContext';
import {
  buildWhatsAppUrl,
  exportLeadsToCSV,
  formatBudgetRange,
  formatDateBR,
  isDateOverdue,
} from '../lib/formatters';
import { deleteLeadWithRelations } from '../services/crmService';
import { LEAD_SOURCES, TEMPERATURES, type Lead } from '../types/crm';

const TEMP_COLOR: Record<string, string> = {
  Quente: 'text-red-600 dark:text-red-400',
  Morno: 'text-amber-600 dark:text-amber-400',
  Frio: 'text-sky-600 dark:text-sky-400',
};

export function LeadsPage() {
  const { user } = useAuth();
  const { leads, stages, stageMap, stageColorMap, loading } = useCRM();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('todas');
  const [tempFilter, setTempFilter] = useState('todas');
  const [sourceFilter, setSourceFilter] = useState('todas');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [deletingLead, setDeletingLead] = useState<Lead | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (stageFilter !== 'todas' && lead.stage !== stageFilter) return false;
      if (tempFilter !== 'todas' && lead.temperature !== tempFilter) return false;
      if (sourceFilter !== 'todas' && lead.source !== sourceFilter) return false;
      if (q) {
        const hay = [
          lead.name,
          lead.phone,
          lead.whatsapp,
          lead.email,
          lead.city,
          lead.neighborhood,
          lead.desiredRegion,
          lead.propertyType,
          lead.source,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, search, stageFilter, tempFilter, sourceFilter]);

  const handleConfirmDelete = async () => {
    if (!user || !deletingLead) return;
    setDeleteLoading(true);
    try {
      await deleteLeadWithRelations(user.uid, deletingLead.id);
      notify('Lead excluído com sucesso', 'success', deletingLead.name);
      setDeletingLead(null);
    } catch (err) {
      console.error(err);
      notify('Erro ao excluir lead', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Leads e clientes
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {filteredLeads.length} de {leads.length} registros exibidos
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {leads.length > 0 && (
            <button
              type="button"
              onClick={() => exportLeadsToCSV(filteredLeads, stages)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Exportar CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingLead(null);
              setModalOpen(true);
            }}
            style={{ backgroundColor: 'var(--sarmento-accent)' }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo lead
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por nome, telefone, e-mail, bairro ou região..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          aria-label="Filtrar por etapa"
          className="lg:col-span-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
        >
          <option value="todas">Todas as etapas</option>
          {stages.map((s) => (
            <option key={s.key} value={s.key}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={tempFilter}
          onChange={(e) => setTempFilter(e.target.value)}
          aria-label="Filtrar por temperatura"
          className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
        >
          <option value="todas">Temperatura</option>
          {TEMPERATURES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          aria-label="Filtrar por origem"
          className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
        >
          <option value="todas">Origem</option>
          {LEAD_SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800/60" />
            ))}
          </div>
        ) : filteredLeads.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title={leads.length === 0 ? 'Nenhum lead cadastrado ainda' : 'Nenhum resultado para os filtros'}
            description={
              leads.length === 0
                ? 'Adicione seu primeiro cliente para começar a acompanhar propostas, visitas e follow-ups.'
                : 'Tente limpar os termos de busca ou selecionar outra etapa.'
            }
            actionLabel={leads.length === 0 ? 'Cadastrar lead' : 'Limpar filtros'}
            onAction={() => {
              if (leads.length === 0) {
                setEditingLead(null);
                setModalOpen(true);
              } else {
                setSearch('');
                setStageFilter('todas');
                setTempFilter('todas');
                setSourceFilter('todas');
              }
            }}
          />
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1526]">
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Cliente
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Interesse
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Etapa
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Temperatura
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                    Orçamento
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Próximo retorno
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredLeads.map((lead) => {
                  const stageName = stageMap.get(lead.stage) || lead.stage;
                  const stageColor = stageColorMap.get(lead.stage) || '#64748B';
                  const overdue = isDateOverdue(lead.nextFollowUpAt);
                  const waUrl = buildWhatsAppUrl(lead.whatsapp || lead.phone, lead.name);

                  return (
                    <tr
                      key={lead.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => navigate(`/leads/${lead.id}`)}
                          className="text-left group"
                        >
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                            {lead.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                            {lead.phone || lead.whatsapp || lead.email || 'Sem contato'} · {lead.source}
                          </p>
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-sm text-slate-800 dark:text-slate-200">
                          {lead.propertyType} · {lead.purpose}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {[lead.neighborhood, lead.city].filter(Boolean).join(', ') || lead.desiredRegion || 'Região aberta'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className="text-xs font-semibold"
                          style={{ color: stageColor }}
                        >
                          {stageName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-xs font-medium ${TEMP_COLOR[lead.temperature] || 'text-slate-500'}`}>
                          {lead.temperature}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num text-xs font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatBudgetRange(lead.minPrice, lead.maxPrice)}
                      </td>
                      <td className="py-3.5 px-4 text-xs tabular-nums whitespace-nowrap">
                        <span
                          className={
                            overdue
                              ? 'text-red-600 dark:text-red-400 font-medium'
                              : 'text-slate-600 dark:text-slate-300'
                          }
                        >
                          {lead.nextFollowUpAt ? formatDateBR(lead.nextFollowUpAt) : '—'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Abrir WhatsApp"
                              aria-label={`WhatsApp de ${lead.name}`}
                              className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => navigate(`/leads/${lead.id}`)}
                            title="Ver perfil"
                            aria-label={`Ver perfil de ${lead.name}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLead(lead);
                              setModalOpen(true);
                            }}
                            title="Editar"
                            aria-label={`Editar ${lead.name}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingLead(lead)}
                            title="Excluir"
                            aria-label={`Excluir ${lead.name}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <LeadFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingLead(null);
        }}
        editingLead={editingLead}
      />

      <ConfirmDialog
        open={Boolean(deletingLead)}
        onClose={() => setDeletingLead(null)}
        onConfirm={() => void handleConfirmDelete()}
        loading={deleteLoading}
        title="Excluir cliente"
        description={`Deseja excluir permanentemente "${deletingLead?.name}" e todos os registros de histórico e tarefas relacionados?`}
      />
    </div>
  );
}
