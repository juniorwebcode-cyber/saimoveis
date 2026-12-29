import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  BROKER_PLANS,
  DEFAULT_PLATFORM_CONFIG,
  type AuditLogRecord,
  type BrokerPlanId,
  type BrokerPrivate,
  type BrokerPublic,
  type BrokerStatus,
  type DevelopmentRecord,
  type LandingPageRecord,
  type LeadRecord,
  type LeadStatus,
  type PlatformConfig,
  type PropertyRecord,
  type TestimonialRecord,
} from '../types/domain';
import { calcPlanTotal, getTimestampMs, makeSafeId, slugify } from './utils';

// ------------------------------------------------------------------
// Platform Configuration
// ------------------------------------------------------------------
export async function getPlatformConfig(): Promise<PlatformConfig> {
  const path = 'platformConfig/main';
  try {
    const snap = await getDoc(doc(db, 'platformConfig', 'main'));
    if (!snap.exists()) return { ...DEFAULT_PLATFORM_CONFIG };
    const data = snap.data() as Partial<PlatformConfig>;
    return {
      ...DEFAULT_PLATFORM_CONFIG,
      ...data,
      email: data.email?.trim() || DEFAULT_PLATFORM_CONFIG.email,
      phone: data.phone?.trim() || DEFAULT_PLATFORM_CONFIG.phone,
      whatsapp: data.whatsapp?.trim() || DEFAULT_PLATFORM_CONFIG.whatsapp,
      whatsappConfirmed: data.whatsapp?.trim()
        ? Boolean(data.whatsappConfirmed)
        : DEFAULT_PLATFORM_CONFIG.whatsappConfirmed,
    };
  } catch (err) {
    console.warn('Fallback default platform config:', err);
    return { ...DEFAULT_PLATFORM_CONFIG };
  }
}

