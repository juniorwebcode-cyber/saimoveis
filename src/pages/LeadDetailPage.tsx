import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/Modal';
import { LeadFormModal } from '../components/LeadFormModal';
import { TaskFormModal } from '../components/TaskFormModal';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMContext';
import { useToast } from '../context/ToastContext';
import {
  buildWhatsAppUrl,
  formatBudgetRange,
  formatDateBR,
  formatDateTimeBR,
  getEffectiveTaskStatus,
  isDateOverdue,
} from '../lib/formatters';
import {
  addLeadHistoryEntry,
  deleteLeadWithRelations,
  moveLeadStage,
  toggleTaskStatus,
} from '../services/crmService';
import type { HistoryAction } from '../types/crm';

const ACTION_LABELS: Record<HistoryAction, string> = {
  CADASTRO: 'Cadastro',
  CONTATO: 'Contato registrado',
  ETAPA: 'Alteração de etapa',
  VISITA: 'Visita',
  PROPOSTA: 'Proposta',
  OBSERVACAO: 'Observação',
  TAREFA: 'Tarefa',
  EDICAO: 'Atualização cadastral',
};

const TEMP_COLOR: Record<string, string> = {
  Quente: 'text-red-600 dark:text-red-400',
  Morno: 'text-amber-600 dark:text-amber-400',
  Frio: 'text-sky-600 dark:text-sky-400',
};

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { leads, tasks, history, stages, stageMap, stageColorMap, loading } = useCRM();
  const { notify } = useToast();

  const lead = useMemo(() => leads.find((l) => l.id === id) || null, [leads, id]);
  const leadHistory = useMemo(
    () => history.filter((h) => h.leadId === id),
    [history, id]
  );
  const leadTasks = useMemo(
    () => tasks.filter((t) => t.leadId === id),
    [tasks, id]
  );

  const [editOpen, setEditOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [noteAction, setNoteAction] = useState<HistoryAction>('CONTATO');
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-4 animate-pulse">
        <div className="h-8 w-40 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-48 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center">
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Cliente não encontrado
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          O registro pode ter sido excluído ou pertence a outra conta.
        </p>
        <button
          type="button"
          onClick={() => navigate('/leads')}
          className="mt-6 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#0C1E3C] text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para leads
        </button>
      </div>
    );
  }

  const waUrl = buildWhatsAppUrl(lead.whatsapp || lead.phone, lead.name);
  const overdueFollowUp = isDateOverdue(lead.nextFollowUpAt);

  const handleStageChange = async (newStageKey: string) => {
    if (!user || newStageKey === lead.stage) return;
    try {
      await moveLeadStage(user.uid, lead, newStageKey, stageMap);
      notify(
        'Etapa atualizada',
        'success',
        `Movido para "${stageMap.get(newStageKey) || newStageKey}".`
      );
    } catch (err) {
      console.error(err);
      notify('Erro ao alterar etapa', 'error');
    }
  };

  const handleAddHistory = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !noteText.trim()) return;
    setSavingNote(true);
    try {
      await addLeadHistoryEntry(user.uid, lead, noteAction, noteText.trim());
      setNoteText('');
      notify('Registro adicionado à linha do tempo', 'success');
    } catch (err) {
      console.error(err);
      notify('Erro ao registrar atividade', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDelete = async () => {
    if (!user) return;
    setDeleting(true);
    try {
      await deleteLeadWithRelations(user.uid, lead.id);
      notify('Lead excluído', 'success', lead.name);
      navigate('/leads');
    } catch (err) {
      console.error(err);
      notify('Erro ao excluir lead', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Voltar
      </button>

      {/* Header Card */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span
                className="font-semibold"
                style={{ color: stageColorMap.get(lead.stage) || '#2563EB' }}
              >
                {stageMap.get(lead.stage) || lead.stage}
              </span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${TEMP_COLOR[lead.temperature] || ''}`}>
                Lead {lead.temperature.toLowerCase()}
              </span>
              <span aria-hidden="true">·</span>
              <span>Origem: {lead.source}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Cadastrado em {formatDateBR(lead.createdAt)}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-2">
              {lead.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
              {(lead.phone || lead.whatsapp) && (
                <a
                  href={`tel:${lead.phone || lead.whatsapp}`}
                  className="inline-flex items-center gap-1.5 hover:text-blue-700 dark:hover:text-blue-400 tabular-nums"
                >
                  <Phone className="w-4 h-4 text-slate-400" />
                  {lead.phone || lead.whatsapp}
                </a>
              )}
              {lead.email && (
                <a
                  href={`mailto:${lead.email}`}
                  className="inline-flex items-center gap-1.5 hover:text-blue-700 dark:hover:text-blue-400"
                >
                  <Mail className="w-4 h-4 text-slate-400" />
                  {lead.email}
                </a>
              )}
              {(lead.city || lead.neighborhood) && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  {[lead.neighborhood, lead.city].filter(Boolean).join(', ')}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() => setTaskModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Tarefa
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Pencil className="w-4 h-4" />
              Editar
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              aria-label="Excluir lead"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-900 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Direct Stage Selector Bar */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <label
              htmlFor="detail-stage"
              className="text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              Etapa atual:
            </label>
            <select
              id="detail-stage"
              value={lead.stage}
              onChange={(e) => void handleStageChange(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1526] px-3 py-1.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            >
              {stages.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div
            className={`inline-flex items-center gap-1.5 text-xs tabular-nums ${
              overdueFollowUp
                ? 'text-red-600 dark:text-red-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            {lead.nextFollowUpAt
              ? `${overdueFollowUp ? 'Follow-up atrasado: ' : 'Próximo acompanhamento: '}${formatDateBR(lead.nextFollowUpAt)}`
              : 'Sem próximo acompanhamento agendado'}
          </div>
        </div>
      </section>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Details Column */}
        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Interesse imobiliário
            </h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Tipo de imóvel</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {lead.propertyType}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Finalidade</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {lead.purpose}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Orçamento</dt>
                <dd className="font-mono-num font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {formatBudgetRange(lead.minPrice, lead.maxPrice)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Quartos</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {lead.bedrooms}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Vagas de garagem</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {lead.parkingSpaces}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Região desejada</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {lead.desiredRegion || 'Não especificada'}
                </dd>
              </div>
              {lead.features && (
                <div className="col-span-2">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">
                    Características desejadas
                  </dt>
                  <dd className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                    {lead.features}
                  </dd>
                </div>
              )}
              <div className="col-span-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Responsável</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {lead.assignedTo || 'Não atribuído'}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Observações</dt>
                <dd className="text-slate-700 dark:text-slate-300 mt-1 whitespace-pre-line leading-relaxed">
                  {lead.notes || 'Nenhuma observação cadastrada.'}
                </dd>
              </div>
            </dl>
          </section>

          {/* Linked Tasks */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tarefas vinculadas ({leadTasks.length})
              </h2>
              <button
                type="button"
                onClick={() => setTaskModalOpen(true)}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {leadTasks.length === 0 ? (
                <p className="px-5 py-8 text-xs text-slate-500 dark:text-slate-400 text-center">
                  Nenhuma tarefa vinculada a este cliente.
                </p>
              ) : (
                leadTasks.map((task) => {
                  const status = getEffectiveTaskStatus(task);
                  const isDone = status === 'Concluída';
                  return (
                    <div key={task.id} className="px-5 py-3 flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          user &&
                          void toggleTaskStatus(
                            user.uid,
                            task,
                            isDone ? 'Pendente' : 'Concluída'
                          )
                        }
                        aria-label={isDone ? 'Reabrir tarefa' : 'Concluir tarefa'}
                        className="mt-0.5 text-slate-400 hover:text-emerald-600 transition-colors shrink-0"
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium ${
                            isDone
                              ? 'line-through text-slate-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p
                          className={`text-xs mt-0.5 tabular-nums ${
                            status === 'Atrasada'
                              ? 'text-red-600 dark:text-red-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {formatDateBR(task.dueDate)}
                          {task.dueTime ? ` às ${task.dueTime}` : ''} · {status}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Right Timeline Column */}
        <div className="lg:col-span-7 space-y-5">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Registrar nova interação
            </h2>
            <form onSubmit={handleAddHistory} className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['CONTATO', 'VISITA', 'PROPOSTA', 'OBSERVACAO'] as HistoryAction[]).map(
                  (action) => (
                    <button
                      key={action}
                      type="button"
                      onClick={() => setNoteAction(action)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                        noteAction === action
                          ? 'bg-[#0C1E3C] text-white dark:bg-blue-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {ACTION_LABELS[action]}
                    </button>
                  )
                )}
              </div>
              <textarea
                rows={3}
                required
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Descreva o contato realizado, retorno da visita, condições da proposta ou observação..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1526] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingNote || !noteText.trim()}
                  style={{ backgroundColor: 'var(--sarmento-accent)' }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white hover:opacity-90 disabled:opacity-60 transition-opacity"
                >
                  <Send className="w-3.5 h-3.5" />
                  {savingNote ? 'Registrando...' : 'Registrar na linha do tempo'}
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-5">
              Linha do tempo
            </h2>
            {leadHistory.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                Ainda não há movimentações registradas para este cliente.
              </p>
            ) : (
              <ol className="relative border-l border-slate-200 dark:border-slate-800 ml-2 space-y-6">
                {leadHistory.map((item) => (
                  <li key={item.id} className="pl-6 relative">
                    <span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#0C1E3C] dark:bg-blue-500 ring-4 ring-white dark:ring-[#111A2E]" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {ACTION_LABELS[item.action] || item.action}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {formatDateTimeBR(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>

      <LeadFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingLead={lead}
      />
      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        defaultLeadId={lead.id}
      />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void handleDelete()}
        loading={deleting}
        title="Excluir cliente"
        description={`Tem certeza que deseja excluir "${lead.name}" e todo o histórico associado?`}
      />
    </div>
  );
}
