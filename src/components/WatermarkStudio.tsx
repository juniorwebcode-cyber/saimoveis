import { useEffect, useState, type ChangeEvent } from 'react';
import { AlertTriangle, CheckCircle2, Download, RefreshCw, Upload } from 'lucide-react';
import type { BrokerPrivate, PropertyRecord, WatermarkPosition } from '../types/domain';
import { applyWatermarkToImage, inspectLogoTransparency } from '../lib/watermark';
import { uploadTenantMedia } from '../lib/storage';
import { EDITORIAL_ASSETS, extractErrorMessage } from '../lib/utils';
import { useToast } from './Toast';
import { downloadLogoAsset } from './SALogo';

export function WatermarkStudio({
  broker,
  properties,
  onSaveSettings,
  onReapplyBatch,
}: {
  broker: BrokerPrivate;
  properties: PropertyRecord[];
  onSaveSettings: (updates: Partial<BrokerPrivate>) => Promise<void>;
  onReapplyBatch: (settings: {
    enabled: boolean;
    logoUrl: string;
    position: WatermarkPosition;
    opacity: number;
    scale: number;
    margin: number;
    shadow: boolean;
  }) => Promise<number>;
}) {
  const { showToast } = useToast();
  const [enabled, setEnabled] = useState(broker.watermarkEnabled);
  const [logoUrl, setLogoUrl] = useState(broker.logoUrl);
  const [position, setPosition] = useState<WatermarkPosition>(broker.watermarkPosition || 'bottom-right');
  const [opacity, setOpacity] = useState(broker.watermarkOpacity || 24);
  const [scale, setScale] = useState(broker.watermarkScale || 14);
  const [margin, setMargin] = useState(broker.watermarkMargin || 4);
  const [shadow, setShadow] = useState(broker.watermarkShadow ?? true);
  const [hasTransparency, setHasTransparency] = useState<boolean | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reapplying, setReapplying] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await applyWatermarkToImage(EDITORIAL_ASSETS.living, {
          enabled,
          logoUrl,
          position,
          opacity,
          scale,
          margin,
          shadow,
        });
        if (active) setPreviewUrl(res.dataUrl);
      } catch {
        if (active) setPreviewUrl(EDITORIAL_ASSETS.living);
      }
    })();
    return () => {
      active = false;
    };
  }, [enabled, logoUrl, position, opacity, scale, margin, shadow]);

  const handleLogoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/webp'].includes(file.type)) {
      showToast('Envie uma logo em PNG ou WebP com fundo transparente.', 'error');
      return;
    }
    setUploadingLogo(true);
    try {
      const inspected = await inspectLogoTransparency(file);
      setHasTransparency(inspected.hasTransparency);
      if (!inspected.hasTransparency) {
        showToast('Aviso: não detectamos transparência real nesta imagem.', 'info');
      }
      try {
        const up = await uploadTenantMedia(broker.ownerUid, 'branding', file, file.name);
        setLogoUrl(up.url);
      } catch {
        // Fallback to local data URL if within Firestore maxLength or inform user
        if (inspected.dataUrl.length < 950) {
          setLogoUrl(inspected.dataUrl);
        } else {
          showToast('Storage indisponível no momento. Informe uma URL HTTPS da sua logo PNG transparente.', 'error');
        }
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveSettings({
        watermarkEnabled: enabled,
        logoUrl,
        watermarkPosition: position,
        watermarkOpacity: opacity,
        watermarkScale: scale,
        watermarkMargin: margin,
        watermarkShadow: shadow,
      });
      showToast('Configurações de marca d’água salvas.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReapply = async () => {
    setReapplying(true);
    try {
      const count = await onReapplyBatch({
        enabled,
        logoUrl,
        position,
        opacity,
        scale,
        margin,
        shadow,
      });
      showToast(
        count > 0
          ? `Marca d’água reaplicada em ${count} imóvel(is).`
          : 'Nenhum imóvel com original preservado encontrado para reaplicar.',
        'info'
      );
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setReapplying(false);
    }
  };

  const withOriginalCount = properties.filter((p) => p.coverOriginalUrl).length;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
            <div>
              <h2 className="font-display text-3xl text-[#0B3A6E]">Marca d’água automática</h2>
              <p className="text-xs text-[#64748B] mt-1">Original sempre preservado; versão pública gerada via Canvas.</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B3A6E] cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="accent-[#0B3A6E] w-4 h-4"
              />
              Ativa
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0F172A] mb-2">Logo PNG / WebP transparente</label>
            <div className="flex flex-col gap-3">
              <label className="inline-flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-[#1E6BB8] bg-[#F7F9FC] hover:bg-[#E8F1FA] text-xs font-semibold text-[#0B3A6E] cursor-pointer transition-colors">
                <Upload className="w-4 h-4" />
                {uploadingLogo ? 'Analisando...' : 'Enviar arquivo PNG ou WebP'}
                <input type="file" accept="image/png,image/webp" onChange={handleLogoFile} className="sr-only" />
              </label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="Ou cole URL HTTPS direta da logo transparente"
                className="w-full h-10 px-3 bg-white border border-[#E2E8F0] focus:border-[#0B3A6E] text-xs outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLogoUrl('/sa-imoveis-logo.svg');
                    setHasTransparency(true);
                    setEnabled(true);
                    showToast('Logo oficial transparente da SA Imóveis selecionada.', 'success');
                  }}
                  className="px-3 py-1.5 text-[11px] font-semibold bg-[#E8F1FA] text-[#0B3A6E] hover:bg-[#D6E6F5] rounded-full cursor-pointer"
                >
                  Usar logo SA Imóveis (transparente)
                </button>
                <button
                  type="button"
                  onClick={() => downloadLogoAsset('png')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-medium border border-[#D6E6F5] text-[#0B3A6E] hover:bg-[#F7F9FC] rounded-full cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  PNG
                </button>
                <button
                  type="button"
                  onClick={() => downloadLogoAsset('svg')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-medium border border-[#D6E6F5] text-[#0B3A6E] hover:bg-[#F7F9FC] rounded-full cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  SVG
                </button>
              </div>
            </div>

            {hasTransparency === false && (
              <p className="mt-2 flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                A imagem enviada parece opaca (sem fundo transparente real). Recomendamos PNG/WebP com canal alfa.
              </p>
            )}
            {hasTransparency === true && (
              <p className="mt-2 flex items-center gap-2 text-xs text-[#0B3A6E] bg-[#E8F1FA] px-3 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Transparência real detectada na logo.
              </p>
            )}
          </div>

          {logoUrl && (
            <div>
              <p className="text-[11px] tracking-[0.14em] uppercase text-[#64748B] mb-2">Prévia em fundo xadrez</p>
              <div className="sa-checkerboard border border-[#D6E6F5] h-28 flex items-center justify-center p-4">
                <img src={logoUrl} alt="Logo" className="max-h-20 max-w-full object-contain" />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#0F172A] mb-1.5">Posição</label>
            <select
              value={position}
              onChange={(e) => setPosition(e.target.value as WatermarkPosition)}
              className="w-full h-10 px-3 bg-white border border-[#E2E8F0] text-sm outline-none"
            >
              <option value="bottom-right">Inferior direita</option>
              <option value="bottom-left">Inferior esquerda</option>
              <option value="top-right">Superior direita</option>
              <option value="top-left">Superior esquerda</option>
              <option value="center">Centro</option>
            </select>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Opacidade</span>
                <span className="tabular-nums text-[#0B3A6E] font-semibold">{opacity}%</span>
              </div>
              <input type="range" min={12} max={35} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-[#0B3A6E]" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Tamanho relativo</span>
                <span className="tabular-nums text-[#0B3A6E] font-semibold">{scale}%</span>
              </div>
              <input type="range" min={10} max={20} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full accent-[#0B3A6E]" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Margem</span>
                <span className="tabular-nums text-[#0B3A6E] font-semibold">{margin}%</span>
              </div>
              <input type="range" min={2} max={10} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full accent-[#0B3A6E]" />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#0F172A] cursor-pointer">
              <input type="checkbox" checked={shadow} onChange={(e) => setShadow(e.target.checked)} className="accent-[#0B3A6E]" />
              Sombra sutil para contraste em fundos claros
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex-1 h-11 bg-[#0B3A6E] hover:bg-[#0A4A8A] disabled:opacity-60 text-white text-sm font-semibold rounded-full transition-colors cursor-pointer"
            >
              {saving ? 'Salvando...' : 'Salvar ajustes'}
            </button>
            <button
              type="button"
              onClick={handleReapply}
              disabled={reapplying || withOriginalCount === 0}
              className="inline-flex items-center justify-center gap-2 px-5 h-11 border border-[#D6E6F5] hover:border-[#0B3A6E] disabled:opacity-50 text-[#0B3A6E] text-xs font-semibold rounded-full cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${reapplying ? 'animate-spin' : ''}`} />
              Reaplicar ({withOriginalCount})
            </button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <p className="text-[11px] tracking-[0.16em] uppercase text-[#64748B] mb-2">
            Prévia em tempo real (antes / depois sobre foto de exemplo)
          </p>
          <div className="border border-[#D6E6F5] bg-[#F0F4F8] overflow-hidden">
            <img
              src={previewUrl || EDITORIAL_ASSETS.living}
              alt="Prévia da marca d’água"
              className="w-full aspect-[4/3] object-cover"
            />
          </div>
          <p className="text-xs text-[#64748B] mt-3 leading-relaxed">
            Em vídeos, a sobreposição é exibida de forma discreta no player sem alterar o arquivo original.
            A foto original é mantida sempre que possível para reaplicação futura.
          </p>
        </div>
      </div>
    </div>
  );
}
