import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Lock,
  LogOut,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteDevelopment,
  deleteLandingPage,
  deleteLead,
  deleteProperty,
  listMyDevelopments,
  listMyLandingPages,
  listMyLeads,
  listMyProperties,
  saveDevelopment,
  saveLandingPage,
  saveProperty,
  updateBrokerProfile,
  updateLead,
} from '../lib/repository';
import { uploadTenantMedia } from '../lib/storage';
import { applyWatermarkToImage } from '../lib/watermark';
import {
  detectVideoDuration,
  exportLeadsToCSV,
  extractErrorMessage,
  formatBRL,
  formatDateBR,
  getBrokerRemainingDays,
  hasCrmAccess,
  isBrokerPanelUnlocked,
  slugify,
} from '../lib/utils';
import { updatePageSEO } from '../lib/seo';
import {
  BROKER_PLANS,
  PROPERTY_TYPES,
  type BrokerPrivate,
  type DevelopmentRecord,
  type LandingPageRecord,
  type LeadRecord,
  type LeadStatus,
  type PropertyPurpose,
  type PropertyRecord,
  type PropertyStatus,
  type WorkStatus,
} from '../types/domain';
import { WatermarkStudio } from '../components/WatermarkStudio';
import { useToast } from '../components/Toast';

type PanelTab = 'overview' | 'properties' | 'developments' | 'lps' | 'watermark' | 'leads' | 'settings';

