import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SALogo } from './SALogo';

export function Navbar() {
  const { user, platformConfig } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const primaryHref = user ? '/painel' : '/login';
  const primaryLabel = 'Painel do Corretor';

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-200 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-b border-[#D6E6F5] shadow-[0_6px_24px_-18px_rgba(11,58,110,0.22)]'
          : 'bg-white border-b border-[#E2E8F0]'
      }`}
    >
      <div className="max-w-[1360px] mx-auto h-16 md:h-[74px] px-5 md:px-10 flex items-center justify-between gap-8">
        {/* Zone 1: Exclusive transparent brand logo */}
        <Link to="/" className="shrink-0" aria-label={platformConfig.platformName || 'SA Imóveis'}>
          {platformConfig.logoUrl ? (
            <img
              src={platformConfig.logoUrl}
              alt={platformConfig.platformName || 'SA Imóveis'}
              className="h-9 w-auto object-contain"
            />
          ) : (
            <SALogo variant="horizontal" size="md" name={platformConfig.shortName || 'SA Imóveis'} />
          )}
        </Link>

        {/* Zone 2: Concise single-line Match Imóveis-inspired navigation links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#0F172A]/80">
          <Link
            to="/imoveis?finalidade=venda"
            className="editorial-link whitespace-nowrap shrink-0 transition-colors hover:text-[#0B3A6E]"
          >
            Comprar
          </Link>
          <Link
            to="/imoveis?finalidade=aluguel"
            className="editorial-link whitespace-nowrap shrink-0 transition-colors hover:text-[#0B3A6E]"
          >
            Alugar
          </Link>
          <Link
            to="/corretores"
            className={`editorial-link whitespace-nowrap shrink-0 transition-colors hover:text-[#0B3A6E] ${
              location.pathname.startsWith('/corretor') ? 'text-[#0B3A6E]' : ''
            }`}
          >
            Corretores
          </Link>
          <Link
            to="/#simulador"
            className="editorial-link whitespace-nowrap shrink-0 transition-colors hover:text-[#0B3A6E]"
          >
            Financiamento
          </Link>
          <Link
            to="/#planos"
            className="editorial-link whitespace-nowrap shrink-0 transition-colors hover:text-[#0B3A6E]"
          >
            Planos
          </Link>
          <Link
            to="/#como-funciona"
            className="editorial-link whitespace-nowrap shrink-0 transition-colors hover:text-[#0B3A6E]"
          >
            Como funciona
          </Link>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={primaryHref}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 bg-[#0B3A6E] text-white text-xs font-semibold tracking-wide rounded-full hover:bg-[#0A4A8A] transition-colors whitespace-nowrap shrink-0"
          >
            {primaryLabel}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden w-11 h-11 flex items-center justify-center text-[#0B3A6E] border border-[#D6E6F5] cursor-pointer"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide panel */}
      {open && (
        <div className="md:hidden bg-white border-t border-[#E2E8F0] px-5 py-6">
          <nav className="flex flex-col gap-1">
            <Link to="/imoveis?finalidade=venda" className="py-3 text-base font-medium text-[#0F172A] border-b border-[#F0F4F8]">
              Comprar
            </Link>
            <Link to="/imoveis?finalidade=aluguel" className="py-3 text-base font-medium text-[#0F172A] border-b border-[#F0F4F8]">
              Alugar
            </Link>
            <Link to="/corretores" className="py-3 text-base font-medium text-[#0F172A] border-b border-[#F0F4F8]">
              Corretores
            </Link>
            <Link to="/#simulador" className="py-3 text-base font-medium text-[#0F172A] border-b border-[#F0F4F8]">
              Financiamento
            </Link>
            <Link to="/#planos" className="py-3 text-base font-medium text-[#0F172A] border-b border-[#F0F4F8]">
              Planos
            </Link>
            <Link to="/#como-funciona" className="py-3 text-base font-medium text-[#0F172A] border-b border-[#F0F4F8]">
              Como funciona
            </Link>
            <Link
              to={primaryHref}
              className="mt-4 py-3.5 text-center bg-[#0B3A6E] text-white text-sm font-semibold rounded-full"
            >
              {primaryLabel}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
