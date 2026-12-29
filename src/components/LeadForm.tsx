import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, MessageCircle, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { submitLead } from '../lib/repository';
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP, type LeadSource } from '../types/domain';
import {
  buildSupportMailtoUrl,
  buildSupportSummaryText,
  buildSupportWhatsappSummaryUrl,
  extractErrorMessage,
  formatSupportPhone,
} from '../lib/utils';

export function LeadForm({
  brokerId,
  propertyId,
  propertyTitle,
  source,
  defaultMessage = '',
  submitLabel = 'Enviar mensagem',
  heading,
}: {
  brokerId: string;
  propertyId?: string;
  propertyTitle?: string;
  source: LeadSource;
  defaultMessage?: string;
  submitLabel?: string;
  heading?: string;
}) {
  const { platformConfig } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState(defaultMessage);
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [sentSummary, setSentSummary] = useState<{ text: string; waUrl: string; mailtoUrl: string } | null>(null);

  const isSupportForm = brokerId === 'platform' || source === 'platform';
  const platformName = platformConfig.platformName || 'SA Imóveis';
  const supportEmail = platformConfig.email || SUPPORT_EMAIL;
  const supportWhatsapp = platformConfig.whatsapp || SUPPORT_WHATSAPP;
  const supportPhoneDisplay = formatSupportPhone(supportWhatsapp);

  const summaryPayload = {
    origin:
      source === 'platform'
        ? 'Formulário Institucional / Suporte'
        : source === 'property'
          ? 'Página de Imóvel'
          : source === 'landing_page'
            ? 'Landing Page de Oferta'
            : 'Site Individual do Corretor',
    subject: propertyTitle || (isSupportForm ? 'Atendimento / Suporte SA Imóveis' : 'Interesse em imóvel'),
    name,
    email,
    phone,
    message,
  };

  const waSummaryUrl = buildSupportWhatsappSummaryUrl(supportWhatsapp, summaryPayload, platformName);
  const summaryText = buildSupportSummaryText(summaryPayload, platformName);
  const mailtoUrl = buildSupportMailtoUrl(
    supportEmail,
    propertyTitle ? `Suporte — ${propertyTitle}` : `Suporte — ${platformName}`,
    summaryText.replace(/\*/g, '')
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Informe seu nome completo.');
      return;
    }
    if (!email.includes('@')) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (message.trim().length < 2) {
      setError('Escreva uma breve mensagem.');
      return;
    }
    if (!consent) {
      setError('Confirme o consentimento com a Política de Privacidade (LGPD).');
      return;
    }

    const snapshot = { text: summaryText, waUrl: waSummaryUrl, mailtoUrl };
    setSubmitting(true);
    try {
      await submitLead({
        brokerId,
        propertyId,
        propertyTitle,
        name,
        email,
        phone,
        message,
        source,
        lgpdConsent: consent,
      });
      setSentSummary(snapshot);
      setDone(true);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="bg-[#F7F9FC] border border-[#D6E6F5] rounded-2xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#0B3A6E] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#0B3A6E] mb-1">
              {isSupportForm ? 'Mensagem registrada! Envie o resumo no WhatsApp' : 'Contato enviado com sucesso'}
            </p>
            <p className="text-sm text-[#64748B] leading-relaxed">
              {isSupportForm
                ? `Clique abaixo para enviar o resumo completo diretamente para o suporte via WhatsApp (${supportPhoneDisplay}) ou para ${supportEmail}.`
                : 'Sua mensagem foi registrada diretamente no painel do responsável. Em breve você receberá retorno.'}
            </p>
          </div>
        </div>

        {isSupportForm && sentSummary && (
          <div className="space-y-3">
            <pre className="whitespace-pre-wrap break-words bg-white border border-[#D6E6F5] rounded-xl p-3.5 text-xs text-[#0F172A] font-sans leading-relaxed max-h-48 overflow-y-auto">
              {sentSummary.text.replace(/\*/g, '')}
            </pre>
            <a
              href={sentSummary.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-sm font-semibold rounded-full transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Enviar resumo completo no WhatsApp
            </a>
            <a
              href={sentSummary.mailtoUrl}
              className="w-full h-10 inline-flex items-center justify-center gap-2 bg-white border border-[#D6E6F5] hover:bg-[#E8F1FA] text-[#0B3A6E] text-xs font-semibold rounded-full transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              Enviar por e-mail ({supportEmail})
            </a>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setDone(false);
            setSentSummary(null);
            setName('');
            setEmail('');
            setPhone('');
            setMessage(defaultMessage);
            setConsent(false);
          }}
          className="text-xs font-semibold text-[#0B3A6E] underline underline-offset-4 cursor-pointer"
        >
          Enviar outra mensagem
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {heading && <h3 className="font-display text-2xl text-[#0B3A6E] mb-2">{heading}</h3>}
      <div>
        <label className="block text-xs font-medium text-[#0F172A] mb-1.5">Nome completo *</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={120}
          placeholder="Seu nome"
          className="w-full h-11 px-3.5 bg-white border border-[#E2E8F0] focus:border-[#0B3A6E] text-sm text-[#0F172A] outline-none transition-colors"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#0F172A] mb-1.5">E-mail *</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            maxLength={120}
            placeholder="voce@exemplo.com"
            className="w-full h-11 px-3.5 bg-white border border-[#E2E8F0] focus:border-[#0B3A6E] text-sm text-[#0F172A] outline-none transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#0F172A] mb-1.5">Telefone / WhatsApp</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={40}
            placeholder="(00) 00000-0000"
            className="w-full h-11 px-3.5 bg-white border border-[#E2E8F0] focus:border-[#0B3A6E] text-sm text-[#0F172A] outline-none transition-colors"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-[#0F172A] mb-1.5">Mensagem *</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          rows={3}
          maxLength={1500}
          placeholder="Como podemos ajudar?"
          className="w-full p-3.5 bg-white border border-[#E2E8F0] focus:border-[#0B3A6E] text-sm text-[#0F172A] outline-none transition-colors resize-y"
        />
      </div>
      <label className="flex items-start gap-2.5 text-xs text-[#64748B] leading-relaxed cursor-pointer">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 accent-[#0B3A6E]"
        />
        <span>
          Concordo com o tratamento dos meus dados para retorno deste contato, conforme a{' '}
          <Link to="/privacidade" className="text-[#0B3A6E] underline underline-offset-2">
            Política de Privacidade (LGPD)
          </Link>
          .
        </span>
      </label>

      {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#0B3A6E] hover:bg-[#0A4A8A] disabled:opacity-60 text-white text-sm font-semibold rounded-full transition-colors cursor-pointer"
      >
        <Send className="w-4 h-4" />
        {submitting ? 'Enviando...' : submitLabel}
      </button>

      {isSupportForm && (
        <div className="space-y-2.5 pt-1">
          <a
            href={waSummaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-11 inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-sm font-semibold rounded-full transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Enviar resumo direto no WhatsApp
          </a>
          <p className="text-[11px] text-[#64748B] text-center">
            Suporte oficial:{' '}
            <a href={`mailto:${supportEmail}`} className="text-[#0B3A6E] hover:underline font-medium">
              {supportEmail}
            </a>{' '}
            · {supportPhoneDisplay}
          </p>
        </div>
      )}
    </form>
  );
}