export async function savePlatformConfig(config: PlatformConfig): Promise<void> {
  const path = 'platformConfig/main';
  const payload = {
    platformName: config.platformName.trim().slice(0, 80) || 'SA Imóveis',
    shortName: config.shortName.trim().slice(0, 40) || 'SA Imóveis',
    tagline: config.tagline.trim().slice(0, 220),
    heroTitle: config.heroTitle.trim().slice(0, 140),
    heroItalicWord: config.heroItalicWord.trim().slice(0, 40),
    heroSubtitle: config.heroSubtitle.trim().slice(0, 320),
    ctaPrimaryLabel: config.ctaPrimaryLabel.trim().slice(0, 60),
    ctaSecondaryLabel: config.ctaSecondaryLabel.trim().slice(0, 60),
    baseDomain: config.baseDomain.trim().slice(0, 120),
    creci: config.creci.trim().slice(0, 60),
    cnpj: config.cnpj.trim().slice(0, 30),
    address: config.address.trim().slice(0, 220),
    phone: config.phone.trim().slice(0, 40),
    whatsapp: config.whatsapp.trim().slice(0, 30),
    whatsappConfirmed: Boolean(config.whatsappConfirmed),
    email: config.email.trim().slice(0, 120),
    instagram: config.instagram.trim().slice(0, 120),
    logoUrl: config.logoUrl.trim().slice(0, 1000),
    registrationMode: config.registrationMode === 'manual' ? 'manual' : 'open',
    seoTitle: config.seoTitle.trim().slice(0, 120),
    seoDescription: config.seoDescription.trim().slice(0, 260),
    gaMeasurementId: config.gaMeasurementId.trim().slice(0, 40),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'platformConfig', 'main'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Slug Uniqueness Check
// ------------------------------------------------------------------
export async function isSlugAvailable(rawSlug: string, currentOwnerUid?: string): Promise<boolean> {
  const clean = slugify(rawSlug, 64);
  if (clean.length < 2) return false;
  try {
    const snap = await getDoc(doc(db, 'slugIndex', clean));
    if (!snap.exists()) return true;
    return snap.data().ownerUid === currentOwnerUid;
  } catch {
    return false;
  }
}

// ------------------------------------------------------------------
// Brokers (Private + Public Split Collection)
// ------------------------------------------------------------------
export async function getBrokerPrivate(uid: string): Promise<BrokerPrivate | null> {
  const path = `brokers/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'brokers', uid));
    if (!snap.exists()) return null;
    return snap.data() as BrokerPrivate;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createBrokerProfile(
  uid: string,
  input: {
    name: string;
    slug: string;
    email: string;
    creci: string;
    phone: string;
    whatsapp: string;
    whatsappConfirmed: boolean;
    city: string;
    bio: string;
    initialStatus: BrokerStatus;
  }
): Promise<BrokerPrivate> {
  const cleanSlug = slugify(input.slug || input.name, 64);
  const available = await isSlugAvailable(cleanSlug, uid);
  const finalSlug = available ? cleanSlug : `${cleanSlug}-${uid.slice(0, 4).toLowerCase()}`;

  const privateData = {
    ownerUid: uid,
    slug: finalSlug,
    name: input.name.trim().slice(0, 100),
    email: input.email.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 32),
    whatsapp: input.whatsapp.trim().slice(0, 32),
    whatsappConfirmed: Boolean(input.whatsappConfirmed && input.whatsapp.trim().length >= 10),
    creci: input.creci.trim().slice(0, 50),
    city: input.city.trim().slice(0, 80),
    neighborhoods: '',
    bio: input.bio.trim().slice(0, 1600),
    signature: '',
    avatarUrl: '',
    logoUrl: '',
    heroUrl: '',
    heroVideoUrl: '',
    instagram: '',
    website: '',
    watermarkEnabled: false,
    watermarkPosition: 'bottom-right' as const,
    watermarkOpacity: 24,
    watermarkScale: 14,
    watermarkMargin: 4,
    watermarkShadow: true,
    gaMeasurementId: '',
    status: 'pending' as BrokerStatus,
    role: 'broker' as const,
    planStatus: 'unselected' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const publicData = {
    brokerId: uid,
    ownerUid: uid,
    slug: finalSlug,
    name: privateData.name,
    creci: privateData.creci,
    city: privateData.city,
    neighborhoods: '',
    bio: privateData.bio,
    signature: '',
    avatarUrl: '',
    logoUrl: '',
    heroUrl: '',
    heroVideoUrl: '',
    instagram: '',
    website: '',
    confirmedWhatsapp: privateData.whatsappConfirmed ? privateData.whatsapp : '',
    publicPhone: privateData.phone,
    status: 'pending' as BrokerStatus,
    publishedCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'slugIndex', finalSlug), {
      slug: finalSlug,
      ownerUid: uid,
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'brokers', uid), privateData);
    await setDoc(doc(db, 'publicBrokers', uid), publicData);
    await logAudit(uid, privateData.name, 'broker_registered', 'broker', uid, 'Novo corretor cadastrado (aguardando escolha de plano e liberação)');
    return privateData as unknown as BrokerPrivate;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `brokers/${uid}`);
  }
}

export async function updateBrokerProfile(
  uid: string,
  current: BrokerPrivate,
  updates: Partial<BrokerPrivate>,
  publishedCount?: number
): Promise<BrokerPrivate> {
  const newSlug = updates.slug ? slugify(updates.slug, 64) : current.slug;
  if (newSlug !== current.slug) {
    const avail = await isSlugAvailable(newSlug, uid);
    if (!avail) {
      throw new Error('Este endereço (slug) já está em uso por outro corretor.');
    }
    try {
      await setDoc(doc(db, 'slugIndex', newSlug), {
        slug: newSlug,
        ownerUid: uid,
        createdAt: serverTimestamp(),
      });
      await deleteDoc(doc(db, 'slugIndex', current.slug));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `slugIndex/${newSlug}`);
    }
  }

  const nextWhatsapp = (updates.whatsapp ?? current.whatsapp).trim().slice(0, 32);
  const nextWhatsappConfirmed = Boolean((updates.whatsappConfirmed ?? current.whatsappConfirmed) && nextWhatsapp.length >= 10);

  const privateUpdate = {
    slug: newSlug,
    name: (updates.name ?? current.name).trim().slice(0, 100),
    email: (updates.email ?? current.email).trim().slice(0, 120),
    phone: (updates.phone ?? current.phone).trim().slice(0, 32),
    whatsapp: nextWhatsapp,
    whatsappConfirmed: nextWhatsappConfirmed,
    creci: (updates.creci ?? current.creci).trim().slice(0, 50),
    city: (updates.city ?? current.city).trim().slice(0, 80),
    neighborhoods: (updates.neighborhoods ?? current.neighborhoods).trim().slice(0, 240),
    bio: (updates.bio ?? current.bio).trim().slice(0, 1600),
    signature: (updates.signature ?? current.signature).trim().slice(0, 160),
    avatarUrl: (updates.avatarUrl ?? current.avatarUrl).trim().slice(0, 1000),
    logoUrl: (updates.logoUrl ?? current.logoUrl).trim().slice(0, 1000),
    heroUrl: (updates.heroUrl ?? current.heroUrl).trim().slice(0, 1000),
    heroVideoUrl: (updates.heroVideoUrl ?? current.heroVideoUrl).trim().slice(0, 1000),
    instagram: (updates.instagram ?? current.instagram).trim().slice(0, 120),
    website: (updates.website ?? current.website).trim().slice(0, 200),
    watermarkEnabled: Boolean(updates.watermarkEnabled ?? current.watermarkEnabled),
    watermarkPosition: updates.watermarkPosition ?? current.watermarkPosition ?? 'bottom-right',
    watermarkOpacity: Number(updates.watermarkOpacity ?? current.watermarkOpacity ?? 24),
    watermarkScale: Number(updates.watermarkScale ?? current.watermarkScale ?? 14),
    watermarkMargin: Number(updates.watermarkMargin ?? current.watermarkMargin ?? 4),
    watermarkShadow: Boolean(updates.watermarkShadow ?? current.watermarkShadow ?? true),
    gaMeasurementId: (updates.gaMeasurementId ?? current.gaMeasurementId).trim().slice(0, 40),
    updatedAt: serverTimestamp(),
  };

  const publicUpdate: Record<string, unknown> = {
    slug: privateUpdate.slug,
    name: privateUpdate.name,
    creci: privateUpdate.creci,
    city: privateUpdate.city,
    neighborhoods: privateUpdate.neighborhoods,
    bio: privateUpdate.bio,
    signature: privateUpdate.signature,
    avatarUrl: privateUpdate.avatarUrl,
    logoUrl: privateUpdate.logoUrl,
    heroUrl: privateUpdate.heroUrl,
    heroVideoUrl: privateUpdate.heroVideoUrl,
    instagram: privateUpdate.instagram,
    website: privateUpdate.website,
    confirmedWhatsapp: nextWhatsappConfirmed ? nextWhatsapp : '',
    publicPhone: privateUpdate.phone,
    updatedAt: serverTimestamp(),
  };
  if (typeof publishedCount === 'number') {
    publicUpdate.publishedCount = Math.max(0, publishedCount);
  }

  try {
    await updateDoc(doc(db, 'brokers', uid), privateUpdate);
    await updateDoc(doc(db, 'publicBrokers', uid), publicUpdate);
    return { ...current, ...privateUpdate } as BrokerPrivate;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `brokers/${uid}`);
  }
}

export async function listPublicBrokers(max = 50): Promise<BrokerPublic[]> {
  const path = 'publicBrokers';
  try {
    const q = query(collection(db, path), where('status', '==', 'active'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as BrokerPublic);
  } catch (err) {
    console.warn('Erro ao listar corretores públicos:', err);
    return [];
  }
}

export async function getPublicBrokerBySlug(slug: string): Promise<BrokerPublic | null> {
  const path = 'publicBrokers';
  try {
    const clean = slugify(slug, 64);
    const q = query(collection(db, path), where('slug', '==', clean), where('status', '==', 'active'), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs[0].data() as BrokerPublic;
  } catch (err) {
    console.warn('Erro ao buscar corretor por slug:', err);
    return null;
  }
}

export async function listAllBrokersAdmin(): Promise<BrokerPrivate[]> {
  const path = 'brokers';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as BrokerPrivate);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function setBrokerStatusAdmin(
  adminUid: string,
  adminLabel: string,
  brokerUid: string,
  status: BrokerStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'brokers', brokerUid), { status, updatedAt: serverTimestamp() });
    await updateDoc(doc(db, 'publicBrokers', brokerUid), { status, updatedAt: serverTimestamp() });
    await logAudit(adminUid, adminLabel, `broker_status_${status}`, 'broker', brokerUid, `Status alterado para ${status}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `brokers/${brokerUid}`);
  }
}

