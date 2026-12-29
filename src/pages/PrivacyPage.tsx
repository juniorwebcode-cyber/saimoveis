import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { updatePageSEO } from '../lib/seo';
import { buildSupportMailtoUrl, buildSupportWhatsappSummaryUrl, formatSupportPhone } from '../lib/utils';
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP } from '../types/domain';
import { useAuth } from '../context/AuthContext';

export function PrivacyPage() {
  const { platformConfig } = useAuth();
  const platformName = platformConfig.platformName || 'SA Imóveis';
  const supportEmail = platformConfig.email || SUPPORT_EMAIL;
  const supportWhatsapp = platformConfig.whatsapp || SUPPORT_WHATSAPP;
  const supportPhoneDisplay = formatSupportPhone(supportWhatsapp);
  const waLgpdUrl = buildSupportWhatsappSummaryUrl(
    supportWhatsapp,
    {
      origin: 'Política de Privacidade (LGPD)',
      subject: 'Solicitação do titular de dados (LGPD)',
      message: 'Olá! Gostaria de solicitar confirmação, correção ou exclusão dos meus dados pessoais.',
    },
    platformName
  );
  const mailLgpdUrl = buildSupportMailtoUrl(supportEmail, `Solicitação LGPD — ${platformName}`);

  useEffect(() => {
    updatePageSEO({
      title: 'Política de Privacidade e LGPD — SA Imóveis',
      description: 'Como a plataforma SA Imóveis trata, protege e permite a exclusão de dados pessoais.',
    });
  }, []);

  return (
    <div className="bg-white py-16 md:py-24">
      <article className="max-w-3xl mx-auto px-5 md:px-10 space-y-8 text-[15px] text-[#0F172A]/85 leading-relaxed">
        <header className="border-b border-[#D6E6F5] pb-8">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">LGPD</p>
          <h1 className="font-display text-5xl text-[#0B3A6E]">Política de Privacidade</h1>
        </header>

        <section>
          <h2 className="font-display text-3xl text-[#0B3A6E] mb-3">1. Dados coletados</h2>
          <p>
            Coletamos somente os dados estritamente necessários para o funcionamento da plataforma:{' '}
            nome, e-mail, telefone e mensagem em formulários de contato, além de dados profissionais
            fornecidos voluntariamente pelos corretores cadastrados (CRECI, cidade, bio e mídia).
          </p>
        </section>

        <section>
          <h2 className="font-display text-3xl text-[#0B3A6E] mb-3">2. Isolamento multi-tenant</h2>
          <p>
            Cada lead enviado em um imóvel ou site individual é direcionado exclusivamente ao painel
            do corretor responsável, protegido por regras de segurança no servidor/banco de dados.
            Nenhum corretor tem acesso aos contatos ou dados privados de outro corretor.
          </p>
        </section>

        <section>
          <h2 className="font-display text-3xl text-[#0B3A6E] mb-3">3. Direitos do titular</h2>
          <p>
            Conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você pode solicitar
            confirmação, correção, portabilidade ou exclusão dos seus dados pessoais a qualquer
            momento utilizando o formulário de contato institucional da plataforma, pelo e-mail{' '}
            <a href={mailLgpdUrl} className="text-[#0B3A6E] font-medium underline underline-offset-2">
              {supportEmail}
            </a>{' '}
            ou diretamente pelo{' '}
            <a href={waLgpdUrl} target="_blank" rel="noopener noreferrer" className="text-[#128C7E] font-medium underline underline-offset-2">
              WhatsApp {supportPhoneDisplay}
            </a>
            .
          </p>
        </section>

        <div className="pt-6 border-t border-[#E2E8F0]">
          <Link to="/" className="text-sm font-semibold text-[#0B3A6E] hover:underline">
            ← Voltar à página inicial
          </Link>
        </div>
      </article>
    </div>
  );
}
