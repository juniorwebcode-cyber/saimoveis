import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, MessageCircle, Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { submitLead } from '../lib/repository';
import {
  buildSupportMailtoUrl,
  buildSupportSummaryText,
  buildSupportWhatsappSummaryUrl,
  EDITORIAL_ASSETS,
  extractErrorMessage,
  formatSupportPhone,
} from '../lib/utils';
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP } from '../types/domain';

interface ChatMessage {
  id: string;
  sender: 'sofia' | 'user';
  text: string;
  showSupport?: boolean;
}

const QUICK_QUESTIONS = [
  'Quais padrões de imóveis?',
  'Como publicar meus imóveis?',
  'Como funciona meu site próprio?',
  'Simular financiamento',
  'Falar com suporte',
];

function buildAnswer(question: string, platformName: string, hasEmail: boolean, hasWa: boolean): {
  text: string;
  showSupport?: boolean;
} {
  const q = question.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  if (q.includes('padrao') || q.includes('baixo') || q.includes('medio') || q.includes('alto') || q.includes('economico')) {
    return {
      text: `A ${platformName} atende imóveis de baixo, médio e alto padrão! Do primeiro apartamento econômico a casas em condomínio e coberturas, todos recebem apresentação profissional, ficha completa e contato direto com o corretor responsável.`,
    };
  }

  if (q.includes('publicar') || q.includes('anunciar') || q.includes('cadastrar') || q.includes('corretor') || q.includes('login') || q.includes('senha')) {
    return {
      text: `Para publicar imóveis, clique em “Painel do Corretor” no topo e crie sua conta com e-mail e senha (ou Google). Em poucos passos você ativa seu painel isolado, envia fotos e vídeos reais e já publica no catálogo da ${platformName} e no seu próprio site.`,
    };
  }

  if (q.includes('site') || q.includes('link') || q.includes('portfolio') || q.includes('slug')) {
    return {
      text: `Assim que você ativa seu perfil de corretor, a plataforma gera automaticamente o seu site exclusivo em /corretor/seu-nome. Ele exibe apenas os imóveis publicados por você, sua bio, CRECI e contato direto com botão copiável no painel.`,
    };
  }

  if (q.includes('marca') || q.includes('logo') || q.includes('agua')) {
    return {
      text: `Dentro do Painel do Corretor existe a aba “Marca d’Água”. Você envia sua logo PNG ou WebP transparente (ou usa a logo oficial da ${platformName}), ajusta posição, opacidade e escala e visualiza a prévia antes de aplicar — mantendo sempre a foto original salva.`,
    };
  }

  if (q.includes('financi') || q.includes('sac') || q.includes('price') || q.includes('parcela') || q.includes('entrada')) {
    return {
      text: `Temos um simulador real de financiamento (SAC e PRICE) direto na página inicial e nas fichas de imóveis à venda. Basta informar o valor, percentual de entrada, prazo e taxa anual para ver a estimativa das parcelas.`,
    };
  }

  if (q.includes('alerta') || q.includes('avise') || q.includes('nao encontrei')) {
    return {
      text: `Você pode usar o botão “Avise-me quando aparecer” na busca inicial ou no catálogo. Salvamos seu perfil de busca com consentimento LGPD para que nossa equipe retorne quando surgir um imóvel compatível.`,
    };
  }

  if (q.includes('lgpd') || q.includes('privacidade') || q.includes('dados') || q.includes('seguranca')) {
    return {
      text: `Seus dados são protegidos com isolamento multi-tenant: cada corretor vê apenas os próprios leads e imóveis. Todo formulário segue consentimento LGPD e você pode acessar a Política de Privacidade no rodapé.`,
    };
  }

  if (q.includes('suporte') || q.includes('atendente') || q.includes('humano') || q.includes('email') || q.includes('e-mail') || q.includes('whatsapp') || q.includes('contato') || q.includes('telefone')) {
    const channels = [
      hasWa ? 'WhatsApp oficial' : '',
      hasEmail ? 'e-mail de suporte' : '',
    ].filter(Boolean);
    return {
      text:
        channels.length > 0
          ? `Claro! Você pode falar diretamente com nossa equipe pelo ${channels.join(' ou ')}, ou deixar seu recado aqui mesmo que eu encaminho para o suporte.`
          : `Você pode deixar seu recado direto aqui no formulário abaixo que nossa equipe recebe imediatamente no painel de suporte.`,
      showSupport: true,
    };
  }

  return {
    text: `Posso ajudar com dúvidas sobre imóveis de baixo, médio e alto padrão, cadastro de corretores, site individual, marca d’água ou financiamento. Se preferir falar com nossa equipe humana, use os botões de suporte abaixo!`,
    showSupport: true,
  };
}

