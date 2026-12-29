export type RegistrationMode = 'open' | 'manual';
export type BrokerStatus = 'pending' | 'active' | 'suspended' | 'rejected';
export type PropertyPurpose = 'venda' | 'aluguel';
export type PropertyStatus = 'draft' | 'published' | 'hidden';
export type WorkStatus = 'lancamento' | 'em_obras' | 'pronto';
export type LeadSource = 'property' | 'broker_site' | 'platform' | 'landing_page';
export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'archived';
export type WatermarkPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center';
export type BrokerPlanId = 'site_only' | 'site_crm' | 'site_crm_annual';
export type BrokerPlanStatus = 'unselected' | 'pending_payment' | 'active' | 'expired';

export interface BrokerPlanDefinition {
  id: BrokerPlanId;
  name: string;
  shortName: string;
  badge: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice?: number;
  compareAtPrice?: number;
  fixedMonths?: number;
  includesCrm: boolean;
  recommended?: boolean;
  features: string[];
}

export const BROKER_PLANS: Record<BrokerPlanId, BrokerPlanDefinition> = {
  site_only: {
    id: 'site_only',
    name: 'Plano Básico — Só Site',
    shortName: 'Só Site',
    badge: 'Essencial',
    tagline: 'Ideal para quem quer presença profissional online com site individual exclusivo.',
    monthlyPrice: 59.9,
    includesCrm: false,
    features: [
      'Site individual exclusivo (/corretor/seu-nome)',
      'Hero cinematográfico com fotos dos seus imóveis',
      'Cadastro ilimitado de imóveis e empreendimentos',
      'Marca d’água personalizada com sua logo',
      'Botão direto para seu WhatsApp em cada anúncio',
      'Presença automática no catálogo da SA Imóveis',
    ],
  },
  site_crm: {
    id: 'site_crm',
    name: 'Plano Completo — Site + CRM',
    shortName: 'Site + CRM',
    badge: 'Mensal Completo',
    tagline: 'Para corretores que querem site premium e gestão completa de leads e atendimentos.',
    monthlyPrice: 99.9,
    includesCrm: true,
    features: [
      'Tudo incluído no Plano Básico (Só Site)',
      'CRM de Leads privado e isolado no seu painel',
      'Funil de status: Novo, Contatado, Qualificado e Arquivado',
      'Anotações internas e histórico por cliente',
      'Exportação completa de contatos em CSV',
      'Prioridade no suporte via WhatsApp',
    ],
  },
  site_crm_annual: {
    id: 'site_crm_annual',
    name: 'Plano Anual Completo — Site + CRM (12 meses)',
    shortName: 'Anual Completo · Site + CRM',
    badge: 'Anual · Melhor Custo-Benefício',
    tagline: 'Pacote fechado de 1 ano com tudo liberado: site individual premium e CRM completo com R$ 199,80 de economia.',
    monthlyPrice: 83.25,
    annualPrice: 999,
    compareAtPrice: 1198.8,
    fixedMonths: 12,
    includesCrm: true,
    recommended: true,
    features: [
      'Site individual exclusivo (/corretor/seu-nome) por 12 meses',
      'CRM de Leads privado e completo liberado por 1 ano',
      'Hero cinematográfico com fotos, vídeos e marca d’água',
      'Imóveis, empreendimentos e landing pages ilimitados',
      'Funil de leads, anotações internas e exportação CSV',
      'Economia de R$ 199,80 no ano (equivale a R$ 83,25/mês)',
    ],
  },
};

export const BROKER_PLAN_LIST: BrokerPlanDefinition[] = [
  BROKER_PLANS.site_only,
  BROKER_PLANS.site_crm,
  BROKER_PLANS.site_crm_annual,
];

export const MIN_PLAN_MONTHS = 1;
export const MAX_PLAN_MONTHS = 12;

export const ADMIN_BOOTSTRAP_EMAIL = 'suportelucassarmento@gmail.com';
export const ADMIN_BOOTSTRAP_UID = 'Sjd3F2meR3ZKF6uOdkVs84DBOAb2';
export const SUPPORT_EMAIL = 'suportesaimoveis@gmail.com';
export const SUPPORT_WHATSAPP = '+559982000708';
export const SUPPORT_WHATSAPP_DIGITS = '559982000708';

export const BROKER_SLUG_REGEX = /^[a-z0-9-]+$/;
export const ENTITY_SLUG_REGEX = /^[a-z0-9-]+$/;
export const PROPERTY_TYPES = [
  'Apartamento',
  'Casa',
  'Cobertura',
  'Casa em Condomínio',
  'Terreno',
  'Comercial',
  'Rural',
] as const;

export const MAX_LIMITS = {
  features: 20,
  galleryUrls: 12,
  title: 140,
  description: 4000,
  bio: 1600,
  message: 1500,
  notes: 1000,
} as const;