export async function requestBrokerPlan(
  uid: string,
  brokerName: string,
  planId: BrokerPlanId,
  months: number
): Promise<void> {
  const planDef = BROKER_PLANS[planId];
  const clampedMonths = planDef.fixedMonths ?? Math.max(1, Math.min(12, Math.round(months || 1)));
  const monthlyPrice = planDef.monthlyPrice;
  const totalPrice = calcPlanTotal(planId, clampedMonths);
  try {
    await updateDoc(doc(db, 'brokers', uid), {
      planId,
      planMonths: clampedMonths,
      planMonthlyPrice: monthlyPrice,
      planTotalPrice: totalPrice,
      planStatus: 'pending_payment',
      planRequestedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAudit(
      uid,
      brokerName,
      'broker_plan_requested',
      'broker',
      uid,
      `Solicitou ${BROKER_PLANS[planId].shortName} por ${clampedMonths} ${clampedMonths === 1 ? 'mês' : 'meses'} (R$ ${totalPrice.toFixed(2)})`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `brokers/${uid}`);
  }
}

export async function activateBrokerPlanAdmin(
  adminUid: string,
  adminLabel: string,
  broker: BrokerPrivate,
  planId: BrokerPlanId,
  months: number,
  extendFromCurrent = false
): Promise<void> {
  const planDef = BROKER_PLANS[planId];
  const clampedMonths = planDef.fixedMonths ?? Math.max(1, Math.min(12, Math.round(months || 1)));
  const monthlyPrice = planDef.monthlyPrice;
  const totalPrice = calcPlanTotal(planId, clampedMonths);

  const nowMs = Date.now();
  const currentExpMs = getTimestampMs(broker.planExpiresAt);
  const baseDate = extendFromCurrent && currentExpMs && currentExpMs > nowMs ? new Date(currentExpMs) : new Date(nowMs);
  const expiresDate = new Date(baseDate);
  expiresDate.setMonth(expiresDate.getMonth() + clampedMonths);

  try {
    await updateDoc(doc(db, 'brokers', broker.ownerUid), {
      status: 'active',
      planId,
      planMonths: clampedMonths,
      planMonthlyPrice: monthlyPrice,
      planTotalPrice: totalPrice,
      planStatus: 'active',
      planActivatedAt: serverTimestamp(),
      planExpiresAt: Timestamp.fromDate(expiresDate),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'publicBrokers', broker.ownerUid), {
      status: 'active',
      updatedAt: serverTimestamp(),
    });
    await logAudit(
      adminUid,
      adminLabel,
      'broker_plan_activated',
      'broker',
      broker.ownerUid,
      `Liberou ${BROKER_PLANS[planId].shortName} por ${clampedMonths} ${clampedMonths === 1 ? 'mês' : 'meses'} até ${expiresDate.toLocaleDateString('pt-BR')}`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `brokers/${broker.ownerUid}`);
  }
}

export async function expireBrokerPlanAdmin(
  adminUid: string,
  adminLabel: string,
  brokerUid: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'brokers', brokerUid), {
      status: 'suspended',
      planStatus: 'expired',
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'publicBrokers', brokerUid), {
      status: 'suspended',
      updatedAt: serverTimestamp(),
    });
    await logAudit(adminUid, adminLabel, 'broker_plan_expired', 'broker', brokerUid, 'Plano expirado / painel suspenso');
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `brokers/${brokerUid}`);
  }
}

