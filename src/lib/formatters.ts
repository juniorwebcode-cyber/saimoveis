import { format, formatDistanceToNow, isToday, isTomorrow, isBefore, startOfDay, parseISO, isThisWeek } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Timestamp } from 'firebase/firestore';
import type { Lead, PipelineStage, Task } from '../types/crm';

export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof value === 'string') {
    const parsed = parseISO(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
    const fallback = new Date(value);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }
  return null;
}

export function formatCurrency(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatCurrencyCompact(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (safe >= 1_000_000) {
    return `R$ ${(safe / 1_000_000).toFixed(safe >= 10_000_000 ? 1 : 2).replace('.', ',')} mi`;
  }
  if (safe >= 1_000) {
    return `R$ ${(safe / 1_000).toFixed(0)} mil`;
  }
  return formatCurrency(safe);
}

export function formatBudgetRange(min: number, max: number): string {
  if (!min && !max) return 'Não informado';
  if (min && !max) return `A partir de ${formatCurrencyCompact(min)}`;
  if (!min && max) return `Até ${formatCurrencyCompact(max)}`;
  if (min === max) return formatCurrencyCompact(max);
  return `${formatCurrencyCompact(min)} – ${formatCurrencyCompact(max)}`;
}

export function formatDateBR(value: unknown): string {
  const date = toDate(value);
  if (!date) return '—';
  return format(date, 'dd/MM/yyyy', { locale: ptBR });
}

export function formatDateTimeBR(value: unknown): string {
  const date = toDate(value);
  if (!date) return '—';
  return format(date, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
}

export function formatRelativeTime(value: unknown): string {
  const date = toDate(value);
  if (!date) return 'Sem registro';
  return formatDistanceToNow(date, { addSuffix: true, locale: ptBR });
}

export function toISODateInput(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

export function isDateOverdue(dateStr: string): boolean {
  if (!dateStr) return false;
  const date = toDate(dateStr);
  if (!date) return false;
  return isBefore(startOfDay(date), startOfDay(new Date()));
}

export function isDateToday(dateStr: string): boolean {
  const date = toDate(dateStr);
  if (!date) return false;
  return isToday(date);
}

export function isDateTomorrow(dateStr: string): boolean {
  const date = toDate(dateStr);
  if (!date) return false;
  return isTomorrow(date);
}

export function isDateThisWeek(dateStr: string): boolean {
  const date = toDate(dateStr);
  if (!date) return false;
  return isThisWeek(date, { weekStartsOn: 1, locale: ptBR });
}

export function getEffectiveTaskStatus(task: Task): Task['status'] {
  if (task.status === 'Concluída') return 'Concluída';
  if (task.dueDate && isDateOverdue(task.dueDate)) return 'Atrasada';
  return task.status;
}

export function getLeadDealValue(lead: Lead): number {
  if (lead.maxPrice > 0) return lead.maxPrice;
  if (lead.minPrice > 0) return lead.minPrice;
  return 0;
}

export function cleanPhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function buildWhatsAppUrl(phone: string, leadName?: string): string {
  const digits = cleanPhoneDigits(phone);
  if (!digits) return '';
  const fullNumber = digits.startsWith('55') ? digits : `55${digits}`;
  const text = leadName
    ? encodeURIComponent(`Olá, ${leadName}! Tudo bem? Aqui é da Sarmento Imóveis.`)
    : '';
  return text ? `https://wa.me/${fullNumber}?text=${text}` : `https://wa.me/${fullNumber}`;
}

export function generateSafeId(prefix = 'rec'): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  return `${prefix}_${random}`;
}

export function slugifyStageKey(name: string): string {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return clean || `ETAPA_${Date.now().toString().slice(-4)}`;
}

export function exportLeadsToCSV(leads: Lead[], stages: PipelineStage[]): void {
  const stageMap = new Map(stages.map((s) => [s.key, s.name]));
  const headers = [
    'Nome',
    'Telefone',
    'WhatsApp',
    'E-mail',
    'Cidade',
    'Bairro',
    'Tipo de Imóvel',
    'Finalidade',
    'Região Desejada',
    'Valor Mínimo (BRL)',
    'Valor Máximo (BRL)',
    'Quartos',
    'Vagas',
    'Temperatura',
    'Origem',
    'Etapa',
    'Responsável',
    'Próximo Follow-up',
    'Cadastro',
    'Observações',
  ];

  const escape = (val: unknown): string => {
    const str = String(val ?? '').replace(/\r?\n/g, ' ');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = leads.map((lead) =>
    [
      lead.name,
      lead.phone,
      lead.whatsapp,
      lead.email,
      lead.city,
      lead.neighborhood,
      lead.propertyType,
      lead.purpose,
      lead.desiredRegion,
      lead.minPrice,
      lead.maxPrice,
      lead.bedrooms,
      lead.parkingSpaces,
      lead.temperature,
      lead.source,
      stageMap.get(lead.stage) || lead.stage,
      lead.assignedTo,
      lead.nextFollowUpAt ? formatDateBR(lead.nextFollowUpAt) : '',
      lead.createdAt ? formatDateBR(lead.createdAt) : '',
      lead.notes,
    ]
      .map(escape)
      .join(';')
  );

  const csvContent = '\uFEFF' + [headers.map(escape).join(';'), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `sarmento-imoveis-relatorio-${toISODateInput()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getInitials(name: string): string {
  if (!name.trim()) return 'SI';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
