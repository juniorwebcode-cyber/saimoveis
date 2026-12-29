import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Circle,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog, EmptyState } from '../components/Modal';
import { TaskFormModal } from '../components/TaskFormModal';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMContext';
import { useToast } from '../context/ToastContext';
import {
  formatDateBR,
  getEffectiveTaskStatus,
  isDateThisWeek,
  isDateToday,
  isDateTomorrow,
} from '../lib/formatters';
import { deleteTask, toggleTaskStatus } from '../services/crmService';
import type { Task } from '../types/crm';

type TaskFilter = 'todas' | 'hoje' | 'amanha' | 'semana' | 'atrasadas' | 'concluidas';

const PRIORITY_STYLE: Record<string, string> = {
  Alta: 'text-red-600 dark:text-red-400',
  Média: 'text-amber-600 dark:text-amber-400',
  Baixa: 'text-slate-500 dark:text-slate-400',
};

export function TasksPage() {
  const { user } = useAuth();
  const { tasks, overdueTasks, loading } = useCRM();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<TaskFilter>('todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const effectiveStatus = getEffectiveTaskStatus(task);
      switch (filter) {
        case 'hoje':
          return effectiveStatus !== 'Concluída' && isDateToday(task.dueDate);
        case 'amanha':
          return effectiveStatus !== 'Concluída' && isDateTomorrow(task.dueDate);
        case 'semana':
          return effectiveStatus !== 'Concluída' && isDateThisWeek(task.dueDate);
        case 'atrasadas':
          return effectiveStatus === 'Atrasada';
        case 'concluidas':
          return effectiveStatus === 'Concluída';
        default:
          return true;
      }
    });
  }, [tasks, filter]);

  const handleToggle = async (task: Task) => {
    if (!user) return;
    const isDone = task.status === 'Concluída';
    try {
      await toggleTaskStatus(user.uid, task, isDone ? 'Pendente' : 'Concluída');
      notify(isDone ? 'Tarefa reaberta' : 'Tarefa concluída', 'success', task.title);
    } catch (err) {
      console.error(err);
      notify('Erro ao atualizar tarefa', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setDeleteLoading(true);
    try {
      await deleteTask(deletingTask.id);
      notify('Tarefa excluída', 'success');
      setDeletingTask(null);
    } catch (err) {
      console.error(err);
      notify('Erro ao excluir tarefa', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const FILTERS: Array<{ id: TaskFilter; label: string }> = [
    { id: 'todas', label: 'Todas' },
    { id: 'hoje', label: 'Hoje' },
    { id: 'amanha', label: 'Amanhã' },
    { id: 'semana', label: 'Esta semana' },
    { id: 'atrasadas', label: `Atrasadas (${overdueTasks.length})` },
    { id: 'concluidas', label: 'Concluídas' },
  ];

  return (
    <div className="space-y-5 max-w-[1200px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Tarefas e acompanhamentos
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {tasks.filter((t) => t.status !== 'Concluída').length} pendentes ·{' '}
            {tasks.filter((t) => t.status === 'Concluída').length} concluídas
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
          style={{ backgroundColor: 'var(--sarmento-accent)' }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Nova tarefa
        </button>
      </div>

      {overdueTasks.length > 0 && filter !== 'atrasadas' && (
        <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              Você possui <strong>{overdueTasks.length}</strong>{' '}
              {overdueTasks.length === 1 ? 'tarefa atrasada' : 'tarefas atrasadas'} precisando de atenção.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFilter('atrasadas')}
            className="text-xs font-semibold text-red-700 dark:text-red-300 hover:underline whitespace-nowrap"
          >
            Ver atrasadas
          </button>
        </div>
      )}

      <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto max-w-full w-fit">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filter === f.id
                ? 'bg-white dark:bg-[#111A2E] text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800/60" />
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <EmptyState
            icon={<CheckSquare className="w-6 h-6" />}
            title="Nenhuma tarefa nesta visualização"
            description="Organize retornos, ligações, visitas e envios de proposta vinculados diretamente aos seus clientes."
            actionLabel="Agendar tarefa"
            onAction={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredTasks.map((task) => {
              const status = getEffectiveTaskStatus(task);
              const isDone = status === 'Concluída';
              const isOverdue = status === 'Atrasada';

              return (
                <div
                  key={task.id}
                  className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => void handleToggle(task)}
                      aria-label={isDone ? 'Reabrir tarefa' : 'Marcar como concluída'}
                      className="mt-0.5 text-slate-400 hover:text-emerald-600 transition-colors shrink-0"
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold ${
                          isDone
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          {task.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span
                          className={`inline-flex items-center gap-1 tabular-nums ${
                            isOverdue ? 'text-red-600 dark:text-red-400 font-semibold' : ''
                          }`}
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDateBR(task.dueDate)}
                          {task.dueTime ? ` às ${task.dueTime}` : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-medium ${PRIORITY_STYLE[task.priority] || ''}`}>
                          Prioridade {task.priority.toLowerCase()}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{status}</span>
                        {task.leadId && task.leadName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={() => navigate(`/leads/${task.leadId}`)}
                              className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                            >
                              {task.leadName}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setModalOpen(true);
                      }}
                      aria-label="Editar tarefa"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingTask(task)}
                      aria-label="Excluir tarefa"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TaskFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        editingTask={editingTask}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={() => void handleConfirmDelete()}
        loading={deleteLoading}
        title="Excluir tarefa"
        description={`Deseja excluir permanentemente a tarefa "${deletingTask?.title}"?`}
      />
    </div>
  );
}