// ------------------------------------------------------------------
// Properties
// ------------------------------------------------------------------
async function syncBrokerPublishedCount(brokerId: string): Promise<void> {
  try {
    const q = query(
      collection(db, 'properties'),
      where('ownerUid', '==', brokerId),
      where('status', '==', 'published'),
      limit(200)
    );
    const snap = await getDocs(q);
    await updateDoc(doc(db, 'publicBrokers', brokerId), {
      publishedCount: snap.size,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // non-fatal sync
  }
}

export async function listPublicProperties(max = 100): Promise<PropertyRecord[]> {
  const path = 'properties';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'), limit(max));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyRecord, 'id'>) }))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  } catch (err) {
    console.warn('Erro ao listar imóveis públicos:', err);
    return [];
  }
}

export async function listPublicPropertiesByBroker(brokerId: string, max = 100): Promise<PropertyRecord[]> {
  const path = 'properties';
  try {
    const q = query(
      collection(db, path),
      where('brokerId', '==', brokerId),
      where('status', '==', 'published'),
      limit(max)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyRecord, 'id'>) }))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  } catch (err) {
    console.warn('Erro ao listar imóveis do corretor:', err);
    return [];
  }
}

export async function getPublicPropertyBySlug(slug: string): Promise<PropertyRecord | null> {
  const path = 'properties';
  try {
    const clean = slugify(slug, 120);
    const q = query(collection(db, path), where('slug', '==', clean), where('status', '==', 'published'), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...(d.data() as Omit<PropertyRecord, 'id'>) };
  } catch (err) {
    console.warn('Erro ao buscar imóvel por slug:', err);
    return null;
  }
}

