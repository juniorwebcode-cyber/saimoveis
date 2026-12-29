import { Link } from 'react-router-dom';
import { Mail, MessageCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildSupportMailtoUrl, buildSupportWhatsappSummaryUrl, formatSupportPhone } from '../lib/utils';
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP } from '../types/domain';
import { SALogo } from './SALogo';

export function Footer() {
  const { platformConfig } = useAuth();
  const platformName = platformConfig.platformName || 'SA Imóveis';
  const supportEmail = platformConfig.email || SUPPORT_EMAIL;
  const supportWhatsapp = platformConfig.whatsapp || SUPPORT_WHATSAPP;
  const supportPhoneDisplay = formatSupportPhone(platformConfig.phone || supportWhatsapp);
  const waUrl = buildSupportWhatsappSummaryUrl(
    supportWhatsapp,
    {
      origin: 'Rodapé do site',
      subject: 'Atendimento / Suporte',
      message: `Olá! Vim pelo site da ${platformName} e gostaria de falar com o suporte.`,
    },
    platformName
  );
  const emailHref = buildSupportMailtoUrl(supportEmail, `Suporte — ${platformName}`);

  return (
    <footer className="bg-[#F7F9FC] border-t border-[#D6E6F5] text-[#0F172A]">
      <div className="max-w-[1360px] mx-auto px-5 md:px-10 pt-16 pb-10 md:pt-24 md:pb-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-[#D6E6F5]">
          <div className="md:col-span-5">
            <div className="mb-5">
              {platformConfig.logoUrl ? (
                <img src={platformConfig.logoUrl} alt={platformName} className="h-11 w-auto object-contain" />
              ) : (
                <SALogo variant="horizontal" size="lg" name={platformName} />
              )}
            </div>
            <p className="text-sm text-[#64748B] leading-relaxed max-w-md mb-4">
              {platformConfig.tagline}
            </p>
            {platformConfig.creci && <p className="text-xs text-[#64748B]">CRECI {platformConfig.creci}</p>}
            {platformConfig.cnpj && <p className="text-xs text-[#64748B] mt-1">CNPJ {platformConfig.cnpj}</p>}
            {platformConfig.address && (
              <p className="text-xs text-[#64748B] mt-1 max-w-sm">{platformConfig.address}</p>
            )}
          </div>

          <div className="md:col-span-2 md:col-start-7">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#64748B] mb-4">Explorar</p>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li><Link to="/imoveis?finalidade=venda" className="text-[#0F172A]/80 hover:text-[#0B3A6E] transition-colors">Comprar</Link></li>
              <li><Link to="/imoveis?finalidade=aluguel" className="text-[#0F172A]/80 hover:text-[#0B3A6E] transition-colors">Alugar</Link></li>
              <li><Link to="/corretores" className="text-[#0F172A]/80 hover:text-[#0B3A6E] transition-colors">Corretores</Link></li>
              <li><Link to="/#simulador" className="text-[#0F172A]/80 hover:text-[#0B3A6E] transition-colors">Financiamento</Link></li>
              <li><Link to="/privacidade" className="text-[#0F172A]/80 hover:text-[#0B3A6E] transition-colors">Privacidade e LGPD</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#64748B] mb-4">Plataforma</p>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li><Link to="/login" className="text-[#0F172A]/80 hover:text-[#0B3A6E] transition-colors">Anunciar imóveis</Link></li>
              <li><Link to="/painel" className="text-[#0F172A]/80 hover:text-[#0B3A6E] transition-colors">Painel do corretor</Link></li>
              <li><Link to="/admin" className="text-[#0F172A]/80 hover:text-[#0B3A6E] transition-colors">Super-Admin</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#64748B] mb-4">Suporte</p>
            <ul className="flex flex-col gap-3 text-sm text-[#0F172A]/80">
              <li className="tabular-nums font-medium text-[#0B3A6E]">{supportPhoneDisplay}</li>
              <li className="break-all">
                <a href={emailHref} className="inline-flex items-center gap-1.5 hover:text-[#0B3A6E] transition-colors">
                  <Mail className="w-3.5 h-3.5 shrink-0 text-[#1E6BB8]" />
                  <span>{supportEmail}</span>
                </a>
              </li>
              <li>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#25D366] hover:bg-[#1ebe5a] text-white text-xs font-semibold rounded-full transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp suporte
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <p className="font-display text-[clamp(3rem,10vw,7.5rem)] leading-[0.86] tracking-tight text-[#0B3A6E]/90 select-none">
            {platformConfig.platformName || 'SA Imóveis'}
          </p>
          <p className="text-xs text-[#64748B] md:pb-3">
            © {new Date().getFullYear()} {platformConfig.platformName || 'SA Imóveis'}. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