export function BrokerPanelPage() {
  const { user, authReady, broker, brokerLoaded, isAdmin, signOut, refreshBroker } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [tab, setTab] = useState<PanelTab>('overview');
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [developments, setDevelopments] = useState<DevelopmentRecord[]>([]);
  const [lps, setLps] = useState<LandingPageRecord[]>([]);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Property editor state
  const [editingPropId, setEditingPropId] = useState<string | undefined>(undefined);
  const [showPropForm, setShowPropForm] = useState(false);
  const [pTitle, setPTitle] = useState('');
  const [pCode, setPCode] = useState('');
  const [pPurpose, setPPurpose] = useState<PropertyPurpose>('venda');
  const [pType, setPType] = useState<string>(PROPERTY_TYPES[0]);
  const [pPrice, setPPrice] = useState('');
  const [pOnRequest, setPOnRequest] = useState(false);
  const [pCondo, setPCondo] = useState('');
  const [pIptu, setPIptu] = useState('');
  const [pCity, setPCity] = useState('');
  const [pNeighborhood, setPNeighborhood] = useState('');
  const [pAreaPrivate, setPAreaPrivate] = useState('');
  const [pAreaTotal, setPAreaTotal] = useState('');
  const [pBeds, setPBeds] = useState('');
  const [pSuites, setPSuites] = useState('');
  const [pBaths, setPBaths] = useState('');
  const [pParking, setPParking] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pFeatures, setPFeatures] = useState('');
  const [pCoverUrl, setPCoverUrl] = useState('');
  const [pCoverOriginal, setPCoverOriginal] = useState('');
  const [pGalleryText, setPGalleryText] = useState('');
  const [pVideoUrl, setPVideoUrl] = useState('');
  const [pVideoDuration, setPVideoDuration] = useState('');
  const [pVirtualTour, setPVirtualTour] = useState('');
  const [pWatermark, setPWatermark] = useState(true);
  const [pStatus, setPStatus] = useState<PropertyStatus>('published');
  const [pFeatured, setPFeatured] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [savingProp, setSavingProp] = useState(false);

  // Development form
  const [dTitle, setDTitle] = useState('');
  const [dCity, setDCity] = useState('');
  const [dNeighborhood, setDNeighborhood] = useState('');
  const [dWorkStatus, setDWorkStatus] = useState<WorkStatus>('lancamento');
  const [dTypologies, setDTypologies] = useState('');
  const [dCover, setDCover] = useState('');
  const [dDesc, setDDesc] = useState('');
  const [dStatus, setDStatus] = useState<PropertyStatus>('published');

  // Landing Page form
  const [lpHeadline, setLpHeadline] = useState('');
  const [lpSub, setLpSub] = useState('');
  const [lpPropId, setLpPropId] = useState('');
  const [lpCta, setLpCta] = useState('Solicitar apresentação');
  const [lpCover, setLpCover] = useState('');
  const [lpStatus, setLpStatus] = useState<PropertyStatus>('published');

  // Settings form
  const [sName, setSName] = useState('');
  const [sSlug, setSSlug] = useState('');
  const [sCreci, setSCreci] = useState('');
  const [sCity, setSCity] = useState('');
  const [sNeighborhoods, setSNeighborhoods] = useState('');
  const [sBio, setSBio] = useState('');
  const [sSig, setSSig] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sWhatsapp, setSWhatsapp] = useState('');
  const [sWaConfirmed, setSWaConfirmed] = useState(false);
  const [sAvatar, setSAvatar] = useState('');
  const [sLogo, setSLogo] = useState('');
  const [sHero, setSHero] = useState('');
  const [sHeroVideo, setSHeroVideo] = useState('');
  const [sIg, setSIg] = useState('');
  const [sWeb, setSWeb] = useState('');
  const [sGa, setSGa] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsUploadPct, setSettingsUploadPct] = useState<number | null>(null);
  const [settingsUploadLabel, setSettingsUploadLabel] = useState('');

  useEffect(() => {
    updatePageSEO({
      title: 'Painel do Corretor — SA Imóveis',
      noIndex: true,
    });
  }, []);

  useEffect(() => {
    if (authReady && !user) navigate('/login', { replace: true });
    if (authReady && brokerLoaded && user && !broker && !isAdmin) navigate('/login', { replace: true });
    if (authReady && brokerLoaded && user && broker && !isAdmin && !isBrokerPanelUnlocked(broker)) {
      navigate('/planos', { replace: true });
    }
  }, [authReady, brokerLoaded, user, broker, isAdmin, navigate]);

  useEffect(() => {
    if (!broker) return;
    setSName(broker.name);
    setSSlug(broker.slug);
    setSCreci(broker.creci);
    setSCity(broker.city);
    setSNeighborhoods(broker.neighborhoods);
    setSBio(broker.bio);
    setSSig(broker.signature);
    setSPhone(broker.phone);
    setSWhatsapp(broker.whatsapp);
    setSWaConfirmed(broker.whatsappConfirmed);
    setSAvatar(broker.avatarUrl);
    setSLogo(broker.logoUrl);
    setSHero(broker.heroUrl);
    setSHeroVideo(broker.heroVideoUrl);
    setSIg(broker.instagram);
    setSWeb(broker.website);
    setSGa(broker.gaMeasurementId);
  }, [broker]);

  const loadAll = useCallback(async () => {
    if (!user || !broker) return;
    if (!isAdmin && !isBrokerPanelUnlocked(broker)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const canReadLeads = isAdmin || hasCrmAccess(broker);
      const [p, d, l, ld] = await Promise.all([
        listMyProperties(user.uid),
        listMyDevelopments(user.uid),
        listMyLandingPages(user.uid),
        canReadLeads ? listMyLeads(user.uid) : Promise.resolve([]),
      ]);
      setProperties(p);
      setDevelopments(d);
      setLps(l);
      setLeads(ld);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [user, broker, isAdmin, showToast]);

  useEffect(() => {
    if (authReady && user && broker) {
      void loadAll();
    }
  }, [authReady, user, broker, loadAll]);

  if (!authReady || !brokerLoaded) {
    return (
      <div className="min-h-[60vh] bg-[#F7F9FC] flex items-center justify-center p-8">
        <p className="text-sm text-[#64748B]">Carregando painel isolado...</p>
      </div>
    );
  }

  if (!broker) {
    return (
      <div className="min-h-[70vh] bg-[#F7F9FC] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white border border-[#D6E6F5] rounded-3xl p-8 md:p-10 text-center space-y-4">
          <h1 className="font-display text-3xl text-[#0B3A6E]">Painel do Corretor</h1>
          <p className="text-sm text-[#64748B] leading-relaxed">
            Você está conectado com a conta de Super-Admin (<strong className="text-[#0F172A]">{user?.email}</strong>). Para acessar ou criar um Painel do Corretor, entre com uma conta de corretor.
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={async () => {
                await signOut();
                navigate('/login');
              }}
              className="w-full py-3 rounded-full bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-xs font-semibold cursor-pointer"
            >
              Entrar ou cadastrar como corretor
            </button>
            <Link
              to="/admin"
              className="w-full py-3 rounded-full border border-[#D6E6F5] text-[#0B3A6E] hover:bg-[#E8F1FA] text-xs font-semibold"
            >
              Ir para Super-Admin
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const crmUnlocked = isAdmin || hasCrmAccess(broker);
  const remainingDays = getBrokerRemainingDays(broker);
  const currentPlanLabel = broker.planId ? BROKER_PLANS[broker.planId].shortName : 'Plano ativo';
  const publicUrl = `${window.location.origin}/corretor/${broker.slug}`;
  const publishedCount = properties.filter((p) => p.status === 'published').length;
  const hiddenOrDraftCount = properties.length - publishedCount;
  const featuredCount = properties.filter((p) => p.featured).length;
  const newLeadsCount = leads.filter((l) => l.status === 'new').length;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      showToast('Link do seu site individual copiado!', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(publicUrl, 'info');
    }
  };

  const resetPropForm = () => {
    setEditingPropId(undefined);
    setPTitle('');
    setPCode(`SA-${Date.now().toString().slice(-4)}`);
    setPPurpose('venda');
    setPType(PROPERTY_TYPES[0]);
    setPPrice('');
    setPOnRequest(false);
    setPCondo('');
    setPIptu('');
    setPCity(broker.city || '');
    setPNeighborhood('');
    setPAreaPrivate('');
    setPAreaTotal('');
    setPBeds('');
    setPSuites('');
    setPBaths('');
    setPParking('');
    setPDesc('');
    setPFeatures('');
    setPCoverUrl('');
    setPCoverOriginal('');
    setPGalleryText('');
    setPVideoUrl('');
    setPVideoDuration('');
    setPVirtualTour('');
    setPWatermark(broker.watermarkEnabled);
    setPStatus('published');
    setPFeatured(false);
  };

  const startEditProp = (p: PropertyRecord) => {
    setEditingPropId(p.id);
    setPTitle(p.title);
    setPCode(p.code);
    setPPurpose(p.purpose);
    setPType(p.type);
    setPPrice(p.price ? String(p.price) : '');
    setPOnRequest(p.priceOnRequest);
    setPCondo(p.condoFee ? String(p.condoFee) : '');
    setPIptu(p.iptu ? String(p.iptu) : '');
    setPCity(p.city);
    setPNeighborhood(p.neighborhood);
    setPAreaPrivate(p.areaPrivate ? String(p.areaPrivate) : '');
    setPAreaTotal(p.areaTotal ? String(p.areaTotal) : '');
    setPBeds(p.bedrooms ? String(p.bedrooms) : '');
    setPSuites(p.suites ? String(p.suites) : '');
    setPBaths(p.bathrooms ? String(p.bathrooms) : '');
    setPParking(p.parkingSpots ? String(p.parkingSpots) : '');
    setPDesc(p.description);
    setPFeatures((p.features || []).join(', '));
    setPCoverUrl(p.coverUrl);
    setPCoverOriginal(p.coverOriginalUrl);
    setPGalleryText((p.galleryUrls || []).join('\n'));
    setPVideoUrl(p.videoUrl);
    setPVideoDuration(p.videoDuration);
    setPVirtualTour(p.virtualTourUrl);
    setPWatermark(p.watermarkEnabled);
    setPStatus(p.status);
    setPFeatured(p.featured);
    setShowPropForm(true);
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadPct(0);
    try {
      const origRes = await uploadTenantMedia(broker.ownerUid, 'originals', file, file.name, (pct) =>
        setUploadPct(Math.round(pct * 0.5))
      );
      setPCoverOriginal(origRes.url);

      const wmLogo = broker.logoUrl || '/sa-imoveis-logo.svg';
      if (pWatermark && wmLogo) {
        const wm = await applyWatermarkToImage(file, {
          enabled: true,
          logoUrl: wmLogo,
          position: broker.watermarkPosition || 'bottom-right',
          opacity: broker.watermarkOpacity || 24,
          scale: broker.watermarkScale || 14,
          margin: broker.watermarkMargin || 4,
          shadow: broker.watermarkShadow ?? true,
        });
        const wmRes = await uploadTenantMedia(broker.ownerUid, 'images', wm.blob, 'capa.webp', (pct) =>
          setUploadPct(50 + Math.round(pct * 0.5))
        );
        setPCoverUrl(wmRes.url);
      } else {
        setPCoverUrl(origRes.url);
        setUploadPct(100);
      }
      showToast(
        origRes.provider === 'vercel-blob'
          ? 'Imagem enviada para o Vercel Blob com sucesso.'
          : 'Imagem enviada com sucesso.',
        'success'
      );
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      window.setTimeout(() => setUploadPct(null), 800);
    }
  };

  const handleGalleryBatchUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 12);
    if (files.length === 0) return;
    const wmLogo = broker.logoUrl || '/sa-imoveis-logo.svg';
    setUploadPct(0);
    const uploadedUrls: string[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        let payload: File | Blob = f;
        let outName = f.name;
        if (pWatermark && wmLogo) {
          try {
            const wm = await applyWatermarkToImage(f, {
              enabled: true,
              logoUrl: wmLogo,
              position: broker.watermarkPosition || 'bottom-right',
              opacity: broker.watermarkOpacity || 24,
              scale: broker.watermarkScale || 14,
              margin: broker.watermarkMargin || 4,
              shadow: broker.watermarkShadow ?? true,
            });
            payload = wm.blob;
            outName = `galeria-${i + 1}.webp`;
          } catch {
            // fallback to original file if canvas watermarking fails
          }
        }
        const res = await uploadTenantMedia(broker.ownerUid, 'images', payload, outName, (pct) => {
          const overall = Math.round(((i + pct / 100) / files.length) * 100);
          setUploadPct(overall);
        });
        uploadedUrls.push(res.url);
      }
      if (uploadedUrls.length > 0) {
        const existing = pGalleryText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
        const merged = [...existing, ...uploadedUrls].slice(0, 12);
        setPGalleryText(merged.join('\n'));
        showToast(`${uploadedUrls.length} foto(s) adicionada(s) à galeria.`, 'success');
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      e.target.value = '';
      window.setTimeout(() => setUploadPct(null), 800);
    }
  };

  const handleVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024 * 1024) {
      showToast('O vídeo excede o limite de 500 MB.', 'error');
      return;
    }
    setUploadPct(0);
    try {
      const dur = await detectVideoDuration(file);
      if (dur) setPVideoDuration(dur);
      const res = await uploadTenantMedia(broker.ownerUid, 'videos', file, file.name, (pct) => setUploadPct(pct));
      setPVideoUrl(res.url);
      showToast(`Vídeo enviado${dur ? ` (${dur})` : ''}.`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      window.setTimeout(() => setUploadPct(null), 800);
    }
  };

  const handleSettingsMediaUpload = async (
    kind: 'avatar' | 'logo' | 'hero' | 'heroVideo',
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (kind === 'heroVideo' && file.size > 500 * 1024 * 1024) {
      showToast('O vídeo excede o limite de 500 MB.', 'error');
      return;
    }
    const labels = {
      avatar: 'Foto do corretor',
      logo: 'Logo marca',
      hero: 'Capa do hero',
      heroVideo: 'Vídeo do hero',
    };
    const folders = {
      avatar: 'avatars' as const,
      logo: 'branding' as const,
      hero: 'heroes' as const,
      heroVideo: 'videos' as const,
    };
    setSettingsUploadLabel(labels[kind]);
    setSettingsUploadPct(0);
    try {
      const res = await uploadTenantMedia(broker.ownerUid, folders[kind], file, file.name, (pct) =>
        setSettingsUploadPct(pct)
      );
      if (kind === 'avatar') setSAvatar(res.url);
      if (kind === 'logo') setSLogo(res.url);
      if (kind === 'hero') setSHero(res.url);
      if (kind === 'heroVideo') setSHeroVideo(res.url);
      showToast(
        `${labels[kind]} enviada${res.provider === 'vercel-blob' ? ' para o Vercel Blob' : ''}. Clique em “Salvar configurações” para publicar.`,
        'success'
      );
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      e.target.value = '';
      window.setTimeout(() => {
        setSettingsUploadPct(null);
        setSettingsUploadLabel('');
      }, 900);
    }
  };

  const handleSimpleCoverUpload = async (
    setter: (url: string) => void,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadPct(0);
    try {
      const res = await uploadTenantMedia(broker.ownerUid, 'images', file, file.name, (pct) => setUploadPct(pct));
      setter(res.url);
      showToast('Imagem enviada com sucesso.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      e.target.value = '';
      window.setTimeout(() => setUploadPct(null), 800);
    }
  };

  const handleSaveProperty = async (e: FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim() || !pCity.trim() || !pNeighborhood.trim()) {
      showToast('Preencha título, cidade e bairro.', 'error');
      return;
    }
    setSavingProp(true);
    try {
      await saveProperty(
        broker,
        {
          slug: slugify(`${pTitle}-${pCode}`, 120),
          code: pCode || `SA-${Date.now().toString().slice(-4)}`,
          title: pTitle,
          purpose: pPurpose,
          type: pType,
          price: Number(pPrice) || 0,
          priceOnRequest: pOnRequest,
          condoFee: Number(pCondo) || 0,
          iptu: Number(pIptu) || 0,
          city: pCity,
          neighborhood: pNeighborhood,
          addressNote: '',
          areaTotal: Number(pAreaTotal) || 0,
          areaPrivate: Number(pAreaPrivate) || 0,
          bedrooms: Number(pBeds) || 0,
          suites: Number(pSuites) || 0,
          bathrooms: Number(pBaths) || 0,
          parkingSpots: Number(pParking) || 0,
          description: pDesc,
          features: pFeatures
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 20),
          coverUrl: pCoverUrl,
          coverOriginalUrl: pCoverOriginal,
          galleryUrls: pGalleryText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12),
          videoUrl: pVideoUrl,
          videoDuration: pVideoDuration,
          virtualTourUrl: pVirtualTour,
          watermarkEnabled: pWatermark,
          status: pStatus,
          featured: pFeatured,
          sortOrder: 0,
        },
        editingPropId
      );
      showToast(editingPropId ? 'Imóvel atualizado.' : 'Imóvel salvo com sucesso.', 'success');
      setShowPropForm(false);
      resetPropForm();
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSavingProp(false);
    }
  };

  const handleSaveSettings = async (updates: Partial<BrokerPrivate>) => {
    const updated = await updateBrokerProfile(broker.ownerUid, broker, updates, publishedCount);
    await refreshBroker();
    return void updated;
  };

  const handleSaveProfileForm = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await handleSaveSettings({
        name: sName,
        slug: slugify(sSlug || sName, 64),
        creci: sCreci,
        city: sCity,
        neighborhoods: sNeighborhoods,
        bio: sBio,
        signature: sSig,
        phone: sPhone,
        whatsapp: sWhatsapp,
        whatsappConfirmed: sWaConfirmed,
        avatarUrl: sAvatar,
        logoUrl: sLogo,
        heroUrl: sHero,
        heroVideoUrl: sHeroVideo,
        instagram: sIg,
        website: sWeb,
        gaMeasurementId: sGa,
      });
      showToast('Configurações do site individual atualizadas.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleReapplyWatermarkBatch = async (settings: {
    enabled: boolean;
    logoUrl: string;
    position: BrokerPrivate['watermarkPosition'];
    opacity: number;
    scale: number;
    margin: number;
    shadow: boolean;
  }): Promise<number> => {
    const targets = properties.filter((p) => p.coverOriginalUrl && p.watermarkEnabled);
    let count = 0;
    for (const prop of targets) {
      try {
        const res = await applyWatermarkToImage(prop.coverOriginalUrl, settings);
        const uploaded = await uploadTenantMedia(broker.ownerUid, 'images', res.blob, `${prop.code}.webp`);
        await saveProperty(broker, { ...prop, coverUrl: uploaded.url }, prop.id);
        count++;
      } catch {
        // skip inaccessible CORS/storage item
      }
    }
    if (count > 0) await loadAll();
    return count;
  };

  const handleCreateDev = async (e: FormEvent) => {
    e.preventDefault();
    if (!dTitle.trim() || !dCity.trim()) return;
    try {
      await saveDevelopment(broker, {
        slug: slugify(dTitle, 120),
        title: dTitle,
        workStatus: dWorkStatus,
        city: dCity,
        neighborhood: dNeighborhood,
        typologies: dTypologies,
        description: dDesc,
        coverUrl: dCover,
        videoUrl: '',
        status: dStatus,
      });
      setDTitle('');
      setDCity('');
      setDNeighborhood('');
      setDTypologies('');
      setDCover('');
      setDDesc('');
      showToast('Empreendimento salvo.', 'success');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCreateLp = async (e: FormEvent) => {
    e.preventDefault();
    if (!lpHeadline.trim()) return;
    try {
      await saveLandingPage(broker, {
        slug: slugify(lpHeadline, 120),
        headline: lpHeadline,
        subheadline: lpSub,
        propertyId: lpPropId,
        ctaText: lpCta,
        coverUrl: lpCover,
        status: lpStatus,
      });
      setLpHeadline('');
      setLpSub('');
      setLpPropId('');
      setLpCover('');
      showToast('Landing page criada.', 'success');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const tabs: { id: PanelTab; label: string }[] = [
    { id: 'overview', label: 'Visão Geral' },
    { id: 'properties', label: `Imóveis (${properties.length})` },
    { id: 'developments', label: 'Empreendimentos' },
    { id: 'lps', label: 'Landing Pages' },
    { id: 'watermark', label: 'Marca d’Água' },
    { id: 'leads', label: crmUnlocked ? `CRM / Leads (${newLeadsCount})` : 'CRM (Upgrade)' },
    { id: 'settings', label: 'Meu Site' },
  ];

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      {/* Panel header */}
      <div className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#1E6BB8]">
                Painel isolado · {broker.status === 'active' ? 'Ativo' : broker.status === 'pending' ? 'Aguardando aprovação' : 'Suspenso'}
              </p>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E8F1FA] text-[#0B3A6E] text-[10px] font-bold">
                <Sparkles className="w-3 h-3 text-[#1E6BB8]" />
                {currentPlanLabel}
                {remainingDays !== null ? ` · ${remainingDays}d restantes` : ''}
              </span>
            </div>
            <h1 className="font-display text-3xl md:text-4xl text-[#0B3A6E]">{broker.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/planos"
              className="px-4 py-2 text-xs font-semibold text-[#1E6BB8] bg-[#F4F8FC] border border-[#D6E6F5] rounded-full hover:bg-[#E8F1FA]"
            >
              Meu plano
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className="px-4 py-2 text-xs font-semibold text-[#0B3A6E] border border-[#D6E6F5] rounded-full hover:bg-[#E8F1FA]"
              >
                Super-Admin
              </Link>
            )}
            <Link
              to={`/corretor/${broker.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B3A6E] border border-[#D6E6F5] rounded-full hover:bg-[#E8F1FA]"
            >
              Ver meu site
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#64748B] hover:text-[#0B3A6E] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>

        {/* Sub-nav tabs */}
        <div className="max-w-[1360px] mx-auto px-5 md:px-10 flex gap-6 overflow-x-auto border-t border-[#F0F4F8]">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-3.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-[#0B3A6E] text-[#0B3A6E]'
                  : 'border-transparent text-[#64748B] hover:text-[#0B3A6E]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Warning banner if pending/suspended */}
      {broker.status !== 'active' && (
        <div className="max-w-[1360px] mx-auto px-5 md:px-10 pt-6">
          <div className="bg-amber-50 border border-amber-200 px-5 py-3 text-sm text-amber-900">
            {broker.status === 'pending'
              ? 'Seu cadastro está aguardando aprovação do Super-Admin. Você já pode preparar seus imóveis em rascunho; assim que aprovado, seu site individual ficará público.'
              : 'Seu perfil está temporariamente suspenso pela administração. Seu site individual está fora do ar.'}
          </div>
        </div>
      )}

      <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-8">
        {loading ? (
          <div className="h-64 bg-white border border-[#E2E8F0] animate-pulse" />
        ) : (
          <>
            {/* OVERVIEW */}
            {tab === 'overview' && (
              <div className="space-y-8">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Publicados', val: publishedCount },
                    { label: 'Rascunho / Ocultos', val: hiddenOrDraftCount },
                    { label: 'Destaques', val: featuredCount },
                    { label: 'Leads novos', val: newLeadsCount },
                  ].map((k) => (
                    <div key={k.label} className="bg-white border border-[#E2E8F0] p-6">
                      <p className="text-[11px] tracking-[0.14em] uppercase text-[#64748B] mb-2">{k.label}</p>
                      <p className="font-display text-4xl text-[#0B3A6E] tabular-nums">{k.val}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-white border border-[#D6E6F5] p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="min-w-0">
                    <p className="text-[11px] tracking-[0.16em] uppercase text-[#1E6BB8] mb-2">
                      Seu site individual automático
                    </p>
                    <p className="text-base md:text-lg font-medium text-[#0B3A6E] truncate">{publicUrl}</p>
                    <p className="text-xs text-[#64748B] mt-1">
                      Atualizado automaticamente sempre que você publica ou edita um imóvel.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={copyLink}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-xs font-semibold rounded-full cursor-pointer"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copied ? 'Copiado' : 'Copiar link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetPropForm();
                        setShowPropForm(true);
                        setTab('properties');
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#D6E6F5] text-[#0B3A6E] text-xs font-semibold rounded-full hover:bg-[#E8F1FA] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Novo imóvel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* PROPERTIES */}
            {tab === 'properties' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-3xl text-[#0B3A6E]">Meus imóveis</h2>
                  <button
                    type="button"
                    onClick={() => {
                      resetPropForm();
                      setShowPropForm((v) => !v);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full hover:bg-[#0A4A8A] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {showPropForm ? 'Fechar formulário' : 'Cadastrar imóvel'}
                  </button>
                </div>

                {showPropForm && (
                  <form onSubmit={handleSaveProperty} className="bg-white border border-[#D6E6F5] p-6 md:p-8 space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className="md:col-span-6">
                        <label className="block text-xs font-medium mb-1">Título do imóvel *</label>
                        <input type="text" required value={pTitle} onChange={(e) => setPTitle(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm outline-none focus:border-[#0B3A6E]" />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium mb-1">Código *</label>
                        <input type="text" required value={pCode} onChange={(e) => setPCode(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm outline-none" />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium mb-1">Finalidade</label>
                        <select value={pPurpose} onChange={(e) => setPPurpose(e.target.value as PropertyPurpose)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm bg-white">
                          <option value="venda">Venda</option>
                          <option value="aluguel">Aluguel</option>
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium mb-1">Tipo</label>
                        <select value={pType} onChange={(e) => setPType(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm bg-white">
                          {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-medium mb-1">Valor (R$)</label>
                        <input type="number" min="0" value={pPrice} disabled={pOnRequest} onChange={(e) => setPPrice(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm tabular-nums disabled:bg-[#F0F4F8]" />
                        <label className="mt-1.5 flex items-center gap-1.5 text-xs text-[#64748B] cursor-pointer">
                          <input type="checkbox" checked={pOnRequest} onChange={(e) => setPOnRequest(e.target.checked)} className="accent-[#0B3A6E]" />
                          Sob consulta
                        </label>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Cidade *</label>
                        <input type="text" required value={pCity} onChange={(e) => setPCity(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Bairro *</label>
                        <input type="text" required value={pNeighborhood} onChange={(e) => setPNeighborhood(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Status</label>
                        <select value={pStatus} onChange={(e) => setPStatus(e.target.value as PropertyStatus)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm bg-white">
                          <option value="published">Publicado</option>
                          <option value="draft">Rascunho</option>
                          <option value="hidden">Oculto</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                      {[
                        { label: 'Área priv. m²', val: pAreaPrivate, set: setPAreaPrivate },
                        { label: 'Área total m²', val: pAreaTotal, set: setPAreaTotal },
                        { label: 'Dorm.', val: pBeds, set: setPBeds },
                        { label: 'Suítes', val: pSuites, set: setPSuites },
                        { label: 'Banheiros', val: pBaths, set: setPBaths },
                        { label: 'Vagas', val: pParking, set: setPParking },
                      ].map((f) => (
                        <div key={f.label}>
                          <label className="block text-xs font-medium mb-1">{f.label}</label>
                          <input type="number" min="0" value={f.val} onChange={(e) => f.set(e.target.value)} className="w-full h-10 px-3 border border-[#E2E8F0] text-sm tabular-nums" />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium mb-1">Condomínio (R$)</label>
                        <input type="number" min="0" value={pCondo} onChange={(e) => setPCondo(e.target.value)} className="w-full h-10 px-3 border border-[#E2E8F0] text-sm tabular-nums" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">IPTU (R$)</label>
                        <input type="number" min="0" value={pIptu} onChange={(e) => setPIptu(e.target.value)} className="w-full h-10 px-3 border border-[#E2E8F0] text-sm tabular-nums" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium mb-1">Descrição</label>
                      <textarea rows={4} value={pDesc} onChange={(e) => setPDesc(e.target.value)} className="w-full p-3 border border-[#E2E8F0] text-sm" />
                    </div>

                    <div>
                      <label className="block text-xs font-medium mb-1">Diferenciais (separados por vírgula)</label>
                      <input type="text" value={pFeatures} onChange={(e) => setPFeatures(e.target.value)} placeholder="Vista mar, piscina aquecida, energia solar" className="w-full h-10 px-3 border border-[#E2E8F0] text-sm" />
                    </div>

                    {/* Media uploads */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-[#E2E8F0]">
                      <div className="space-y-2">
                        <label className="block text-xs font-medium">Foto de capa (upload direto ou URL)</label>
                        <label className="inline-flex items-center gap-2 px-4 py-2 border border-dashed border-[#1E6BB8] bg-[#F7F9FC] text-xs font-semibold text-[#0B3A6E] cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          Subir capa (aplica marca d’água se ativa)
                          <input type="file" accept="image/*" onChange={handleCoverUpload} className="sr-only" />
                        </label>
                        <input type="url" value={pCoverUrl} onChange={(e) => setPCoverUrl(e.target.value)} placeholder="https://..." className="w-full h-10 px-3 border border-[#E2E8F0] text-xs" />
                        {pCoverUrl && <img src={pCoverUrl} alt="Prévia" className="h-24 w-40 object-cover border border-[#E2E8F0]" />}
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-medium">Vídeo real do imóvel (até 500 MB)</label>
                        <label className="inline-flex items-center gap-2 px-4 py-2 border border-dashed border-[#1E6BB8] bg-[#F7F9FC] text-xs font-semibold text-[#0B3A6E] cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          Subir vídeo MP4/WebM
                          <input type="file" accept="video/*" onChange={handleVideoUpload} className="sr-only" />
                        </label>
                        <div className="flex gap-2">
                          <input type="url" value={pVideoUrl} onChange={(e) => setPVideoUrl(e.target.value)} placeholder="URL HTTPS do vídeo" className="flex-1 h-10 px-3 border border-[#E2E8F0] text-xs" />
                          <input type="text" value={pVideoDuration} onChange={(e) => setPVideoDuration(e.target.value)} placeholder="Ex.: 1:24" className="w-24 h-10 px-2 border border-[#E2E8F0] text-xs tabular-nums" />
                        </div>
                      </div>
                    </div>

                    {uploadPct !== null && (
                      <div className="space-y-1">
                        <div className="h-1.5 bg-[#E8F1FA] overflow-hidden">
                          <div className="h-full bg-[#0B3A6E] transition-[width]" style={{ width: `${uploadPct}%` }} />
                        </div>
                        <p className="text-xs text-[#64748B] tabular-nums">Enviando mídia: {uploadPct}%</p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="block text-xs font-medium">Galeria (upload múltiplo ou 1 URL por linha, máx. 12)</label>
                          <label className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E8F1FA] hover:bg-[#D6E6F5] text-[#0B3A6E] text-[11px] font-semibold rounded-full cursor-pointer shrink-0">
                            <Upload className="w-3 h-3" />
                            Subir fotos
                            <input type="file" accept="image/*" multiple onChange={handleGalleryBatchUpload} className="sr-only" />
                          </label>
                        </div>
                        <textarea rows={2} value={pGalleryText} onChange={(e) => setPGalleryText(e.target.value)} placeholder="https://..." className="w-full p-2.5 border border-[#E2E8F0] text-xs" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Link de Visita Virtual / Tour 360 (opcional)</label>
                        <input type="url" value={pVirtualTour} onChange={(e) => setPVirtualTour(e.target.value)} placeholder="https://..." className="w-full h-10 px-3 border border-[#E2E8F0] text-xs" />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-6">
                      <label className="flex items-center gap-2 text-xs cursor-pointer">
                        <input type="checkbox" checked={pFeatured} onChange={(e) => setPFeatured(e.target.checked)} className="accent-[#0B3A6E]" />
                        Destacar na homepage
                      </label>
                      <label className="flex items-center gap-2 text-xs cursor-pointer">
                        <input type="checkbox" checked={pWatermark} onChange={(e) => setPWatermark(e.target.checked)} className="accent-[#0B3A6E]" />
                        Aplicar marca d’água neste imóvel
                      </label>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <button type="submit" disabled={savingProp} className="px-7 py-3 bg-[#0B3A6E] text-white text-sm font-semibold rounded-full hover:bg-[#0A4A8A] disabled:opacity-60 cursor-pointer">
                        {savingProp ? 'Salvando...' : editingPropId ? 'Salvar alterações' : 'Publicar imóvel'}
                      </button>
                      <button type="button" onClick={() => setShowPropForm(false)} className="px-5 py-3 text-sm text-[#64748B] hover:text-[#0B3A6E] cursor-pointer">
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}

                {properties.length === 0 ? (
                  <div className="bg-white border border-[#D6E6F5] p-12 text-center">
                    <p className="font-display text-3xl text-[#0B3A6E] mb-2">Nenhum imóvel cadastrado</p>
                    <p className="text-sm text-[#64748B]">Clique em “Cadastrar imóvel” para publicar no seu site individual e no catálogo da SA Imóveis.</p>
                  </div>
                ) : (
                  <div className="bg-white border border-[#E2E8F0] overflow-x-auto">
                    <table className="w-full text-left text-sm min-w-[680px]">
                      <thead className="bg-[#F7F9FC] border-b border-[#E2E8F0] text-[11px] tracking-[0.12em] uppercase text-[#64748B]">
                        <tr>
                          <th className="py-3 px-4">Imóvel</th>
                          <th className="py-3 px-4">Valor</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F4F8]">
                        {properties.map((p) => (
                          <tr key={p.id} className="hover:bg-[#F7F9FC]/60">
                            <td className="py-3 px-4">
                              <p className="font-medium text-[#0F172A]">{p.title}</p>
                              <p className="text-xs text-[#64748B] tabular-nums">{p.code} · {p.neighborhood}, {p.city}</p>
                            </td>
                            <td className="py-3 px-4 tabular-nums font-medium text-[#0B3A6E]">
                              {formatBRL(p.price, p.priceOnRequest)}
                            </td>
                            <td className="py-3 px-4 text-xs">
                              {p.status === 'published' ? 'Publicado' : p.status === 'draft' ? 'Rascunho' : 'Oculto'}
                              {p.featured ? ' · Destaque' : ''}
                            </td>
                            <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                              <button type="button" onClick={() => startEditProp(p)} className="text-xs font-semibold text-[#0B3A6E] hover:underline cursor-pointer">
                                Editar
                              </button>
                              {p.status === 'published' && (
                                <Link to={`/imovel/${p.slug}`} className="text-xs text-[#1E6BB8] hover:underline">
                                  Ver
                                </Link>
                              )}
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteProperty(p.id, broker.ownerUid);
                                  showToast('Imóvel removido.', 'info');
                                  await loadAll();
                                }}
                                className="text-xs text-red-700 hover:underline cursor-pointer"
                              >
                                Excluir
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* DEVELOPMENTS */}
            {tab === 'developments' && (
              <div className="space-y-6">
                <form onSubmit={handleCreateDev} className="bg-white border border-[#D6E6F5] p-6 space-y-4">
                  <h2 className="font-display text-3xl text-[#0B3A6E]">Novo empreendimento</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input type="text" required placeholder="Nome do empreendimento *" value={dTitle} onChange={(e) => setDTitle(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm" />
                    <input type="text" required placeholder="Cidade *" value={dCity} onChange={(e) => setDCity(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm" />
                    <select value={dWorkStatus} onChange={(e) => setDWorkStatus(e.target.value as WorkStatus)} className="h-11 px-3 border border-[#E2E8F0] text-sm bg-white">
                      <option value="lancamento">Lançamento</option>
                      <option value="em_obras">Em obras</option>
                      <option value="pronto">Pronto para morar</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input type="text" placeholder="Bairro" value={dNeighborhood} onChange={(e) => setDNeighborhood(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm" />
                    <input type="text" placeholder="Tipologias (ex.: 2 e 3 suítes · 110–180 m²)" value={dTypologies} onChange={(e) => setDTypologies(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm" />
                    <div className="flex gap-2">
                      <input type="url" placeholder="URL da capa (HTTPS)" value={dCover} onChange={(e) => setDCover(e.target.value)} className="flex-1 h-11 px-3 border border-[#E2E8F0] text-sm" />
                      <label className="inline-flex items-center gap-1.5 px-3.5 h-11 border border-dashed border-[#1E6BB8] bg-[#F7F9FC] text-xs font-semibold text-[#0B3A6E] rounded-xl cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        Subir
                        <input type="file" accept="image/*" onChange={(e) => void handleSimpleCoverUpload(setDCover, e)} className="sr-only" />
                      </label>
                    </div>
                  </div>
                  <textarea rows={2} placeholder="Descrição breve" value={dDesc} onChange={(e) => setDDesc(e.target.value)} className="w-full p-3 border border-[#E2E8F0] text-sm" />
                  <div className="flex items-center gap-4">
                    <select value={dStatus} onChange={(e) => setDStatus(e.target.value as PropertyStatus)} className="h-10 px-3 border border-[#E2E8F0] text-xs bg-white">
                      <option value="published">Publicado</option>
                      <option value="draft">Rascunho</option>
                    </select>
                    <button type="submit" className="px-6 py-2.5 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full hover:bg-[#0A4A8A] cursor-pointer">
                      Salvar empreendimento
                    </button>
                  </div>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {developments.map((d) => (
                    <div key={d.id} className="bg-white border border-[#E2E8F0] p-5 flex justify-between gap-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-[#1E6BB8]">{d.workStatus} · {d.status}</p>
                        <h3 className="font-display text-2xl text-[#0B3A6E]">{d.title}</h3>
                        <p className="text-xs text-[#64748B]">{d.city}{d.neighborhood ? ` · ${d.neighborhood}` : ''}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteDevelopment(d.id);
                          await loadAll();
                        }}
                        className="text-[#64748B] hover:text-red-700 self-start cursor-pointer"
                        aria-label="Excluir empreendimento"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* LANDING PAGES */}
            {tab === 'lps' && (
              <div className="space-y-6">
                <form onSubmit={handleCreateLp} className="bg-white border border-[#D6E6F5] p-6 space-y-4">
                  <h2 className="font-display text-3xl text-[#0B3A6E]">Criar landing page (/oferta/slug)</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input type="text" required placeholder="Título principal da oferta *" value={lpHeadline} onChange={(e) => setLpHeadline(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm" />
                    <input type="text" placeholder="Texto do botão CTA" value={lpCta} onChange={(e) => setLpCta(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <input type="text" placeholder="Subtítulo" value={lpSub} onChange={(e) => setLpSub(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <select value={lpPropId} onChange={(e) => setLpPropId(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm bg-white">
                      <option value="">Vincular a imóvel (opcional)</option>
                      {properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                    </select>
                    <div className="flex gap-2">
                      <input type="url" placeholder="Imagem de capa (HTTPS)" value={lpCover} onChange={(e) => setLpCover(e.target.value)} className="flex-1 h-11 px-3 border border-[#E2E8F0] text-sm" />
                      <label className="inline-flex items-center gap-1.5 px-3.5 h-11 border border-dashed border-[#1E6BB8] bg-[#F7F9FC] text-xs font-semibold text-[#0B3A6E] rounded-xl cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        Subir
                        <input type="file" accept="image/*" onChange={(e) => void handleSimpleCoverUpload(setLpCover, e)} className="sr-only" />
                      </label>
                    </div>
                    <select value={lpStatus} onChange={(e) => setLpStatus(e.target.value as PropertyStatus)} className="h-11 px-3 border border-[#E2E8F0] text-sm bg-white">
                      <option value="published">Publicada</option>
                      <option value="draft">Rascunho</option>
                    </select>
                  </div>
                  <button type="submit" className="px-6 py-2.5 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full cursor-pointer">
                    Gerar landing page
                  </button>
                </form>

                <div className="space-y-3">
                  {lps.map((lp) => (
                    <div key={lp.id} className="bg-white border border-[#E2E8F0] p-5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium text-[#0B3A6E]">{lp.headline}</p>
                        <p className="text-xs text-[#64748B]">/oferta/{lp.slug} · {lp.status}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <Link to={`/oferta/${lp.slug}`} className="text-xs font-semibold text-[#1E6BB8] hover:underline">
                          Abrir
                        </Link>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteLandingPage(lp.id);
                            await loadAll();
                          }}
                          className="text-xs text-red-700 hover:underline cursor-pointer"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* WATERMARK */}
            {tab === 'watermark' && (
              <div className="bg-white border border-[#E2E8F0] p-6 md:p-8">
                <WatermarkStudio
                  broker={broker}
                  properties={properties}
                  onSaveSettings={handleSaveSettings}
                  onReapplyBatch={handleReapplyWatermarkBatch}
                />
              </div>
            )}

            {/* LEADS / CRM */}
            {tab === 'leads' && !crmUnlocked && (
              <div className="max-w-2xl mx-auto bg-white border border-[#D6E6F5] rounded-3xl p-8 md:p-12 text-center space-y-5 shadow-[0_14px_40px_-24px_rgba(11,58,110,0.2)]">
                <span className="w-14 h-14 mx-auto rounded-full bg-[#E8F1FA] text-[#0B3A6E] flex items-center justify-center">
                  <Lock className="w-6 h-6" />
                </span>
                <div className="space-y-2">
                  <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#1E6BB8]">
                    Recurso exclusivo do Plano Completo
                  </p>
                  <h2 className="font-display text-3xl md:text-4xl text-[#0B3A6E]">
                    Desbloqueie o CRM de Leads
                  </h2>
                  <p className="text-sm text-[#64748B] leading-relaxed max-w-lg mx-auto">
                    Seu plano atual é <strong>Só Site (R$ 59,90/mês)</strong>. Faça upgrade para o{' '}
                    <strong>Site + CRM (R$ 99,90/mês)</strong> ou aproveite o{' '}
                    <strong>Plano Anual Completo (12 meses por R$ 999,00)</strong> para gerenciar leads em funil, anotações e CSV.
                  </p>
                </div>
                <Link
                  to="/planos?plano=site_crm_annual&meses=12"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-sm font-semibold transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[#93C5FD]" />
                  Ver upgrade Site + CRM ou Anual
                </Link>
              </div>
            )}

            {tab === 'leads' && crmUnlocked && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-3xl text-[#0B3A6E]">Leads recebidos (CRM)</h2>
                  {leads.length > 0 && (
                    <button
                      type="button"
                      onClick={() => exportLeadsToCSV(leads, `leads-${broker.slug}.csv`)}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-[#D6E6F5] text-xs font-semibold text-[#0B3A6E] rounded-full hover:bg-[#E8F1FA] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Exportar CSV
                    </button>
                  )}
                </div>

                {leads.length === 0 ? (
                  <div className="bg-white border border-[#D6E6F5] p-12 text-center">
                    <p className="font-display text-3xl text-[#0B3A6E] mb-2">Nenhum lead ainda</p>
                    <p className="text-sm text-[#64748B]">Contatos enviados nos seus imóveis e no seu site individual aparecerão aqui com isolamento total.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {leads.map((lead) => (
                      <div key={lead.id} className="bg-white border border-[#E2E8F0] p-6 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-[#0B3A6E]">{lead.name}</p>
                            <p className="text-xs text-[#64748B]">
                              {lead.email}
                              {lead.phone ? ` · ${lead.phone}` : ''} · {formatDateBR(lead.createdAt)}
                            </p>
                            {lead.propertyTitle && (
                              <p className="text-xs text-[#1E6BB8] mt-1">Imóvel: {lead.propertyTitle}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <select
                              value={lead.status}
                              onChange={async (e) => {
                                await updateLead(lead.id, e.target.value as LeadStatus, lead.notes || '');
                                await loadAll();
                              }}
                              className="h-9 px-2.5 border border-[#D6E6F5] text-xs bg-white"
                            >
                              <option value="new">Novo</option>
                              <option value="contacted">Contatado</option>
                              <option value="qualified">Qualificado</option>
                              <option value="archived">Arquivado</option>
                            </select>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteLead(lead.id);
                                await loadAll();
                              }}
                              className="text-xs text-red-700 hover:underline px-2 cursor-pointer"
                            >
                              Excluir
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-[#0F172A]/85 leading-relaxed bg-[#F7F9FC] p-3 border border-[#F0F4F8]">
                          {lead.message}
                        </p>
                        <input
                          type="text"
                          defaultValue={lead.notes}
                          placeholder="Adicionar anotação interna (salva ao sair do campo)"
                          onBlur={async (e) => {
                            if (e.target.value !== lead.notes) {
                              await updateLead(lead.id, lead.status, e.target.value);
                              showToast('Anotação salva.', 'success');
                            }
                          }}
                          className="w-full h-9 px-3 border border-[#E2E8F0] text-xs outline-none focus:border-[#0B3A6E]"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SETTINGS */}
            {tab === 'settings' && (
              <form onSubmit={handleSaveProfileForm} className="bg-white border border-[#E2E8F0] p-6 md:p-8 space-y-5 max-w-3xl">
                <h2 className="font-display text-3xl text-[#0B3A6E]">Configurações do meu site individual</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Nome profissional</label>
                    <input type="text" required value={sName} onChange={(e) => setSName(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Slug público (/corretor/...)</label>
                    <input type="text" required value={sSlug} onChange={(e) => setSSlug(slugify(e.target.value, 64))} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">CRECI</label>
                    <input type="text" value={sCreci} onChange={(e) => setSCreci(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Cidade</label>
                    <input type="text" value={sCity} onChange={(e) => setSCity(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Bairros / regiões</label>
                    <input type="text" value={sNeighborhoods} onChange={(e) => setSNeighborhoods(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Assinatura editorial</label>
                    <input type="text" value={sSig} onChange={(e) => setSSig(e.target.value)} placeholder="Uma frase curta no seu hero" className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Telefone</label>
                    <input type="tel" value={sPhone} onChange={(e) => setSPhone(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">WhatsApp</label>
                    <input type="tel" value={sWhatsapp} onChange={(e) => setSWhatsapp(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm" />
                  </div>
                </div>

                <label className="flex items-start gap-2 text-xs text-[#0F172A] cursor-pointer">
                  <input type="checkbox" checked={sWaConfirmed} onChange={(e) => setSWaConfirmed(e.target.checked)} className="mt-0.5 accent-[#0B3A6E]" />
                  <span>Confirmo que este número de WhatsApp está correto e pode ser exibido no botão público.</span>
                </label>

                <div>
                  <label className="block text-xs font-medium mb-1">Bio fiel</label>
                  <textarea rows={4} value={sBio} onChange={(e) => setSBio(e.target.value)} className="w-full p-3 border border-[#E2E8F0] text-sm" />
                </div>

                {/* VISUAL BRANDING & MEDIA UPLOADS (Vercel Blob) */}
                <div className="pt-4 border-t border-[#E2E8F0] space-y-5">
                  <div>
                    <p className="text-[11px] tracking-[0.16em] uppercase text-[#1E6BB8] font-semibold">Identidade Visual & Mídia</p>
                    <p className="text-xs text-[#64748B] mt-1">
                      Envie sua foto profissional, sua logo marca (usada no cabeçalho e como marca d’água nas fotos dos imóveis) e mídia de capa. Os imóveis publicados passam automaticamente no hero com transição cinematográfica.
                    </p>
                  </div>

                  {settingsUploadPct !== null && (
                    <div className="space-y-1 bg-[#F7F9FC] border border-[#D6E6F5] rounded-xl p-3">
                      <div className="h-1.5 bg-[#E8F1FA] rounded-full overflow-hidden">
                        <div className="h-full bg-[#0B3A6E] transition-[width]" style={{ width: `${settingsUploadPct}%` }} />
                      </div>
                      <p className="text-xs text-[#0B3A6E] font-medium tabular-nums">
                        Enviando {settingsUploadLabel}: {settingsUploadPct}%
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Broker Portrait */}
                    <div className="p-4 bg-[#F7F9FC] border border-[#D6E6F5] rounded-2xl space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-[#0B3A6E]">Foto do corretor (Retrato)</label>
                        {sAvatar && (
                          <button type="button" onClick={() => setSAvatar('')} className="text-[11px] text-red-700 hover:underline cursor-pointer">
                            Remover
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 rounded-2xl bg-white border border-[#D6E6F5] overflow-hidden flex items-center justify-center shrink-0">
                          {sAvatar ? (
                            <img src={sAvatar} alt="Foto do corretor" className="w-full h-full object-cover object-top" />
                          ) : (
                            <Upload className="w-5 h-5 text-[#94A3B8]" />
                          )}
                        </div>
                        <label className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-dashed border-[#1E6BB8] hover:bg-[#E8F1FA] text-xs font-semibold text-[#0B3A6E] rounded-full cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          Subir minha foto
                          <input type="file" accept="image/*" onChange={(e) => void handleSettingsMediaUpload('avatar', e)} className="sr-only" />
                        </label>
                      </div>
                      <input type="url" value={sAvatar} onChange={(e) => setSAvatar(e.target.value)} placeholder="Ou cole a URL HTTPS da sua foto" className="w-full h-9 px-3 bg-white border border-[#E2E8F0] text-xs" />
                    </div>

                    {/* Broker Logo / Watermark */}
                    <div className="p-4 bg-[#F7F9FC] border border-[#D6E6F5] rounded-2xl space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-[#0B3A6E]">Logo marca (Site e Marca d’Água)</label>
                        {sLogo && (
                          <button type="button" onClick={() => setSLogo('')} className="text-[11px] text-red-700 hover:underline cursor-pointer">
                            Remover
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 rounded-2xl sa-checkerboard border border-[#D6E6F5] overflow-hidden flex items-center justify-center p-1.5 shrink-0">
                          {sLogo ? (
                            <img src={sLogo} alt="Logo" className="max-w-full max-h-full object-contain" />
                          ) : (
                            <Upload className="w-5 h-5 text-[#94A3B8]" />
                          )}
                        </div>
                        <div className="flex-1 space-y-1.5">
                          <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-white border border-dashed border-[#1E6BB8] hover:bg-[#E8F1FA] text-xs font-semibold text-[#0B3A6E] rounded-full cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            Subir logo PNG/WebP
                            <input type="file" accept="image/png,image/webp,image/svg+xml" onChange={(e) => void handleSettingsMediaUpload('logo', e)} className="sr-only" />
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setSLogo('/sa-imoveis-logo.svg');
                              showToast('Logo transparente SA Imóveis definida como sua marca.', 'info');
                            }}
                            className="w-full text-[11px] font-semibold text-[#1E6BB8] hover:underline cursor-pointer"
                          >
                            Usar logo SA Imóveis
                          </button>
                        </div>
                      </div>
                      <input type="url" value={sLogo} onChange={(e) => setSLogo(e.target.value)} placeholder="Ou cole a URL HTTPS da logo transparente" className="w-full h-9 px-3 bg-white border border-[#E2E8F0] text-xs" />
                    </div>

                    {/* Hero Cover Fallback */}
                    <div className="p-4 bg-[#F7F9FC] border border-[#D6E6F5] rounded-2xl space-y-3">
                      <label className="block text-xs font-semibold text-[#0B3A6E]">Foto de capa alternativa (Hero)</label>
                      <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-dashed border-[#1E6BB8] hover:bg-[#E8F1FA] text-xs font-semibold text-[#0B3A6E] rounded-full cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        Subir foto de capa
                        <input type="file" accept="image/*" onChange={(e) => void handleSettingsMediaUpload('hero', e)} className="sr-only" />
                      </label>
                      {sHero && <img src={sHero} alt="Capa hero" className="w-full h-24 object-cover rounded-xl border border-[#D6E6F5]" />}
                      <input type="url" value={sHero} onChange={(e) => setSHero(e.target.value)} placeholder="URL HTTPS da foto de capa" className="w-full h-9 px-3 bg-white border border-[#E2E8F0] text-xs" />
                    </div>

                    {/* Hero Video */}
                    <div className="p-4 bg-[#F7F9FC] border border-[#D6E6F5] rounded-2xl space-y-3">
                      <label className="block text-xs font-semibold text-[#0B3A6E]">Vídeo de entrada (até 500 MB)</label>
                      <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-dashed border-[#1E6BB8] hover:bg-[#E8F1FA] text-xs font-semibold text-[#0B3A6E] rounded-full cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        Subir vídeo MP4 / WebM
                        <input type="file" accept="video/*" onChange={(e) => void handleSettingsMediaUpload('heroVideo', e)} className="sr-only" />
                      </label>
                      {sHeroVideo && (
                        <p className="text-[11px] text-[#0B3A6E] truncate bg-white px-2.5 py-1.5 rounded-lg border border-[#D6E6F5]">
                          Vídeo definido: {sHeroVideo}
                        </p>
                      )}
                      <input type="url" value={sHeroVideo} onChange={(e) => setSHeroVideo(e.target.value)} placeholder="URL HTTPS do vídeo" className="w-full h-9 px-3 bg-white border border-[#E2E8F0] text-xs" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Instagram</label>
                    <input type="text" value={sIg} onChange={(e) => setSIg(e.target.value)} placeholder="@seuusuario" className="w-full h-10 px-3 border border-[#E2E8F0] text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Website</label>
                    <input type="text" value={sWeb} onChange={(e) => setSWeb(e.target.value)} className="w-full h-10 px-3 border border-[#E2E8F0] text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">ID Google Analytics (GA4 opcional)</label>
                    <input type="text" value={sGa} onChange={(e) => setSGa(e.target.value)} placeholder="G-XXXXXXXXXX" className="w-full h-10 px-3 border border-[#E2E8F0] text-xs" />
                  </div>
                </div>

                <button type="submit" disabled={savingSettings} className="px-7 py-3 bg-[#0B3A6E] text-white text-sm font-semibold rounded-full hover:bg-[#0A4A8A] disabled:opacity-60 cursor-pointer">
                  {savingSettings ? 'Salvando...' : 'Salvar configurações do site'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
