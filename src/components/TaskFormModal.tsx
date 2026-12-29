import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMContext';
import { useToast } from '../context/ToastContext';
import { toISODateInput } from '../lib/formatters';
import { validateTaskForm } from '../lib/validation';
import { createTask, updateTask } from '../services/crmService';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskFormValues,
  type TaskPriority,
  type TaskStatus,
} from '../types/crm';
import { Modal } from './Modal';

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTask?: Task | null;
  defaultLeadId?: string;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 transition-colors';

const LABEL_CLASS =
  'block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5';

export function TaskFormModal({
  open,
  onClose,
  editingTask,
  defaultLeadId,
}: TaskFormModalProps) {
  const { user } = useAuth();
  const { leads } = useCRM();
  const { notify } = useToast();

  const buildInitial = (): TaskFormValues => {
    if (editingTask) {
      return {
        leadId: editingTask.leadId,
        leadName: editingTask.leadName,
        title: editingTask.title,
        description: editingTask.description,
        dueDate: editingTask.dueDate,
        dueTime: editingTask.dueTime,
        priority: editingTask.priority,
        status: editingTask.status,
      };
    }

    const linkedLead = defaultLeadId ? leads.find((l) => l.id === defaultLeadId) : null;
    return {
      leadId: linkedLead?.id || '',
      leadName: linkedLead?.name || '',
      title: '',
      description: '',
      dueDate: toISODateInput(),
      dueTime: '10:00',
      priority: 'Média',
      status: 'Pendente',
    };
  };

  const [values, setValues] = useState<TaskFormValues>(buildInitial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(buildInitial());
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingTask?.id, defaultLeadId]);

  const handleLeadChange = (leadId: string) => {
    const found = leads.find((l) => l.id === leadId);
    setValues((prev) => ({
      ...prev,
      leadId,
      leadName: found?.name || '',
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!user.emailVerified) {
      setError('Verifique seu e-mail antes de salvar tarefas.');
      return;
    }

    const errMsg = validateTaskForm(values);
    if (errMsg) {
      setError(errMsg);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      if (editingTask) {
        await updateTask(editingTask, values);
        notify('Tarefa atualizada', 'success', values.title);
      } else {
        await createTask(user.uid, values);
        notify('Tarefa agendada', 'success', values.title);
      }
      onClose();
    } catch (err) {
      console.error(err);
      setError('Não foi possível salvar a tarefa.');
      notify('Erro ao salvar tarefa', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? 'Editar tarefa' : 'Nova tarefa / acompanhamento'}
      subtitle="Vincule a um cliente para manter o histórico sempre atualizado."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div>
          <label className={LABEL_CLASS} htmlFor="task-title">
            Título *
          </label>
          <input
            id="task-title"
            type="text"
            required
            value={values.title}
            onChange={(e) => setValues((p) => ({ ...p, title: e.target.value }))}
            placeholder="Ex.: Confirmar visita ao apartamento no Itaim"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className={LABEL_CLASS} htmlFor="task-lead">
            Cliente relacionado
          </label>
          <select
            id="task-lead"
            value={values.leadId}
            onChange={(e) => handleLeadChange(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">Sem cliente específico</option>
            {leads.map((lead) => (
              <option key={lead.id} value={lead.id}>
                {lead.name} {lead.neighborhood ? `· ${lead.neighborhood}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS} htmlFor="task-date">
              Data *
            </label>
            <input
              id="task-date"
              type="date"
              required
              value={values.dueDate}
              onChange={(e) => setValues((p) => ({ ...p, dueDate: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS} htmlFor="task-time">
              Horário
            </label>
            <input
              id="task-time"
              type="time"
              value={values.dueTime}
              onChange={(e) => setValues((p) => ({ ...p, dueTime: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS} htmlFor="task-priority">
              Prioridade
            </label>
            <select
              id="task-priority"
              value={values.priority}
              onChange={(e) =>
                setValues((p) => ({ ...p, priority: e.target.value as TaskPriority }))
              }
              className={INPUT_CLASS}
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS} htmlFor="task-status">
              Status
            </label>
            <select
              id="task-status"
              value={values.status}
              onChange={(e) =>
                setValues((p) => ({ ...p, status: e.target.value as TaskStatus }))
              }
              className={INPUT_CLASS}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={LABEL_CLASS} htmlFor="task-desc">
            Descrição
          </label>
          <textarea
            id="task-desc"
            rows={3}
            value={values.description}
            onChange={(e) => setValues((p) => ({ ...p, description: e.target.value }))}
            placeholder="Detalhes do contato, endereço da visita ou documentos necessários..."
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{ backgroundColor: 'var(--sarmento-accent)' }}
            className="px-5 py-2 text-sm font-medium rounded-lg text-white hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap"
          >
            {saving ? 'Salvando...' : editingTask ? 'Salvar tarefa' : 'Criar tarefa'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