export interface PlatformConfig {
  platformName: string;
  shortName: string;
  tagline: string;
  heroTitle: string;
  heroItalicWord: string;
  heroSubtitle: string;
  ctaPrimaryLabel: string;
  ctaSecondaryLabel: string;
  baseDomain: string;
  creci: string;
  cnpj: string;
  address: string;
  phone: string;
  whatsapp: string;
  whatsappConfirmed: boolean;
  email: string;
  instagram: string;
  logoUrl: string;
  registrationMode: RegistrationMode;
  seoTitle: string;
  seoDescription: string;
  gaMeasurementId: string;
  updatedAt?: unknown;
}

export const DEFAULT_PLATFORM_CONFIG: PlatformConfig = {
  platformName: 'SA Imóveis',
  shortName: 'SA Imóveis',
  tagline: 'Imóveis de baixo, médio e alto padrão — com o corretor no centro e cada imóvel em destaque.',
  heroTitle: 'Imóveis para todos os padrões de vida',
  heroItalicWord: 'todos os padrões',
  heroSubtitle:
    'Do primeiro apartamento aos imóveis de alto padrão: encontre oportunidades reais ou publique sua carteira com painel isolado e site individual automático.',
  ctaPrimaryLabel: 'Quero publicar meus imóveis',
  ctaSecondaryLabel: 'Ver imóveis',
  baseDomain: '',
  creci: '',
  cnpj: '',
  address: '',
  phone: SUPPORT_WHATSAPP,
  whatsapp: SUPPORT_WHATSAPP,
  whatsappConfirmed: true,
  email: SUPPORT_EMAIL,
  instagram: '',
  logoUrl: '',
  registrationMode: 'open',
  seoTitle: 'SA Imóveis — Imóveis de Baixo, Médio e Alto Padrão',
  seoDescription:
    'Plataforma imobiliária multi-tenant para baixo, médio e alto padrão com painel isolado por corretor, site individual automático e atendimento direto.',
  gaMeasurementId: '',
};

export interface BrokerPrivate {
  ownerUid: string;
  slug: string;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  whatsappConfirmed: boolean;
  creci: string;
  city: string;
  neighborhoods: string;
  bio: string;
  signature: string;
  avatarUrl: string;
  logoUrl: string;
  heroUrl: string;
  heroVideoUrl: string;
  instagram: string;
  website: string;
  watermarkEnabled: boolean;
  watermarkPosition: WatermarkPosition;
  watermarkOpacity: number;
  watermarkScale: number;
  watermarkMargin: number;
  watermarkShadow: boolean;
  gaMeasurementId: string;
  status: BrokerStatus;
  role: 'broker';
  planId?: BrokerPlanId;
  planMonths?: number;
  planMonthlyPrice?: number;
  planTotalPrice?: number;
  planStatus?: BrokerPlanStatus;
  planRequestedAt?: unknown;
  planActivatedAt?: unknown;
  planExpiresAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BrokerPublic {
  brokerId: string;
  ownerUid: string;
  slug: string;
  name: string;
  creci: string;
  city: string;
  neighborhoods: string;
  bio: string;
  signature: string;
  avatarUrl: string;
  logoUrl: string;
  heroUrl: string;
  heroVideoUrl: string;
  instagram: string;
  website: string;
  confirmedWhatsapp: string;
  publicPhone: string;
  status: BrokerStatus;
  publishedCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PropertyRecord {
  id: string;
  ownerUid: string;
  brokerId: string;
  brokerName: string;
  brokerSlug: string;
  brokerCreci: string;
  brokerAvatarUrl: string;
  brokerConfirmedWhatsapp: string;
  brokerPhone: string;
  slug: string;
  code: string;
  title: string;
  purpose: PropertyPurpose;
  type: string;
  price: number;
  priceOnRequest: boolean;
  condoFee: number;
  iptu: number;
  city: string;
  neighborhood: string;
  addressNote: string;
  areaTotal: number;
  areaPrivate: number;
  bedrooms: number;
  suites: number;
  bathrooms: number;
  parkingSpots: number;
  description: string;
  features: string[];
  coverUrl: string;
  coverOriginalUrl: string;
  galleryUrls: string[];
  videoUrl: string;
  videoDuration: string;
  virtualTourUrl: string;
  watermarkEnabled: boolean;
  status: PropertyStatus;
  featured: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DevelopmentRecord {
  id: string;
  ownerUid: string;
  brokerSlug: string;
  brokerName: string;
  slug: string;
  title: string;
  workStatus: WorkStatus;
  city: string;
  neighborhood: string;
  typologies: string;
  description: string;
  coverUrl: string;
  videoUrl: string;
  status: PropertyStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LandingPageRecord {
  id: string;
  ownerUid: string;
  brokerSlug: string;
  brokerName: string;
  slug: string;
  headline: string;
  subheadline: string;
  propertyId: string;
  ctaText: string;
  coverUrl: string;
  status: PropertyStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeadRecord {
  id: string;
  brokerId: string;
  propertyId: string;
  propertyTitle: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  source: LeadSource;
  lgpdConsent: boolean;
  status: LeadStatus;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TestimonialRecord {
  id: string;
  authorName: string;
  role: string;
  quote: string;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorLabel: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface WatermarkSettings {
  enabled: boolean;
  logoUrl: string;
  position: WatermarkPosition;
  opacity: number;
  scale: number;
  margin: number;
  shadow: boolean;
}