export function VirtualAssistant() {
  const { platformConfig } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadMsg, setLeadMsg] = useState('');
  const [sendingLead, setSendingLead] = useState(false);
  const [leadSent, setLeadSent] = useState(false);
  const [leadError, setLeadError] = useState('');

  const [sentSummary, setSentSummary] = useState<{ text: string; waUrl: string; emailHref: string } | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'sofia',
      text: `Olá! Eu sou a Sofia, assistente virtual da ${platformConfig.platformName || 'SA Imóveis'}. Como posso ajudar você hoje?`,
    },
  ]);

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, showForm]);

  const platformName = platformConfig.platformName || 'SA Imóveis';
  const supportEmail = platformConfig.email || SUPPORT_EMAIL;
  const supportWhatsapp = platformConfig.whatsapp || SUPPORT_WHATSAPP;
  const supportPhoneDisplay = formatSupportPhone(supportWhatsapp);

  const userQuestions = messages
    .filter((m) => m.sender === 'user')
    .slice(-5)
    .map((m) => m.text);

  const chatSummaryPayload = {
    origin: 'Assistente Virtual Sofia',
    subject: 'Atendimento / Suporte',
    extra: userQuestions.length > 0 ? [`*Perguntas no chat:* ${userQuestions.join(' | ')}`] : undefined,
    message:
      userQuestions.length > 0
        ? 'Olá! Conversei com a Sofia no site e gostaria de continuar meu atendimento com a equipe.'
        : `Olá! Vim pela assistente Sofia na ${platformName} e preciso de suporte.`,
  };

  const waUrl = buildSupportWhatsappSummaryUrl(supportWhatsapp, chatSummaryPayload, platformName);
  const emailHref = buildSupportMailtoUrl(
    supportEmail,
    `Suporte — ${platformName}`,
    buildSupportSummaryText(chatSummaryPayload, platformName).replace(/\*/g, '')
  );

  const formSummaryPayload = {
    origin: 'Assistente Virtual Sofia (Formulário)',
    subject: 'Solicitação de suporte',
    name: leadName,
    email: leadEmail,
    phone: leadPhone,
    extra: userQuestions.length > 0 ? [`*Perguntas no chat:* ${userQuestions.join(' | ')}`] : undefined,
    message: leadMsg || 'Solicitou contato com o suporte via assistente virtual Sofia.',
  };

  const formWaUrl = buildSupportWhatsappSummaryUrl(supportWhatsapp, formSummaryPayload, platformName);
  const formSummaryText = buildSupportSummaryText(formSummaryPayload, platformName);
  const formMailtoUrl = buildSupportMailtoUrl(
    supportEmail,
    `Suporte — ${platformName}`,
    formSummaryText.replace(/\*/g, '')
  );

  const sendQuestion = (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;
    const userMsg: ChatMessage = { id: `u_${Date.now()}`, sender: 'user', text: clean };
    const reply = buildAnswer(clean, platformName, true, true);
    const botMsg: ChatMessage = {
      id: `b_${Date.now() + 1}`,
      sender: 'sofia',
      text: reply.text,
      showSupport: reply.showSupport,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleSupportLead = async (e: FormEvent) => {
    e.preventDefault();
    setLeadError('');
    setSendingLead(true);
    const snapshot = {
      text: formSummaryText,
      waUrl: formWaUrl,
      emailHref: formMailtoUrl,
    };
    try {
      await submitLead({
        brokerId: 'platform',
        propertyTitle: 'Atendimento via Sofia (Assistente Virtual)',
        name: leadName,
        email: leadEmail,
        phone: leadPhone,
        message: leadMsg || 'Solicitou contato com o suporte via assistente virtual Sofia.',
        source: 'platform',
        lgpdConsent: true,
      });
      setSentSummary(snapshot);
      setLeadSent(true);
      setLeadName('');
      setLeadEmail('');
      setLeadPhone('');
      setLeadMsg('');
    } catch (err) {
      setLeadError(extractErrorMessage(err));
    } finally {
      setSendingLead(false);
    }
  };

  return (
    <>
      {/* Floating humanized launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="sa-assistant-fab fixed bottom-5 right-5 z-[70] inline-flex items-center gap-3 pl-2 pr-5 py-2 bg-white border border-[#D6E6F5] rounded-full cursor-pointer"
          aria-label="Conversar com Sofia, assistente virtual"
        >
          <img
            src={EDITORIAL_ASSETS.assistantSofia}
            alt="Sofia Andrade"
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-full object-cover border-2 border-[#E8F1FA]"
          />
          <span className="text-left leading-tight">
            <span className="block text-xs font-bold text-[#0B3A6E]">Sofia</span>
            <span className="block text-[11px] text-[#64748B]">Atendimento virtual</span>
          </span>
        </button>
      )}

      {/* Light Editorial Chat Drawer */}
      {open && (
        <div
          className="fixed bottom-4 right-4 z-[75] w-[calc(100vw-2rem)] max-w-[390px] h-[min(600px,calc(100vh-2rem))] bg-white border border-[#D6E6F5] rounded-3xl flex flex-col overflow-hidden shadow-[0_28px_70px_-20px_rgba(11,58,110,0.38)]"
          role="dialog"
          aria-label="Assistente virtual Sofia"
        >
          {/* Header */}
          <div className="bg-[#0B3A6E] text-white px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={EDITORIAL_ASSETS.assistantSofia}
                alt="Sofia Andrade"
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border-2 border-white/40 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">Sofia Andrade</p>
                <p className="text-[11px] text-[#DBEAFE] truncate">Consultora virtual · {platformConfig.shortName || 'SA Imóveis'}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
              aria-label="Fechar atendimento"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Direct Support Handoff Bar */}
          <div className="bg-[#F7F9FC] border-b border-[#E2E8F0] px-4 py-2.5 flex flex-wrap items-center gap-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#25D366] text-white text-[11px] font-semibold rounded-full hover:bg-[#1ebe5a]"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
            <a
              href={emailHref}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D6E6F5] text-[#0B3A6E] text-[11px] font-semibold rounded-full hover:bg-[#E8F1FA]"
            >
              <Mail className="w-3.5 h-3.5" />
              E-mail suporte
            </a>
            <button
              type="button"
              onClick={() => {
                setShowForm((v) => !v);
                setLeadSent(false);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#E8F1FA] text-[#0B3A6E] text-[11px] font-semibold rounded-full hover:bg-[#D6E6F5] cursor-pointer ml-auto"
            >
              {showForm ? 'Voltar ao chat' : 'Enviar recado'}
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
            {showForm ? (
              leadSent && sentSummary ? (
                <div className="py-5 space-y-3.5">
                  <div className="text-center space-y-1.5">
                    <CheckCircle2 className="w-9 h-9 text-[#0B3A6E] mx-auto" />
                    <p className="font-display text-2xl text-[#0B3A6E]">Resumo pronto para enviar!</p>
                    <p className="text-[11px] text-[#64748B] leading-relaxed">
                      Sua solicitação foi registrada. Clique abaixo para enviar o resumo completo direto no WhatsApp do suporte ({supportPhoneDisplay}).
                    </p>
                  </div>
                  <pre className="whitespace-pre-wrap break-words bg-[#F7F9FC] border border-[#D6E6F5] rounded-xl p-3 text-[11px] text-[#0F172A] font-sans leading-relaxed max-h-40 overflow-y-auto">
                    {sentSummary.text.replace(/\*/g, '')}
                  </pre>
                  <a
                    href={sentSummary.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-10 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-xs font-semibold rounded-full inline-flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Enviar resumo no WhatsApp
                  </a>
                  <a
                    href={sentSummary.emailHref}
                    className="w-full h-9 bg-white border border-[#D6E6F5] hover:bg-[#E8F1FA] text-[#0B3A6E] text-xs font-semibold rounded-full inline-flex items-center justify-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Enviar para {supportEmail}
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="w-full py-1.5 text-xs font-semibold text-[#64748B] hover:text-[#0B3A6E] cursor-pointer"
                  >
                    Voltar ao chat
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSupportLead} className="space-y-3">
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Preencha os dados para registrar e enviar o resumo completo direto ao suporte no WhatsApp (<strong className="text-[#0B3A6E]">{supportPhoneDisplay}</strong>) ou para <strong className="text-[#0B3A6E]">{supportEmail}</strong>.
                  </p>
                  <input type="text" required placeholder="Seu nome *" value={leadName} onChange={(e) => setLeadName(e.target.value)} className="w-full h-10 px-3 border border-[#E2E8F0] text-xs outline-none focus:border-[#0B3A6E]" />
                  <input type="email" required placeholder="Seu e-mail *" value={leadEmail} onChange={(e) => setLeadEmail(e.target.value)} className="w-full h-10 px-3 border border-[#E2E8F0] text-xs outline-none focus:border-[#0B3A6E]" />
                  <input type="tel" placeholder="WhatsApp / Telefone" value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} className="w-full h-10 px-3 border border-[#E2E8F0] text-xs outline-none focus:border-[#0B3A6E]" />
                  <textarea rows={3} required placeholder="Como podemos ajudar?" value={leadMsg} onChange={(e) => setLeadMsg(e.target.value)} className="w-full p-3 border border-[#E2E8F0] text-xs outline-none focus:border-[#0B3A6E]" />
                  {leadError && <p className="text-[11px] text-red-700 bg-red-50 px-3 py-1.5 rounded-lg">{leadError}</p>}
                  <button type="submit" disabled={sendingLead} className="w-full h-10 bg-[#0B3A6E] text-white text-xs font-semibold rounded-full cursor-pointer disabled:opacity-60">
                    {sendingLead ? 'Preparando resumo...' : 'Registrar e enviar ao suporte'}
                  </button>
                  <a
                    href={formWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-10 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-xs font-semibold rounded-full inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Abrir resumo direto no WhatsApp
                  </a>
                </form>
              )
            ) : (
              <>
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] px-4 py-2.5 text-[13px] leading-relaxed ${
                        m.sender === 'user'
                          ? 'bg-[#0B3A6E] text-white rounded-2xl rounded-br-sm'
                          : 'bg-[#F0F4F8] text-[#0F172A] rounded-2xl rounded-bl-sm'
                      }`}
                    >
                      {m.text}
                    </div>
                    {m.showSupport && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        <a href={waUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1 bg-[#25D366] text-white text-[11px] font-semibold rounded-full">
                          Abrir WhatsApp
                        </a>
                        <a href={emailHref} className="px-3 py-1 bg-[#E8F1FA] text-[#0B3A6E] text-[11px] font-semibold rounded-full">
                          Enviar e-mail
                        </a>
                        <button type="button" onClick={() => setShowForm(true)} className="px-3 py-1 border border-[#D6E6F5] text-[#0B3A6E] text-[11px] font-semibold rounded-full cursor-pointer">
                          Deixar recado aqui
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {/* Quick question chips */}
                <div className="pt-2 flex flex-wrap gap-1.5">
                  {QUICK_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendQuestion(q)}
                      className="px-3 py-1.5 bg-white border border-[#D6E6F5] hover:bg-[#E8F1FA] text-[11px] font-medium text-[#0B3A6E] rounded-full cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <div ref={endRef} />
              </>
            )}
          </div>

          {/* Input */}
          {!showForm && (
            <form onSubmit={handleChatSubmit} className="p-3 border-t border-[#E2E8F0] bg-[#F7F9FC] flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pergunte para a Sofia..."
                className="flex-1 h-10 px-4 bg-white border border-[#D6E6F5] text-xs outline-none focus:border-[#0B3A6E] rounded-full"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-full bg-[#0B3A6E] text-white flex items-center justify-center hover:bg-[#0A4A8A] shrink-0 cursor-pointer"
                aria-label="Enviar pergunta"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
