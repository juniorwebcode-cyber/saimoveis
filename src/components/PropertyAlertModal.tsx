import { useState, type FormEvent } from 'react';
import { Bell, CheckCircle2, MessageCircle, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { submitLead } from '../lib/repository';
import { buildSupportSummaryText, buildSupportWhatsappSummaryUrl, extractErrorMessage, formatSupportPhone } from '../lib/utils';
import { PROPERTY_TYPES, SUPPORT_WHATSAPP } from '../types/domain';
import { Link } from 'react-router-dom';

export function PropertyAlertModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { platformConfig } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState<'Comprar' | 'Alugar'>('Comprar');
  const [type, setType] = useState<string>(PROPERTY_TYPES[0]);
  const [city, setCity] = useState('');
  const [maxValue, setMaxValue] = useState('');
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [sentSummary, setSentSummary] = useState<{ text: string; waUrl: string } | null>(null);

  if (!open) return null;

  const platformName = platformConfig.platformName || 'SA Imóveis';
  const supportWhatsapp = platformConfig.whatsapp || SUPPORT_WHATSAPP;
  const supportPhoneDisplay = formatSupportPhone(supportWhatsapp);

  const summaryPayload = {
    origin: 'Alerta de Imóvel (Avise-me)',
    subject: `${purpose} — ${type}`,
    name,
    email,
    phone,
    extra: [
      `*Objetivo:* ${purpose}`,
      `*Tipo:* ${type}`,
      `*Cidade/Região:* ${city || 'Não informada'}`,
      `*Valor máx.:* ${maxValue || 'Flexível'}`,
    ],
    message: 'Gostaria de ser avisado(a) quando surgir um imóvel compatível.',
  };

  const waSummaryUrl = buildSupportWhatsappSummaryUrl(supportWhatsapp, summaryPayload, platformName);
  const summaryText = buildSupportSummaryText(summaryPayload, platformName);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!consent) {
      setError('Confirme o consentimento com a Política de Privacidade (LGPD).');
      return;
    }
    const snapshot = { text: summaryText, waUrl: waSummaryUrl };
    setSaving(true);
    try {
      await submitLead({
        brokerId: 'platform',
        propertyTitle: `Alerta: ${purpose} ${type}`,
        name,
        email,
        phone,
        message: `Alerta de imóvel desejado — Objetivo: ${purpose} | Tipo: ${type} | Cidade/Região: ${city || 'Não informada'} | Valor máx.: ${maxValue || 'Flexível'}`,
        source: 'platform',
        lgpdConsent: true,
      });
      setSentSummary(snapshot);
      setDone(true);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#0B3A6E]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Avise-me quando aparecer"
    >
      <div className="bg-white border border-[#D6E6F5] rounded-3xl w-full max-w-lg p-6 md:p-8 relative max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center text-[#64748B] hover:text-[#0B3A6E] cursor-pointer"
          aria-label="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        {done ? (
          <div className="py-4 space-y-4">
            <div className="text-center">
              <CheckCircle2 className="w-10 h-10 text-[#0B3A6E] mx-auto mb-3" />
              <h3 className="font-display text-3xl text-[#0B3A6E] mb-2">Alerta registrado</h3>
              <p className="text-sm text-[#64748B] leading-relaxed">
                Envie o resumo completo direto no WhatsApp do suporte ({supportPhoneDisplay}) para agilizar sua busca.
              </p>
            </div>
            {sentSummary && (
              <>
                <pre className="whitespace-pre-wrap break-words bg-[#F7F9FC] border border-[#D6E6F5] rounded-xl p-3.5 text-xs text-[#0F172A] font-sans leading-relaxed max-h-40 overflow-y-auto">
                  {sentSummary.text.replace(/\*/g, '')}
                </pre>
                <a
                  href={sentSummary.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-sm font-semibold rounded-full inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enviar resumo no WhatsApp
                </a>
              </>
            )}
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setDone(false);
                  setSentSummary(null);
                  onClose();
                }}
                className="px-7 py-2.5 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full cursor-pointer"
              >
                Concluir
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2.5 text-[#1E6BB8] mb-1">
              <Bell className="w-4 h-4" />
              <span className="text-[11px] tracking-[0.16em] uppercase font-semibold">Alerta inteligente</span>
            </div>
            <h3 className="font-display text-3xl text-[#0B3A6E] leading-tight">
              Avise-me quando aparecer
            </h3>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Descreva o imóvel ideal e nossa rede de corretores poderá entrar em contato assim que houver disponibilidade.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <select value={purpose} onChange={(e) => setPurpose(e.target.value as 'Comprar' | 'Alugar')} className="h-11 px-3 border border-[#E2E8F0] text-sm bg-white">
                <option value="Comprar">Comprar</option>
                <option value="Alugar">Alugar</option>
              </select>
              <select value={type} onChange={(e) => setType(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm bg-white">
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="Cidade ou bairro" value={city} onChange={(e) => setCity(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm outline-none focus:border-[#0B3A6E]" />
              <input type="text" placeholder="Valor máx. (ex.: R$ 900 mil)" value={maxValue} onChange={(e) => setMaxValue(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm outline-none focus:border-[#0B3A6E]" />
            </div>

            <input type="text" required placeholder="Seu nome *" value={name} onChange={(e) => setName(e.target.value)} className="w-full h-11 px-3 border border-[#E2E8F0] text-sm outline-none focus:border-[#0B3A6E]" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="email" required placeholder="Seu e-mail *" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm outline-none focus:border-[#0B3A6E]" />
              <input type="tel" placeholder="WhatsApp / Telefone" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11 px-3 border border-[#E2E8F0] text-sm outline-none focus:border-[#0B3A6E]" />
            </div>

            <label className="flex items-start gap-2 text-xs text-[#64748B] cursor-pointer">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#0B3A6E]" />
              <span>
                Concordo com a{' '}
                <Link to="/privacidade" onClick={onClose} className="text-[#0B3A6E] underline">
                  Política de Privacidade (LGPD)
                </Link>
                .
              </span>
            </label>

            {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">{error}</p>}

            <button type="submit" disabled={saving} className="w-full h-12 bg-[#0B3A6E] hover:bg-[#0A4A8A] text-white text-sm font-semibold rounded-full transition-colors cursor-pointer disabled:opacity-60">
              {saving ? 'Salvando alerta...' : 'Ativar alerta'}
            </button>
            <a
              href={waSummaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-sm font-semibold rounded-full inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Enviar resumo direto no WhatsApp
            </a>
          </form>
        )}
      </div>
    </div>
  );
}
