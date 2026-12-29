import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { endOfDay, format, startOfDay, startOfYear, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { BarChart3, Download } from 'lucide-react';
import { EmptyState } from '../components/Modal';
import { useCRM } from '../context/CRMContext';
import {
  exportLeadsToCSV,
  formatCurrency,
  getLeadDealValue,
  toISODateInput,
} from '../lib/formatters';

type RangePreset = '7d' | '30d' | '90d' | 'year' | 'custom';

export function ReportsPage() {
  const { leads, stages } = useCRM();
  const [preset, setPreset] = useState<RangePreset>('30d');
  const [customStart, setCustomStart] = useState(() => toISODateInput(subDays(new Date(), 30)));
  const [customEnd, setCustomEnd] = useState(() => toISODateInput(new Date()));

  const filteredLeads = useMemo(() => {
    const now = new Date();
    let start: Date;
    let end: Date = endOfDay(now);

    if (preset === '7d') start = startOfDay(subDays(now, 7));
    else if (preset === '30d') start = startOfDay(subDays(now, 30));
    else if (preset === '90d') start = startOfDay(subDays(now, 90));
    else if (preset === 'year') start = startOfYear(now);
    else {
      start = startOfDay(new Date(`${customStart}T00:00:00`));
      end = endOfDay(new Date(`${customEnd}T23:59:59`));
    }

    return leads.filter((lead) => {
      const ref = lead.createdAt || lead.updatedAt;
      if (!ref) return true;
      return ref >= start && ref <= end;
    });
  }, [leads, preset, customStart, customEnd]);

  const summary = useMemo(() => {
    const total = filteredLeads.length;
    const hot = filteredLeads.filter((l) => l.temperature === 'Quente').length;
    const lost = filteredLeads.filter((l) => l.stage === 'PERDIDO').length;
    const won = filteredLeads.filter((l) => l.stage === 'VENDA_FECHADA').length;
    const conversion = total > 0 ? Math.round((won / total) * 1000) / 10 : 0;
    const potentialValue = filteredLeads
      .filter((l) => l.stage !== 'PERDIDO' && l.stage !== 'VENDA_FECHADA')
      .reduce((sum, l) => sum + getLeadDealValue(l), 0);
    const closedValue = filteredLeads
      .filter((l) => l.stage === 'VENDA_FECHADA')
      .reduce((sum, l) => sum + getLeadDealValue(l), 0);

    return { total, hot, lost, won, conversion, potentialValue, closedValue };
  }, [filteredLeads]);

  const byStage = useMemo(() => {
    return stages.map((stage) => ({
      name: stage.name,
      quantidade: filteredLeads.filter((l) => l.stage === stage.key).length,
      color: stage.color,
      valor: filteredLeads
        .filter((l) => l.stage === stage.key)
        .reduce((sum, l) => sum + getLeadDealValue(l), 0),
    }));
  }, [filteredLeads, stages]);

  const bySource = useMemo(() => {
    const map = new Map<string, number>();
    filteredLeads.forEach((l) => map.set(l.source, (map.get(l.source) || 0) + 1));
    return Array.from(map.entries())
      .map(([name, quantidade]) => ({ name, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade);
  }, [filteredLeads]);

  const monthlyEvolution = useMemo(() => {
    const map = new Map<string, { label: string; leads: number; vendas: number }>();
    filteredLeads.forEach((lead) => {
      const date = lead.createdAt || lead.updatedAt;
      if (!date) return;
      const key = format(date, 'yyyy-MM');
      const existing = map.get(key) || {
        label: format(date, 'MMM/yy', { locale: ptBR }),
        leads: 0,
        vendas: 0,
      };
      existing.leads += 1;
      if (lead.stage === 'VENDA_FECHADA') existing.vendas += 1;
      map.set(key, existing);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val);
  }, [filteredLeads]);

  const PRESETS: Array<{ id: RangePreset; label: string }> = [
    { id: '7d', label: 'Últimos 7 dias' },
    { id: '30d', label: 'Últimos 30 dias' },
    { id: '90d', label: 'Últimos 90 dias' },
    { id: 'year', label: 'Este ano' },
    { id: 'custom', label: 'Personalizado' },
  ];

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Relatórios comerciais
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Indicadores consolidados em tempo real com exportação em planilha CSV.
          </p>
        </div>
        <button
          type="button"
          onClick={() => exportLeadsToCSV(filteredLeads, stages)}
          disabled={filteredLeads.length === 0}
          style={{ backgroundColor: 'var(--sarmento-accent)' }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Exportar CSV
        </button>
      </div>

      {/* Period Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto max-w-full">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                preset === p.id
                  ? 'bg-white dark:bg-[#111A2E] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100"
            />
            <span className="text-xs text-slate-400">até</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100"
            />
          </div>
        )}
      </div>

      {/* KPI Grid */}
      <section className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-px rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
        {[
          { label: 'Leads no período', value: String(summary.total) },
          { label: 'Leads quentes', value: String(summary.hot) },
          { label: 'Vendas fechadas', value: String(summary.won) },
          { label: 'Leads perdidos', value: String(summary.lost) },
          { label: 'Taxa de conversão', value: `${summary.conversion}%` },
          { label: 'Valor potencial', value: formatCurrency(summary.potentialValue), mono: true },
          { label: 'Vendas realizadas', value: formatCurrency(summary.closedValue), mono: true },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white dark:bg-[#111A2E] px-4 py-4 flex flex-col justify-between"
          >
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {item.label}
            </span>
            <span
              className={`font-display font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2 ${
                item.mono ? 'text-base' : 'text-2xl'
              }`}
            >
              {item.value}
            </span>
          </div>
        ))}
      </section>

      {filteredLeads.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E]">
          <EmptyState
            icon={<BarChart3 className="w-6 h-6" />}
            title="Sem dados neste período"
            description="Selecione um intervalo maior ou cadastre novos clientes para gerar os gráficos comerciais."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Leads por etapa
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byStage} layout="vertical" margin={{ left: 20, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="quantidade" name="Leads" radius={[0, 4, 4, 0]} maxBarSize={20}>
                    {byStage.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Leads por origem
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bySource} margin={{ left: -16, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="quantidade" name="Leads" fill="#0F2B5B" radius={[6, 6, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Evolução mensal
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyEvolution} margin={{ left: -16, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="leads" name="Leads" stroke="#1D4ED8" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="vendas" name="Vendas fechadas" stroke="#16A34A" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Stage Value Summary Table */}
          <div className="lg:col-span-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Resumo financeiro por etapa
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 dark:bg-[#0D1526] border-b border-slate-100 dark:border-slate-800">
                    <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Etapa
                    </th>
                    <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                      Clientes
                    </th>
                    <th className="py-3 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                      Valor potencial total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {byStage.map((row) => (
                    <tr key={row.name}>
                      <td className="py-3 px-5 text-sm font-medium" style={{ color: row.color }}>
                        {row.name}
                      </td>
                      <td className="py-3 px-5 text-sm text-right font-mono-num text-slate-700 dark:text-slate-300">
                        {row.quantidade}
                      </td>
                      <td className="py-3 px-5 text-sm text-right font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(row.valor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