export async function listMyProperties(uid: string): Promise<PropertyRecord[]> {
  const path = 'properties';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listAllPropertiesAdmin(): Promise<PropertyRecord[]> {
  const path = 'properties';
  try {
    const q = query(collection(db, path), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveProperty(
  broker: BrokerPrivate,
  input: Omit<PropertyRecord, 'id' | 'ownerUid' | 'brokerId' | 'brokerName' | 'brokerSlug' | 'brokerCreci' | 'brokerAvatarUrl' | 'brokerConfirmedWhatsapp' | 'brokerPhone' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || makeSafeId('prop');
  const cleanSlug = slugify(input.slug || `${input.title}-${input.code}`, 120);
  const payload = {
    ownerUid: broker.ownerUid,
    brokerId: broker.ownerUid,
    brokerName: broker.name.slice(0, 100),
    brokerSlug: broker.slug.slice(0, 64),
    brokerCreci: broker.creci.slice(0, 50),
    brokerAvatarUrl: broker.avatarUrl.slice(0, 1000),
    brokerConfirmedWhatsapp: broker.whatsappConfirmed ? broker.whatsapp.slice(0, 32) : '',
    brokerPhone: broker.phone.slice(0, 32),
    slug: cleanSlug,
    code: input.code.trim().slice(0, 40) || `SA-${id.slice(-5).toUpperCase()}`,
    title: input.title.trim().slice(0, 140),
    purpose: input.purpose,
    type: input.type.trim().slice(0, 60),
    price: Number(input.price) || 0,
    priceOnRequest: Boolean(input.priceOnRequest),
    condoFee: Number(input.condoFee) || 0,
    iptu: Number(input.iptu) || 0,
    city: input.city.trim().slice(0, 80),
    neighborhood: input.neighborhood.trim().slice(0, 80),
    addressNote: (input.addressNote || '').trim().slice(0, 180),
    areaTotal: Number(input.areaTotal) || 0,
    areaPrivate: Number(input.areaPrivate) || 0,
    bedrooms: Number(input.bedrooms) || 0,
    suites: Number(input.suites) || 0,
    bathrooms: Number(input.bathrooms) || 0,
    parkingSpots: Number(input.parkingSpots) || 0,
    description: (input.description || '').trim().slice(0, 4000),
    features: (input.features || []).map((f) => String(f).trim()).filter(Boolean).slice(0, 20),
    coverUrl: (input.coverUrl || '').trim().slice(0, 1000),
    coverOriginalUrl: (input.coverOriginalUrl || '').trim().slice(0, 1000),
    galleryUrls: (input.galleryUrls || []).map((u) => String(u).trim()).filter(Boolean).slice(0, 12),
    videoUrl: (input.videoUrl || '').trim().slice(0, 1000),
    videoDuration: (input.videoDuration || '').trim().slice(0, 24),
    virtualTourUrl: (input.virtualTourUrl || '').trim().slice(0, 1000),
    watermarkEnabled: Boolean(input.watermarkEnabled),
    status: input.status,
    featured: Boolean(input.featured),
    sortOrder: Number(input.sortOrder) || 0,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'properties', existingId), payload);
    } else {
      await setDoc(doc(db, 'properties', id), { ...payload, createdAt: serverTimestamp() });
    }
    await syncBrokerPublishedCount(broker.ownerUid);
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `properties/${id}`);
  }
}

