import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format, startOfMonth, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Kanban,
  MessageCircle,
  Plus,
  Users,
} from 'lucide-react';
import { EmptyState } from '../components/Modal';
import { LeadFormModal } from '../components/LeadFormModal';
import { useCRM } from '../context/CRMContext';
import {
  buildWhatsAppUrl,
  formatCurrencyCompact,
  formatDateBR,
  formatRelativeTime,
  getLeadDealValue,
  isDateOverdue,
  isDateToday,
} from '../lib/formatters';

export function DashboardPage() {
  const {
    leads,
    tasks,
    history,
    stages,
    stageMap,
    attentionLeads,
    overdueTasks,
    loading,
  } = useCRM();
  const navigate = useNavigate();
  const [newLeadOpen, setNewLeadOpen] = useState(false);

  const metrics = useMemo(() => {
    const countStage = (key: string) => leads.filter((l) => l.stage === key).length;
    const total = leads.length;
    const novos = countStage('NOVO_LEAD');
    const emAtendimento = countStage('EM_ATENDIMENTO') + countStage('PRIMEIRO_CONTATO');
    const quentes = leads.filter(
      (l) => l.temperature === 'Quente' && l.stage !== 'VENDA_FECHADA' && l.stage !== 'PERDIDO'
    ).length;
    const visitasAgendadas = countStage('VISITA_AGENDADA');
    const propostasEnviadas = countStage('PROPOSTA_ENVIADA');
    const emNegociacao = countStage('EM_NEGOCIACAO');
    const vendasFechadas = countStage('VENDA_FECHADA');
    const perdidos = countStage('PERDIDO');
    const followUpsPendentes =
      tasks.filter((t) => t.status !== 'Concluída').length +
      leads.filter(
        (l) =>
          l.stage !== 'VENDA_FECHADA' &&
          l.stage !== 'PERDIDO' &&
          l.nextFollowUpAt &&
          (isDateOverdue(l.nextFollowUpAt) || isDateToday(l.nextFollowUpAt))
      ).length;

    const pipelineValue = leads
      .filter((l) => l.stage !== 'PERDIDO' && l.stage !== 'VENDA_FECHADA')
      .reduce((sum, l) => sum + getLeadDealValue(l), 0);

    const closedValue = leads
      .filter((l) => l.stage === 'VENDA_FECHADA')
      .reduce((sum, l) => sum + getLeadDealValue(l), 0);

    const conversionRate = total > 0 ? Math.round((vendasFechadas / total) * 1000) / 10 : 0;

    return {
      total,
      novos,
      emAtendimento,
      quentes,
      visitasAgendadas,
      propostasEnviadas,
      emNegociacao,
      vendasFechadas,
      perdidos,
      followUpsPendentes,
      pipelineValue,
      closedValue,
      conversionRate,
    };
  }, [leads, tasks]);

  const monthlyData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, i) => startOfMonth(subMonths(new Date(), 5 - i)));
    return months.map((monthStart) => {
      const key = format(monthStart, 'yyyy-MM');
      const monthLeads = leads.filter(
        (l) => l.createdAt && format(l.createdAt, 'yyyy-MM') === key
      );
      const negotiations = monthLeads.filter((l) =>
        ['VISITA_AGENDADA', 'VISITA_REALIZADA', 'PROPOSTA_ENVIADA', 'EM_NEGOCIACAO', 'VENDA_FECHADA'].includes(
          l.stage
        )
      ).length;
      const value = monthLeads.reduce((sum, l) => sum + getLeadDealValue(l), 0);
      return {
        label: format(monthStart, 'MMM', { locale: ptBR }).replace('.', ''),
        leads: monthLeads.length,
        negociacoes: negotiations,
        valor: Math.round(value / 1000),
      };
    });
  }, [leads]);

  const stageChartData = useMemo(() => {
    return stages.map((stage) => ({
      name: stage.name,
      quantidade: leads.filter((l) => l.stage === stage.key).length,
      color: stage.color,
    }));
  }, [stages, leads]);

  const sourceChartData = useMemo(() => {
    const counts = new Map<string, number>();
    leads.forEach((l) => counts.set(l.source, (counts.get(l.source) || 0) + 1));
    return Array.from(counts.entries())
      .map(([name, quantidade]) => ({ name, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade);
  }, [leads]);

  const conversionData = useMemo(() => {
    const total = Math.max(leads.length, 1);
    const stagesOrder = [
      { label: 'Contato', count: leads.filter((l) => l.stage !== 'NOVO_LEAD').length },
      {
        label: 'Visitas',
        count: leads.filter((l) =>
          ['VISITA_AGENDADA', 'VISITA_REALIZADA', 'PROPOSTA_ENVIADA', 'EM_NEGOCIACAO', 'VENDA_FECHADA'].includes(
            l.stage
          )
        ).length,
      },
      {
        label: 'Propostas',
        count: leads.filter((l) =>
          ['PROPOSTA_ENVIADA', 'EM_NEGOCIACAO', 'VENDA_FECHADA'].includes(l.stage)
        ).length,
      },
      {
        label: 'Fechadas',
        count: leads.filter((l) => l.stage === 'VENDA_FECHADA').length,
      },
    ];
    return stagesOrder.map((row) => ({
      etapa: row.label,
      taxa: leads.length === 0 ? 0 : Math.round((row.count / total) * 100),
      total: row.count,
    }));
  }, [leads]);

  const kpiCards = [
    { label: 'Total de leads', value: metrics.total, tone: 'neutral' },
    { label: 'Leads novos', value: metrics.novos, tone: 'blue' },
    { label: 'Em atendimento', value: metrics.emAtendimento, tone: 'neutral' },
    { label: 'Leads quentes', value: metrics.quentes, tone: 'orange' },
    { label: 'Visitas agendadas', value: metrics.visitasAgendadas, tone: 'neutral' },
    { label: 'Propostas enviadas', value: metrics.propostasEnviadas, tone: 'amber' },
    { label: 'Em negociação', value: metrics.emNegociacao, tone: 'neutral' },
    { label: 'Vendas fechadas', value: metrics.vendasFechadas, tone: 'green' },
    { label: 'Leads perdidos', value: metrics.perdidos, tone: 'red' },
    { label: 'Follow-ups pendentes', value: metrics.followUpsPendentes, tone: metrics.followUpsPendentes > 0 ? 'orange' : 'neutral' },
  ];

  const toneText = (tone: string) => {
    switch (tone) {
      case 'blue':
        return 'text-blue-700 dark:text-blue-400';
      case 'green':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'orange':
      case 'amber':
        return 'text-amber-700 dark:text-amber-400';
      case 'red':
        return 'text-red-700 dark:text-red-400';
      default:
        return 'text-slate-900 dark:text-slate-100';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-72 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800" />
          <div className="h-72 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Visão geral comercial
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Carteira ativa: {formatCurrencyCompact(metrics.pipelineValue)} · Vendas fechadas:{' '}
            {formatCurrencyCompact(metrics.closedValue)} · Conversão: {metrics.conversionRate}%
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/pipeline')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Kanban className="w-4 h-4" />
            Abrir funil
          </button>
          <button
            type="button"
            onClick={() => setNewLeadOpen(true)}
            style={{ backgroundColor: 'var(--sarmento-accent)' }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo lead
          </button>
        </div>
      </div>

      {/* 10 Real KPI Indicators */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
        {kpiCards.map((item) => (
          <div
            key={item.label}
            className="bg-white dark:bg-[#111A2E] px-5 py-4 flex flex-col justify-between min-h-[96px]"
          >
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {item.label}
            </span>
            <span
              className={`font-display text-[28px] font-bold tracking-tight tabular-nums leading-none mt-3 ${toneText(
                item.tone
              )}`}
            >
              {item.value}
            </span>
          </div>
        ))}
      </section>

      {leads.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E]">
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title="Seu painel está pronto para começar"
            description="Todos os indicadores e gráficos são calculados exclusivamente a partir dos seus registros reais no Firebase. Cadastre o primeiro cliente para ativar o funil."
            actionLabel="Cadastrar primeiro lead"
            onAction={() => setNewLeadOpen(true)}
          />
        </div>
      ) : (
        <>
          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
              <div className="mb-4">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Evolução de leads e negociações
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Volume cadastrado nos últimos 6 meses
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="sarmentoBlue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="leads"
                      name="Leads"
                      stroke="#1D4ED8"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#sarmentoBlue)"
                    />
                    <Area
                      type="monotone"
                      dataKey="negociacoes"
                      name="Em avanço"
                      stroke="#0D9488"
                      strokeWidth={2}
                      fillOpacity={0}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
              <div className="mb-4">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Conversão comercial
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Avanço percentual sobre o total de leads
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={conversionData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                    <XAxis
                      dataKey="etapa"
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      unit="%"
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [`${String(val)}%`, 'Taxa']}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="taxa" fill="#0F2B5B" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
              <div className="mb-4">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Distribuição por etapa
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Clientes ativos em cada coluna do funil
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stageChartData}
                    layout="vertical"
                    margin={{ top: 0, right: 16, left: 20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={118}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="quantidade" name="Leads" radius={[0, 4, 4, 0]} maxBarSize={18}>
                      {stageChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
              <div className="mb-4">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Origem dos leads e evolução em valor
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Canais que mais geraram oportunidades
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sourceChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="quantidade" name="Leads" fill="#1D4ED8" radius={[6, 6, 0, 0]} maxBarSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Attention Today & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Atenção hoje
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              Ver tarefas <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {overdueTasks.length === 0 && attentionLeads.length === 0 ? (
              <p className="px-5 py-10 text-sm text-slate-500 dark:text-slate-400 text-center">
                Tudo em dia. Nenhum cliente com retorno vencido ou agendado para hoje.
              </p>
            ) : (
              <>
                {overdueTasks.slice(0, 3).map((task) => (
                  <div
                    key={task.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-red-600 dark:text-red-400 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        Tarefa atrasada · {formatDateBR(task.dueDate)}
                      </p>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate mt-0.5">
                        {task.title}
                      </p>
                      {task.leadName && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {task.leadName}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/tasks')}
                      className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shrink-0"
                    >
                      Resolver
                    </button>
                  </div>
                ))}
                {attentionLeads.slice(0, 5).map((lead) => {
                  const waUrl = buildWhatsAppUrl(lead.whatsapp || lead.phone, lead.name);
                  const overdue = isDateOverdue(lead.nextFollowUpAt);
                  return (
                    <div
                      key={lead.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => navigate(`/leads/${lead.id}`)}
                        className="text-left min-w-0 flex-1"
                      >
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {lead.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {stageMap.get(lead.stage) || lead.stage} · {lead.temperature} ·{' '}
                          <span className={overdue ? 'text-red-600 dark:text-red-400 font-medium' : ''}>
                            {lead.nextFollowUpAt
                              ? `Retorno ${formatDateBR(lead.nextFollowUpAt)}`
                              : 'Sem data definida'}
                          </span>
                        </p>
                      </button>
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Conversar com ${lead.name} no WhatsApp`}
                          className="p-2 rounded-lg text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors shrink-0"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </section>

        <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Atividades recentes
            </h2>
            <button
              type="button"
              onClick={() => navigate('/leads')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              Ver leads <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.length === 0 ? (
              <p className="px-5 py-10 text-sm text-slate-500 dark:text-slate-400 text-center">
                As movimentações do funil, contatos e tarefas aparecerão aqui.
              </p>
            ) : (
              history.slice(0, 7).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(`/leads/${item.leadId}`)}
                  className="w-full text-left px-5 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.leadName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0 mt-0.5">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      <LeadFormModal open={newLeadOpen} onClose={() => setNewLeadOpen(false)} />
    </div>
  );
}
