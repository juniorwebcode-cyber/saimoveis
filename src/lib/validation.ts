import {
  HEX_COLOR_PATTERN,
  LEAD_SOURCES,
  MAX_LENGTHS,
  PROPERTY_TYPES,
  PURPOSES,
  STAGE_KEY_PATTERN,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TEMPERATURES,
  type LeadFormValues,
  type LeadSource,
  type LeadTemperature,
  type PropertyType,
  type PurposeType,
  type TaskFormValues,
  type TaskPriority,
  type TaskStatus,
} from '../types/crm';

export function clampStr(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function clampNum(value: unknown, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, Math.round(num * 100) / 100));
}

export function sanitizeHexColor(value: string, fallback = '#1D4ED8'): string {
  const trimmed = value.trim();
  return HEX_COLOR_PATTERN.test(trimmed) ? trimmed : fallback;
}

export function sanitizeStageKey(value: string): string {
  return STAGE_KEY_PATTERN.test(value) ? value.slice(0, MAX_LENGTHS.stageKey) : 'NOVO_LEAD';
}

export function sanitizeLeadPayload(input: LeadFormValues): LeadFormValues {
  const propertyType: PropertyType = PROPERTY_TYPES.includes(input.propertyType)
    ? input.propertyType
    : 'Apartamento';
  const purpose: PurposeType = PURPOSES.includes(input.purpose) ? input.purpose : 'Compra';
  const temperature: LeadTemperature = TEMPERATURES.includes(input.temperature)
    ? input.temperature
    : 'Morno';
  const source: LeadSource = LEAD_SOURCES.includes(input.source) ? input.source : 'Outros';

  return {
    name: clampStr(input.name, MAX_LENGTHS.name),
    phone: clampStr(input.phone, MAX_LENGTHS.phone),
    whatsapp: clampStr(input.whatsapp, MAX_LENGTHS.phone),
    email: clampStr(input.email, MAX_LENGTHS.email),
    city: clampStr(input.city, MAX_LENGTHS.city),
    neighborhood: clampStr(input.neighborhood, MAX_LENGTHS.neighborhood),
    propertyType,
    purpose,
    desiredRegion: clampStr(input.desiredRegion, MAX_LENGTHS.desiredRegion),
    minPrice: clampNum(input.minPrice, 0, 1_000_000_000),
    maxPrice: clampNum(input.maxPrice, 0, 1_000_000_000),
    bedrooms: Math.round(clampNum(input.bedrooms, 0, 50)),
    parkingSpaces: Math.round(clampNum(input.parkingSpaces, 0, 50)),
    features: clampStr(input.features, MAX_LENGTHS.features),
    temperature,
    source,
    stage: sanitizeStageKey(input.stage),
    assignedTo: clampStr(input.assignedTo, MAX_LENGTHS.assignedTo),
    notes: clampStr(input.notes, MAX_LENGTHS.notes),
    nextFollowUpAt: clampStr(input.nextFollowUpAt, MAX_LENGTHS.dateStr),
  };
}

export function sanitizeTaskPayload(input: TaskFormValues): TaskFormValues {
  const priority: TaskPriority = TASK_PRIORITIES.includes(input.priority) ? input.priority : 'Média';
  const status: TaskStatus = TASK_STATUSES.includes(input.status) ? input.status : 'Pendente';

  return {
    leadId: clampStr(input.leadId, MAX_LENGTHS.id),
    leadName: clampStr(input.leadName, MAX_LENGTHS.name),
    title: clampStr(input.title, MAX_LENGTHS.taskTitle),
    description: clampStr(input.description, MAX_LENGTHS.taskDescription),
    dueDate: clampStr(input.dueDate, MAX_LENGTHS.dueDate),
    dueTime: clampStr(input.dueTime, MAX_LENGTHS.dueTime),
    priority,
    status,
  };
}

export function validateLeadForm(values: LeadFormValues): string | null {
  if (!values.name.trim()) return 'Informe o nome completo do cliente.';
  if (!values.phone.trim() && !values.whatsapp.trim() && !values.email.trim()) {
    return 'Informe ao menos um canal de contato (telefone, WhatsApp ou e-mail).';
  }
  if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    return 'O e-mail informado não parece válido.';
  }
  if (values.minPrice > 0 && values.maxPrice > 0 && values.minPrice > values.maxPrice) {
    return 'O valor mínimo não pode ser maior que o valor máximo.';
  }
  return null;
}

export function validateTaskForm(values: TaskFormValues): string | null {
  if (!values.title.trim()) return 'Informe o título da tarefa.';
  if (!values.dueDate.trim()) return 'Defina a data de vencimento.';
  return null;
}
