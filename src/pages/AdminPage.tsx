import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, ShieldOff, Users, Briefcase, CheckSquare } from 'lucide-react';
import { EmptyState } from '../components/Modal';
import { useCRM } from '../context/CRMContext';
import { useToast } from '../context/ToastContext';
import { formatCurrencyCompact, getInitials, getLeadDealValue } from '../lib/formatters';
import {
  fetchAdminOverview,
  grantAdminAccess,
  revokeAdminAccess,
} from '../services/crmService';
import { ADMIN_EMAIL, type Lead, type Task, type UserProfile } from '../types/crm';

export function AdminPage() {
  const { isAdmin, stageMap } = useCRM();
  const { notify } = useToast();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [adminUids, setAdminUids] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchAdminOverview();
      setUsers(result.users);
      setLeads(result.leads);
      setTasks(result.tasks);
      setAdminUids(new Set(result.admins.map((a) => a.userId)));
    } catch (error) {
      console.error(error);
      notify('Erro ao carregar visão administrativa', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (isAdmin) {
      void loadData();
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadData]);

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto py-16">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E]">
          <EmptyState
            icon={<ShieldOff className="w-6 h-6" />}
            title="Acesso restrito ao administrador"
            description={`Esta área é exclusiva para a conta administradora verificada (${ADMIN_EMAIL}) ou usuários autorizados em /admins.`}
          />
        </div>
      </div>
    );
  }

  const toggleAdmin = async (broker: UserProfile) => {
    if (broker.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      notify('A conta principal de administração não pode ser removida', 'info');
      return;
    }
    setBusyUid(broker.id);
    try {
      if (adminUids.has(broker.id)) {
        await revokeAdminAccess(broker.id);
        setAdminUids((prev) => {
          const next = new Set(prev);
          next.delete(broker.id);
          return next;
        });
        notify('Permissão de administrador revogada', 'success', broker.name);
      } else {
        await grantAdminAccess({
          userId: broker.id,
          email: broker.email,
          name: broker.name,
        });
        setAdminUids((prev) => new Set(prev).add(broker.id));
        notify('Acesso de administrador concedido', 'success', broker.name);
      }
    } catch (err) {
      console.error(err);
      notify('Não foi possível alterar a permissão', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const totalVolume = leads
    .filter((l) => l.stage !== 'PERDIDO')
    .reduce((sum, l) => sum + getLeadDealValue(l), 0);

  return (
    <div className="max-w-[1320px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Administração do sistema
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Visão consolidada de todos os corretores, leads e tarefas do SARMENTO IMÓVEIS.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </button>
      </div>

      {/* Global Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
        <div className="bg-white dark:bg-[#111A2E] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> Corretores ativos
          </p>
          <p className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
            {users.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111A2E] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5" /> Total de leads
          </p>
          <p className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
            {leads.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111A2E] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <CheckSquare className="w-3.5 h-3.5" /> Tarefas registradas
          </p>
          <p className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
            {tasks.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111A2E] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Volume global em carteira
          </p>
          <p className="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-2">
            {formatCurrencyCompact(totalVolume)}
          </p>
        </div>
      </section>

      {/* Brokers Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Corretores e permissões
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-slate-50/70 dark:bg-[#0D1526] border-b border-slate-100 dark:border-slate-800">
                <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Corretor
                </th>
                <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Telefone
                </th>
                <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  Leads
                </th>
                <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Perfil
                </th>
                <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  Ação
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((broker) => {
                const isRoot = broker.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
                const brokerIsAdmin = isRoot || adminUids.has(broker.id);
                const leadCount = leads.filter((l) => l.userId === broker.id).length;

                return (
                  <tr key={broker.id}>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#0C1E3C] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                          {getInitials(broker.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {broker.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {broker.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {broker.phone || '—'}
                    </td>
                    <td className="py-3.5 px-5 text-sm text-right font-mono-num text-slate-800 dark:text-slate-200">
                      {leadCount}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-medium">
                      {brokerIsAdmin ? (
                        <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {isRoot ? 'Administrador principal' : 'Administrador'}
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">Corretor</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {!isRoot ? (
                        <button
                          type="button"
                          disabled={busyUid === broker.id}
                          onClick={() => void toggleAdmin(broker)}
                          className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 disabled:opacity-50"
                        >
                          {brokerIsAdmin ? 'Remover admin' : 'Tornar admin'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Fixo</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 px-5 text-center text-sm text-slate-500">
                    Nenhum corretor cadastrado ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Global Leads Snapshot */}
      {leads.length > 0 && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Todos os leads do sistema ({leads.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-slate-50/70 dark:bg-[#0D1526] border-b border-slate-100 dark:border-slate-800">
                  <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Cliente
                  </th>
                  <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Corretor
                  </th>
                  <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Etapa
                  </th>
                  <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                    Valor estimado
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {leads.slice(0, 50).map((lead) => {
                  const owner = users.find((u) => u.id === lead.userId);
                  return (
                    <tr key={lead.id}>
                      <td className="py-3 px-5 text-sm font-medium text-slate-900 dark:text-slate-100">
                        {lead.name}
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-500 dark:text-slate-400">
                        {owner?.name || lead.assignedTo || '—'}
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-600 dark:text-slate-300">
                        {stageMap.get(lead.stage) || lead.stage}
                      </td>
                      <td className="py-3 px-5 text-sm text-right font-mono-num text-slate-900 dark:text-slate-100">
                        {formatCurrencyCompact(getLeadDealValue(lead))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
