import {
  BROKER_PLANS,
  SUPPORT_EMAIL,
  SUPPORT_WHATSAPP,
  SUPPORT_WHATSAPP_DIGITS,
  type BrokerPlanId,
  type BrokerPrivate,
  type LeadRecord,
} from '../types/domain';

export function slugify(input: string, maxLength = 64): string {
  const cleaned = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength);
  return cleaned || 'item';
}

export function formatBRL(value: number | undefined | null, priceOnRequest?: boolean): string {
  if (priceOnRequest || !value || value <= 0) {
    return 'Sob consulta';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatBRLExact(value: number | undefined | null): string {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function calcPlanTotal(planId: BrokerPlanId, months: number): number {
  const plan = BROKER_PLANS[planId];
  if (plan.annualPrice && plan.fixedMonths) {
    return plan.annualPrice;
  }
  const clamped = Math.max(1, Math.min(12, Math.round(months || 1)));
  return Math.round(plan.monthlyPrice * clamped * 100) / 100;
}

export function getTimestampMs(timestampValue: unknown): number | null {
  if (!timestampValue) return null;
  try {
    if (typeof timestampValue === 'object' && timestampValue !== null && 'toMillis' in timestampValue) {
      return Number((timestampValue as { toMillis: () => number }).toMillis());
    }
    if (typeof timestampValue === 'object' && timestampValue !== null && 'toDate' in timestampValue) {
      return (timestampValue as { toDate: () => Date }).toDate().getTime();
    }
    if (typeof timestampValue === 'object' && timestampValue !== null && 'seconds' in timestampValue) {
      return Number((timestampValue as { seconds: number }).seconds) * 1000;
    }
    const d = new Date(String(timestampValue));
    if (Number.isNaN(d.getTime())) return null;
    return d.getTime();
  } catch {
    return null;
  }
}

export function isBrokerPlanExpired(broker: BrokerPrivate | null | undefined): boolean {
  if (!broker) return false;
  if (broker.planStatus === 'expired') return true;
  if (broker.planStatus !== 'active') return false;
  const expiresMs = getTimestampMs(broker.planExpiresAt);
  if (expiresMs === null) return false;
  return expiresMs <= Date.now();
}

export function getBrokerRemainingDays(broker: BrokerPrivate | null | undefined): number | null {
  if (!broker || broker.planStatus !== 'active') return null;
  const expiresMs = getTimestampMs(broker.planExpiresAt);
  if (expiresMs === null) return null;
  return Math.max(0, Math.ceil((expiresMs - Date.now()) / (1000 * 60 * 60 * 24)));
}

export function isBrokerPanelUnlocked(broker: BrokerPrivate | null | undefined): boolean {
  if (!broker) return false;
  if (broker.status !== 'active') return false;
  if (broker.planStatus === 'expired' || broker.planStatus === 'unselected' || broker.planStatus === 'pending_payment') {
    return false;
  }
  if (broker.planStatus === 'active') {
    return !isBrokerPlanExpired(broker);
  }
  // Legacy brokers created before plans existed (no planStatus field) stay unlocked
  return broker.planStatus === undefined;
}

export function hasCrmAccess(broker: BrokerPrivate | null | undefined): boolean {
  if (!broker) return false;
  if (!isBrokerPanelUnlocked(broker)) return false;
  return broker.planId === 'site_crm' || broker.planId === 'site_crm_annual';
}

export function buildPlanWhatsappSummaryUrl(
  rawSupportWhatsapp: string | undefined,
  params: {
    brokerName: string;
    brokerEmail: string;
    brokerSlug: string;
    brokerCreci?: string;
    brokerPhone?: string;
    planId: BrokerPlanId;
    months: number;
    isRenewal?: boolean;
  },
  platformName = 'SA Imóveis'
): string {
  const plan = BROKER_PLANS[params.planId];
  const months = plan.fixedMonths ?? Math.max(1, Math.min(12, Math.round(params.months || 1)));
  const total = calcPlanTotal(params.planId, months);
  const isAnnual = Boolean(plan.fixedMonths && plan.annualPrice);
  const extra: string[] = [
    `*Plano escolhido:* ${plan.name}`,
    isAnnual
      ? `*Modalidade:* Pagamento Anual Único (${formatBRLExact(total)} / 12 meses — equivale a ${formatBRLExact(plan.monthlyPrice)}/mês)`
      : `*Valor mensal:* ${formatBRLExact(plan.monthlyPrice)}/mês`,
    `*Período contratado:* ${months} ${months === 1 ? 'mês' : 'meses'}${isAnnual ? ' (1 ano completo)' : ''}`,
    `*Valor total:* ${formatBRLExact(total)}`,
    `*Site individual:* /corretor/${params.brokerSlug}`,
  ];
  if (params.brokerCreci?.trim()) extra.push(`*CRECI:* ${params.brokerCreci.trim()}`);
  return buildSupportWhatsappSummaryUrl(
    rawSupportWhatsapp,
    {
      origin: params.isRenewal ? 'Renovação / Upgrade de Plano' : 'Cadastro de Corretor — Escolha de Plano',
      subject: `${params.isRenewal ? 'Renovação/Upgrade' : 'Contratação'} — ${plan.shortName} (${months} ${months === 1 ? 'mês' : 'meses'})`,
      name: params.brokerName,
      email: params.brokerEmail,
      phone: params.brokerPhone,
      extra,
      message: isAnnual
        ? `Olá! Acabei de escolher o ${plan.name} por 1 ano completo (12 meses por ${formatBRLExact(total)}). Gostaria de combinar o pagamento para liberação do meu painel.`
        : `Olá! Acabei de escolher o ${plan.name} por ${months} ${months === 1 ? 'mês' : 'meses'} (total ${formatBRLExact(total)}). Gostaria de combinar o pagamento para liberação do meu painel.`,
    },
    platformName
  );
}

export function formatArea(value?: number): string {
  if (!value || value <= 0) return '';
  return `${new Intl.NumberFormat('pt-BR').format(value)} m²`;
}

export function cleanPhoneDigits(raw?: string): string {
  return (raw || '').replace(/\D/g, '');
}

export function buildWhatsappUrl(rawNumber: string | undefined, message: string): string | null {
  const digits = cleanPhoneDigits(rawNumber);
  if (digits.length < 10) return null;
  const full = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

export interface SupportSummaryPayload {
  origin: string;
  subject?: string;
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
  extra?: string[];
}

export function buildSupportSummaryText(summary: SupportSummaryPayload, platformName = 'SA Imóveis'): string {
  const lines: string[] = [`*${platformName} — Resumo de Suporte*`, `• *Origem:* ${summary.origin}`];
  if (summary.subject?.trim()) lines.push(`• *Assunto:* ${summary.subject.trim()}`);
  if (summary.name?.trim()) lines.push(`• *Nome:* ${summary.name.trim()}`);
  if (summary.email?.trim()) lines.push(`• *E-mail:* ${summary.email.trim()}`);
  if (summary.phone?.trim()) lines.push(`• *Telefone/WhatsApp:* ${summary.phone.trim()}`);
  if (summary.extra && summary.extra.length > 0) {
    for (const item of summary.extra) {
      if (item.trim()) lines.push(`• ${item.trim()}`);
    }
  }
  if (summary.message?.trim()) {
    lines.push('', `*Mensagem:*`, summary.message.trim());
  }
  return lines.join('\n');
}

export function buildSupportWhatsappSummaryUrl(
  rawNumber: string | undefined,
  summary: SupportSummaryPayload,
  platformName = 'SA Imóveis'
): string {
  const digits = cleanPhoneDigits(rawNumber);
  const full = digits.length >= 10 ? (digits.startsWith('55') ? digits : `55${digits}`) : SUPPORT_WHATSAPP_DIGITS;
  const text = buildSupportSummaryText(summary, platformName);
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function buildSupportMailtoUrl(email: string | undefined, subject: string, body?: string): string {
  const target = (email || '').trim() || SUPPORT_EMAIL;
  const params = new URLSearchParams();
  params.set('subject', subject);
  if (body?.trim()) params.set('body', body.trim());
  return `mailto:${target}?${params.toString()}`;
}

export function formatSupportPhone(raw?: string): string {
  const value = (raw || '').trim() || SUPPORT_WHATSAPP;
  const digits = cleanPhoneDigits(value);
  if (digits.length === 12 && digits.startsWith('55')) {
    return `+55 (${digits.slice(2, 4)}) ${digits.slice(4, 8)}-${digits.slice(8)}`;
  }
  if (digits.length === 13 && digits.startsWith('55')) {
    return `+55 (${digits.slice(2, 4)}) ${digits.slice(4, 9)}-${digits.slice(9)}`;
  }
  return value;
}

export function makeSafeId(prefix = 'id'): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function formatDateBR(timestampValue: unknown): string {
  if (!timestampValue) return '—';
  try {
    if (typeof timestampValue === 'object' && timestampValue !== null && 'toDate' in timestampValue) {
      const d = (timestampValue as { toDate: () => Date }).toDate();
      return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
    }
    const d = new Date(String(timestampValue));
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return '—';
  }
}

export function formatVideoDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function detectVideoDuration(fileOrUrl: File | string): Promise<string> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    const isFile = typeof fileOrUrl !== 'string';
    const src = isFile ? URL.createObjectURL(fileOrUrl) : fileOrUrl;

    const finish = (val: string) => {
      if (isFile) URL.revokeObjectURL(src);
      video.remove();
      resolve(val);
    };

    video.onloadedmetadata = () => finish(formatVideoDuration(video.duration));
    video.onerror = () => finish('');
    video.src = src;
  });
}

export function exportLeadsToCSV(leads: LeadRecord[], filename = 'leads-sa-imoveis.csv'): void {
  const headers = ['Data', 'Nome', 'E-mail', 'Telefone', 'Origem', 'Imóvel', 'Status', 'Mensagem', 'Observações'];
  const escape = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
  const rows = leads.map((l) =>
    [
      formatDateBR(l.createdAt),
      l.name,
      l.email,
      l.phone,
      l.source,
      l.propertyTitle,
      l.status,
      l.message,
      l.notes,
    ]
      .map(escape)
      .join(';')
  );
  const csv = [headers.join(';'), ...rows].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function getInitials(name?: string): string {
  if (!name) return 'SA';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message);
      if (parsed && typeof parsed.error === 'string') return parsed.error;
    } catch {
      return err.message;
    }
    return err.message;
  }
  return 'Ocorreu um erro inesperado.';
}

export function getAuthErrorMessagePT(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/email-already-in-use')) {
    return 'Este e-mail já está cadastrado. Use a aba “Entrar” ou recupere sua senha.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'E-mail ou senha incorretos. Confira seus dados e tente novamente.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Digite um endereço de e-mail válido.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'O login por e-mail e senha precisa ser ativado no Firebase Console (Authentication → Sign-in method → E-mail/senha).';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Janela de login Google fechada antes de concluir.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'Este domínio ainda não está autorizado no Firebase Auth. Adicione o domínio da Vercel em Authentication → Settings → Authorized domains.';
  }
  return extractErrorMessage(err);
}

export const EDITORIAL_ASSETS = {
  hero: '/src/assets/images/hero_sa_architecture_1798565500206.jpg',
  living: '/src/assets/images/editorial_living_daylight_1798565497964.jpg',
  terrace: '/src/assets/images/editorial_terrace_sky_1798565498149.jpg',
  courtyard: '/src/assets/images/editorial_courtyard_water_1798565499503.jpg',
  assistantSofia: '/src/assets/images/assistant_sofia_portrait_1798566526113.jpg',
};
