import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { subDays } from 'date-fns';
import {
  Calendar,
  ExternalLink,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/Modal';
import { LeadFormModal } from '../components/LeadFormModal';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMContext';
import { useToast } from '../context/ToastContext';
import {
  formatBudgetRange,
  formatCurrencyCompact,
  formatDateBR,
  formatRelativeTime,
  getLeadDealValue,
  isDateOverdue,
  isDateToday,
} from '../lib/formatters';
import { deleteLeadWithRelations, moveLeadStage } from '../services/crmService';
import {
  LEAD_SOURCES,
  type Lead,
  type PipelineStage,
} from '../types/crm';

type QuickFilter = 'todos' | 'quentes' | 'mornos' | 'frios' | 'novos' | 'pendentes';
type PeriodFilter = 'todos' | '7d' | '30d' | '90d';

const TEMP_TEXT_STYLE: Record<string, string> = {
  Quente: 'text-red-600 dark:text-red-400',
  Morno: 'text-amber-600 dark:text-amber-400',
  Frio: 'text-sky-600 dark:text-sky-400',
};

function KanbanCardContent({
  lead,
  stages,
  onOpenProfile,
  onEdit,
  onDelete,
  onMove,
  isOverlay = false,
}: {
  lead: Lead;
  stages: PipelineStage[];
  onOpenProfile: (id: string) => void;
  onEdit: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
  onMove: (lead: Lead, stageKey: string) => void;
  isOverlay?: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const overdue = isDateOverdue(lead.nextFollowUpAt);
  const dueToday = isDateToday(lead.nextFollowUpAt);

  return (
    <div
      className={`rounded-lg border bg-white dark:bg-[#131D31] p-3.5 transition-shadow select-none ${
        isOverlay
          ? 'border-blue-500 shadow-2xl rotate-[1.2deg] w-[280px]'
          : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-sm'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenProfile(lead.id);
          }}
          className="text-left text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 transition-colors leading-snug line-clamp-1"
        >
          {lead.name}
        </button>

        {!isOverlay && (
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((o) => !o);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={`Ações para ${lead.name}`}
              className="p-1 -mr-1 -mt-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                  }}
                />
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute right-0 mt-1 w-48 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1627] shadow-xl py-1 z-30"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenProfile(lead.id);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    Ver perfil completo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(lead);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Pencil className="w-3.5 h-3.5 text-slate-400" />
                    Editar lead
                  </button>
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <p className="px-3 py-1 text-[10px] font-medium text-slate-400">
                    Mover para etapa
                  </p>
                  <div className="max-h-40 overflow-y-auto custom-scrollbar">
                    {stages
                      .filter((s) => s.key !== lead.stage)
                      .map((stage) => (
                        <button
                          key={stage.key}
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onMove(lead, stage.key);
                          }}
                          className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 truncate"
                        >
                          {stage.name}
                        </button>
                      ))}
                  </div>
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(lead);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Metadata cleanly unboxed with typographic separators */}
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
        {lead.propertyType} · {lead.purpose}
        {lead.neighborhood ? ` · ${lead.neighborhood}` : ''}
      </p>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
        <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100 truncate">
          {formatBudgetRange(lead.minPrice, lead.maxPrice)}
        </span>
        <span className={`font-medium shrink-0 ${TEMP_TEXT_STYLE[lead.temperature] || 'text-slate-500'}`}>
          {lead.temperature}
        </span>
      </div>

      <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
        {(lead.phone || lead.whatsapp) && (
          <div className="flex items-center gap-1.5 truncate">
            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="tabular-nums truncate">{lead.phone || lead.whatsapp}</span>
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">{lead.source}</span>
          <span className="shrink-0">{formatRelativeTime(lead.lastContactAt || lead.updatedAt)}</span>
        </div>
        {lead.nextFollowUpAt && (
          <div
            className={`flex items-center gap-1.5 pt-0.5 tabular-nums ${
              overdue
                ? 'text-red-600 dark:text-red-400 font-medium'
                : dueToday
                  ? 'text-amber-600 dark:text-amber-400 font-medium'
                  : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Calendar className="w-3 h-3 shrink-0" />
            <span>
              {overdue ? 'Retorno atrasado: ' : dueToday ? 'Retorno hoje: ' : 'Próximo: '}
              {formatDateBR(lead.nextFollowUpAt)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function DraggableLeadCard(props: {
  lead: Lead;
  stages: PipelineStage[];
  onOpenProfile: (id: string) => void;
  onEdit: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
  onMove: (lead: Lead, stageKey: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: props.lead.id,
    data: { lead: props.lead },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="cursor-grab active:cursor-grabbing touch-manipulation focus:outline-none"
    >
      <KanbanCardContent {...props} />
    </div>
  );
}

function KanbanColumn({
  stage,
  leads,
  allStages,
  onAddLead,
  onOpenProfile,
  onEditLead,
  onDeleteLead,
  onMoveLead,
}: {
  stage: PipelineStage;
  leads: Lead[];
  allStages: PipelineStage[];
  onAddLead: (stageKey: string) => void;
  onOpenProfile: (id: string) => void;
  onEditLead: (lead: Lead) => void;
  onDeleteLead: (lead: Lead) => void;
  onMoveLead: (lead: Lead, stageKey: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.key });
  const totalValue = leads.reduce((sum, l) => sum + getLeadDealValue(l), 0);

  return (
    <div
      ref={setNodeRef}
      className={`w-[288px] shrink-0 flex flex-col rounded-xl border transition-colors max-h-[calc(100vh-240px)] min-h-[420px] ${
        isOver
          ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/20'
          : 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0D1526]'
      }`}
    >
      <div
        className="h-1 w-full rounded-t-xl shrink-0"
        style={{ backgroundColor: stage.color }}
      />
      <div className="px-3.5 py-3 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xs font-bold tracking-wide text-slate-800 dark:text-slate-100 truncate">
            {stage.name}
          </h2>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-xs font-mono-num font-semibold text-slate-500 dark:text-slate-400">
              {leads.length}
            </span>
            <button
              type="button"
              onClick={() => onAddLead(stage.key)}
              aria-label={`Adicionar lead em ${stage.name}`}
              className="p-1 rounded hover:bg-slate-200/80 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400 mt-1">
          {formatCurrencyCompact(totalValue)} em potencial
        </p>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-2.5 space-y-2.5">
        {leads.length === 0 ? (
          <div className="h-24 rounded-lg border border-dashed border-slate-300/70 dark:border-slate-700/70 flex items-center justify-center px-3 text-center">
            <span className="text-xs text-slate-400 dark:text-slate-500">
              Arraste um cliente para esta etapa
            </span>
          </div>
        ) : (
          leads.map((lead) => (
            <DraggableLeadCard
              key={lead.id}
              lead={lead}
              stages={allStages}
              onOpenProfile={onOpenProfile}
              onEdit={onEditLead}
              onDelete={onDeleteLead}
              onMove={onMoveLead}
            />
          ))
        )}
      </div>
    </div>
  );
}

export function PipelinePage() {
  const { user } = useAuth();
  const { leads, stages, stageMap, loading } = useCRM();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [quickFilter, setQuickFilter] = useState<QuickFilter>('todos');
  const [sourceFilter, setSourceFilter] = useState<string>('todas');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('todos');
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [optimisticStages, setOptimisticStages] = useState<Record<string, string>>({});

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [defaultStage, setDefaultStage] = useState<string | undefined>(undefined);
  const [deletingLead, setDeletingLead] = useState<Lead | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor)
  );

  useEffect(() => {
    setOptimisticStages((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const [id, targetStage] of Object.entries(prev)) {
        const real = leads.find((l) => l.id === id);
        if (!real || real.stage === targetStage) {
          delete next[id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [leads]);

  const effectiveLeads = useMemo(() => {
    return leads.map((lead) =>
      optimisticStages[lead.id] ? { ...lead, stage: optimisticStages[lead.id] } : lead
    );
  }, [leads, optimisticStages]);

  const filteredLeads = useMemo(() => {
    const cutoff =
      periodFilter === '7d'
        ? subDays(new Date(), 7)
        : periodFilter === '30d'
          ? subDays(new Date(), 30)
          : periodFilter === '90d'
            ? subDays(new Date(), 90)
            : null;

    return effectiveLeads.filter((lead) => {
      if (quickFilter === 'quentes' && lead.temperature !== 'Quente') return false;
      if (quickFilter === 'mornos' && lead.temperature !== 'Morno') return false;
      if (quickFilter === 'frios' && lead.temperature !== 'Frio') return false;
      if (quickFilter === 'novos' && lead.stage !== 'NOVO_LEAD') return false;
      if (
        quickFilter === 'pendentes' &&
        !(lead.nextFollowUpAt && (isDateOverdue(lead.nextFollowUpAt) || isDateToday(lead.nextFollowUpAt)))
      ) {
        return false;
      }
      if (sourceFilter !== 'todas' && lead.source !== sourceFilter) return false;
      if (cutoff && lead.createdAt && lead.createdAt < cutoff) return false;
      return true;
    });
  }, [effectiveLeads, quickFilter, sourceFilter, periodFilter]);

  const totalPipelineValue = useMemo(
    () =>
      filteredLeads
        .filter((l) => l.stage !== 'PERDIDO')
        .reduce((sum, l) => sum + getLeadDealValue(l), 0),
    [filteredLeads]
  );

  const performMove = async (lead: Lead, targetStageKey: string) => {
    if (!user) return;
    if (!user.emailVerified) {
      notify('Confirme seu e-mail antes de mover leads', 'error');
      return;
    }
    if (lead.stage === targetStageKey) return;

    const prevStage = lead.stage;
    setOptimisticStages((prev) => ({ ...prev, [lead.id]: targetStageKey }));
    try {
      await moveLeadStage(user.uid, lead, targetStageKey, stageMap);
      notify(
        'Etapa atualizada',
        'success',
        `${lead.name} → ${stageMap.get(targetStageKey) || targetStageKey}`
      );
    } catch (error) {
      console.error(error);
      setOptimisticStages((prev) => {
        const next = { ...prev };
        delete next[lead.id];
        return next;
      });
      notify('Não foi possível salvar a movimentação', 'error', `Revertido para ${stageMap.get(prevStage) || prevStage}.`);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const found = effectiveLeads.find((l) => l.id === event.active.id);
    if (found) setActiveLead(found);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveLead(null);
    const { active, over } = event;
    if (!over) return;
    const draggedLead = effectiveLeads.find((l) => l.id === String(active.id));
    if (!draggedLead) return;
    const targetStageKey = String(over.id);
    if (!stages.some((s) => s.key === targetStageKey)) return;
    void performMove(draggedLead, targetStageKey);
  };

  const handleConfirmDelete = async () => {
    if (!user || !deletingLead) return;
    setDeleteLoading(true);
    try {
      await deleteLeadWithRelations(user.uid, deletingLead.id);
      notify('Lead excluído', 'success', deletingLead.name);
      setDeletingLead(null);
    } catch (error) {
      console.error(error);
      notify('Erro ao excluir lead', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const QUICK_FILTERS: Array<{ id: QuickFilter; label: string }> = [
    { id: 'todos', label: 'Todos' },
    { id: 'quentes', label: 'Quentes' },
    { id: 'mornos', label: 'Mornos' },
    { id: 'frios', label: 'Frios' },
    { id: 'novos', label: 'Novos' },
    { id: 'pendentes', label: 'Pendentes' },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Funil de vendas
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {filteredLeads.length} {filteredLeads.length === 1 ? 'oportunidade' : 'oportunidades'} ·{' '}
            {formatCurrencyCompact(totalPipelineValue)} em volume exibido
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingLead(null);
            setDefaultStage(stages[0]?.key);
            setLeadModalOpen(true);
          }}
          style={{ backgroundColor: 'var(--sarmento-accent)' }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo lead
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto max-w-full">
          {QUICK_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setQuickFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                quickFilter === f.id
                  ? 'bg-white dark:bg-[#111A2E] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            aria-label="Filtrar por origem"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          >
            <option value="todas">Todas as origens</option>
            {LEAD_SOURCES.map((source) => (
              <option key={source} value={source}>
                {source}
              </option>
            ))}
          </select>

          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value as PeriodFilter)}
            aria-label="Filtrar por período"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          >
            <option value="todos">Todo o período</option>
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
          </select>
        </div>
      </div>

      {/* Kanban Board */}
      {loading ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="w-[288px] shrink-0 h-[460px] rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-3 overflow-x-auto pb-4 custom-scrollbar items-start">
            {stages.map((stage) => (
              <KanbanColumn
                key={stage.key}
                stage={stage}
                leads={filteredLeads.filter((l) => l.stage === stage.key)}
                allStages={stages}
                onAddLead={(stageKey) => {
                  setEditingLead(null);
                  setDefaultStage(stageKey);
                  setLeadModalOpen(true);
                }}
                onOpenProfile={(id) => navigate(`/leads/${id}`)}
                onEditLead={(lead) => {
                  setEditingLead(lead);
                  setDefaultStage(undefined);
                  setLeadModalOpen(true);
                }}
                onDeleteLead={(lead) => setDeletingLead(lead)}
                onMoveLead={(lead, targetKey) => void performMove(lead, targetKey)}
              />
            ))}
          </div>

          <DragOverlay>
            {activeLead ? (
              <KanbanCardContent
                lead={activeLead}
                stages={stages}
                onOpenProfile={() => {}}
                onEdit={() => {}}
                onDelete={() => {}}
                onMove={() => {}}
                isOverlay
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <LeadFormModal
        open={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setEditingLead(null);
        }}
        editingLead={editingLead}
        defaultStage={defaultStage}
      />

      <ConfirmDialog
        open={Boolean(deletingLead)}
        onClose={() => setDeletingLead(null)}
        onConfirm={() => void handleConfirmDelete()}
        loading={deleteLoading}
        title="Excluir lead"
        description={`Tem certeza que deseja excluir "${deletingLead?.name}"? As tarefas e o histórico vinculados a este cliente também serão removidos permanentemente.`}
      />
    </div>
  );
}