export async function moderatePropertyStatusAdmin(
  adminUid: string,
  adminLabel: string,
  propertyId: string,
  brokerId: string,
  status: 'published' | 'hidden'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'properties', propertyId), { status, updatedAt: serverTimestamp() });
    await syncBrokerPublishedCount(brokerId);
    await logAudit(adminUid, adminLabel, `property_moderated_${status}`, 'property', propertyId, `Imóvel alterado para ${status}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `properties/${propertyId}`);
  }
}

export async function deleteProperty(propertyId: string, brokerId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'properties', propertyId));
    await syncBrokerPublishedCount(brokerId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `properties/${propertyId}`);
  }
}

// ------------------------------------------------------------------
// Developments
// ------------------------------------------------------------------
export async function listMyDevelopments(uid: string): Promise<DevelopmentRecord[]> {
  try {
    const q = query(collection(db, 'developments'), where('ownerUid', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DevelopmentRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'developments');
  }
}

export async function listPublicDevelopmentsByBroker(brokerSlug: string): Promise<DevelopmentRecord[]> {
  try {
    const q = query(
      collection(db, 'developments'),
      where('brokerSlug', '==', slugify(brokerSlug, 64)),
      where('status', '==', 'published'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DevelopmentRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function saveDevelopment(
  broker: BrokerPrivate,
  input: Omit<DevelopmentRecord, 'id' | 'ownerUid' | 'brokerSlug' | 'brokerName' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || makeSafeId('dev');
  const payload = {
    ownerUid: broker.ownerUid,
    brokerSlug: broker.slug,
    brokerName: broker.name,
    slug: slugify(input.slug || input.title, 120),
    title: input.title.trim().slice(0, 140),
    workStatus: input.workStatus,
    city: input.city.trim().slice(0, 80),
    neighborhood: input.neighborhood.trim().slice(0, 80),
    typologies: input.typologies.trim().slice(0, 240),
    description: input.description.trim().slice(0, 3000),
    coverUrl: input.coverUrl.trim().slice(0, 1000),
    videoUrl: input.videoUrl.trim().slice(0, 1000),
    status: input.status,
    updatedAt: serverTimestamp(),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, 'developments', existingId), payload);
    } else {
      await setDoc(doc(db, 'developments', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `developments/${id}`);
  }
}

export async function deleteDevelopment(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'developments', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `developments/${id}`);
  }
}

// ------------------------------------------------------------------
// Landing Pages (/oferta/[slug])
// ------------------------------------------------------------------
export async function listMyLandingPages(uid: string): Promise<LandingPageRecord[]> {
  try {
    const q = query(collection(db, 'landingPages'), where('ownerUid', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LandingPageRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'landingPages');
  }
}

export async function getPublicLandingPageBySlug(slug: string): Promise<LandingPageRecord | null> {
  try {
    const q = query(
      collection(db, 'landingPages'),
      where('slug', '==', slugify(slug, 120)),
      where('status', '==', 'published'),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...(d.data() as Omit<LandingPageRecord, 'id'>) };
  } catch {
    return null;
  }
}

export async function saveLandingPage(
  broker: BrokerPrivate,
  input: Omit<LandingPageRecord, 'id' | 'ownerUid' | 'brokerSlug' | 'brokerName' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || makeSafeId('lp');
  const payload = {
    ownerUid: broker.ownerUid,
    brokerSlug: broker.slug,
    brokerName: broker.name,
    slug: slugify(input.slug || input.headline, 120),
    headline: input.headline.trim().slice(0, 140),
    subheadline: input.subheadline.trim().slice(0, 300),
    propertyId: input.propertyId.trim().slice(0, 128),
    ctaText: input.ctaText.trim().slice(0, 60) || 'Solicitar atendimento',
    coverUrl: input.coverUrl.trim().slice(0, 1000),
    status: input.status,
    updatedAt: serverTimestamp(),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, 'landingPages', existingId), payload);
    } else {
      await setDoc(doc(db, 'landingPages', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `landingPages/${id}`);
  }
}

export async function deleteLandingPage(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'landingPages', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `landingPages/${id}`);
  }
}

// ------------------------------------------------------------------
// Leads
// ------------------------------------------------------------------
export async function submitLead(input: {
  brokerId: string;
  propertyId?: string;
  propertyTitle?: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  source: LeadRecord['source'];
  lgpdConsent: boolean;
}): Promise<string> {
  if (!input.lgpdConsent) {
    throw new Error('É necessário concordar com a Política de Privacidade (LGPD) para enviar.');
  }
  const id = makeSafeId('lead');
  const payload = {
    brokerId: input.brokerId || 'platform',
    propertyId: (input.propertyId || '').slice(0, 128),
    propertyTitle: (input.propertyTitle || '').slice(0, 140),
    name: input.name.trim().slice(0, 120),
    email: input.email.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 40),
    message: input.message.trim().slice(0, 1500),
    source: input.source,
    lgpdConsent: true,
    status: 'new' as const,
    notes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'leads', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `leads/${id}`);
  }
}

export async function listMyLeads(uid: string): Promise<LeadRecord[]> {
  try {
    const q = query(collection(db, 'leads'), where('brokerId', '==', uid), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LeadRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'leads');
  }
}

export async function listAllLeadsAdmin(): Promise<LeadRecord[]> {
  try {
    const q = query(collection(db, 'leads'), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LeadRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'leads');
  }
}

export async function updateLead(id: string, status: LeadStatus, notes: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'leads', id), {
      status,
      notes: notes.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `leads/${id}`);
  }
}

export async function deleteLead(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'leads', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `leads/${id}`);
  }
}

// ------------------------------------------------------------------
// Testimonials & Audit Logs
// ------------------------------------------------------------------
export async function listPublicTestimonials(): Promise<TestimonialRecord[]> {
  try {
    const q = query(collection(db, 'testimonials'), where('published', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TestimonialRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function listAllTestimonialsAdmin(): Promise<TestimonialRecord[]> {
  try {
    const q = query(collection(db, 'testimonials'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TestimonialRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'testimonials');
  }
}

export async function saveTestimonial(
  input: { authorName: string; role: string; quote: string; published: boolean },
  existingId?: string
): Promise<string> {
  const id = existingId || makeSafeId('tst');
  const payload = {
    authorName: input.authorName.trim().slice(0, 100),
    role: input.role.trim().slice(0, 100),
    quote: input.quote.trim().slice(0, 600),
    published: Boolean(input.published),
    updatedAt: serverTimestamp(),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, 'testimonials', existingId), payload);
    } else {
      await setDoc(doc(db, 'testimonials', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `testimonials/${id}`);
  }
}

export async function deleteTestimonial(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'testimonials', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `testimonials/${id}`);
  }
}

export async function logAudit(
  actorUid: string,
  actorLabel: string,
  action: string,
  targetType: string,
  targetId: string,
  summary: string
): Promise<void> {
  try {
    const id = makeSafeId('log');
    await setDoc(doc(db, 'auditLogs', id), {
      actorUid,
      actorLabel: actorLabel.slice(0, 100),
      action: action.slice(0, 120),
      targetType: targetType.slice(0, 40),
      targetId: targetId.slice(0, 128),
      summary: summary.slice(0, 280),
      createdAt: serverTimestamp(),
    });
  } catch {
    // non-fatal
  }
}

export async function listAuditLogsAdmin(): Promise<AuditLogRecord[]> {
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) }));
  } catch (err) {
    console.warn('Erro ao carregar auditLogs:', err);
    return [];
  }
}
