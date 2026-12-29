import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createBrokerProfile, isSlugAvailable } from '../lib/repository';
import { EDITORIAL_ASSETS, getAuthErrorMessagePT, isBrokerPanelUnlocked, slugify } from '../lib/utils';
import { ADMIN_BOOTSTRAP_EMAIL } from '../types/domain';
import { updatePageSEO } from '../lib/seo';
import { useToast } from '../components/Toast';

type AuthMode = 'login' | 'register' | 'reset';

export function LoginPage() {
  const {
    user,
    authReady,
    isAdmin,
    broker,
    brokerLoaded,
    platformConfig,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
    refreshBroker,
    signOut,
  } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const initialMode: AuthMode = searchParams.get('modo') === 'cadastro' ? 'register' : 'login';
  const paramPlan = searchParams.get('plano');
  const paramMonths = searchParams.get('meses');
  const planRedirectQs = (() => {
    const qs = new URLSearchParams();
    if (paramPlan === 'site_only' || paramPlan === 'site_crm' || paramPlan === 'site_crm_annual') {
      qs.set('plano', paramPlan);
    }
    if (paramMonths) qs.set('meses', paramMonths);
    const str = qs.toString();
    return str ? `?${str}` : '';
  })();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  // Onboarding broker profile fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [creci, setCreci] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [whatsappConfirmed, setWhatsappConfirmed] = useState(false);
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    updatePageSEO({
      title: 'Área do Corretor — SA Imóveis',
      description: 'Entre ou crie sua conta com e-mail e senha para acessar seu painel isolado.',
      noIndex: true,
    });
  }, []);

  useEffect(() => {
    if (user && !name) {
      const display = user.displayName || authName || user.email?.split('@')[0] || '';
      setName(display);
      setSlug(slugify(display, 64));
    }
  }, [user, name, authName]);

  useEffect(() => {
    if (!authReady || !brokerLoaded || !user) return;
    const isBootstrapAdminEmail =
      user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
    if (isAdmin || (isBootstrapAdminEmail && !broker)) {
      navigate('/admin', { replace: true });
      return;
    }
    if (broker) {
      if (isBrokerPanelUnlocked(broker)) {
        navigate('/painel', { replace: true });
      } else {
        navigate(`/planos${planRedirectQs}`, { replace: true });
      }
    }
  }, [authReady, brokerLoaded, user, broker, isAdmin, navigate, planRedirectQs]);

  const handleEmailAuth = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'reset') {
        await sendPasswordReset(authEmail);
        setResetSent(true);
        showToast('E-mail de redefinição enviado!', 'success');
      } else if (mode === 'register') {
        if (authPassword.length < 6) {
          setError('A senha deve ter pelo menos 6 caracteres.');
          setBusy(false);
          return;
        }
        await registerWithEmail(authName, authEmail, authPassword);
        showToast('Conta criada! Agora conclua os dados do seu painel.', 'success');
      } else {
        await signInWithEmail(authEmail, authPassword);
      }
    } catch (err) {
      setError(getAuthErrorMessagePT(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(getAuthErrorMessagePT(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterBroker = async (e: FormEvent) => {
    e.preventDefault();
    if (!user?.email) return;
    setError('');
    if (name.trim().length < 2) {
      setError('Informe seu nome profissional.');
      return;
    }
    const cleanSlug = slugify(slug || name, 64);
    if (cleanSlug.length < 2) {
      setError('Escolha um endereço válido para seu site individual.');
      return;
    }
    setSaving(true);
    try {
      const available = await isSlugAvailable(cleanSlug, user.uid);
      if (!available) {
        setError('Este endereço já está sendo usado por outro corretor. Escolha outro.');
        setSaving(false);
        return;
      }
      await createBrokerProfile(user.uid, {
        name,
        slug: cleanSlug,
        email: user.email,
        creci,
        city,
        phone,
        whatsapp,
        whatsappConfirmed,
        bio,
        initialStatus: 'pending',
      });
      await refreshBroker();
      showToast('Cadastro criado! Agora escolha seu plano para liberar seu painel.', 'success');
      navigate(`/planos${planRedirectQs}`);
    } catch (err) {
      setError(getAuthErrorMessagePT(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-white grid grid-cols-1 lg:grid-cols-12 items-stretch">
      <div className="lg:col-span-6 px-5 md:px-14 py-12 lg:py-16 flex flex-col justify-center">
        <div className="max-w-md w-full mx-auto">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">
            Acesso seguro multi-tenant
          </p>

          {!authReady || (user && !brokerLoaded) ? (
            <div className="space-y-4">
              <div className="h-10 bg-[#F0F4F8] animate-pulse w-2/3 rounded-xl" />
              <div className="h-24 bg-[#F0F4F8] animate-pulse rounded-xl" />
            </div>
          ) : !user ? (
            <>
              <h1 className="font-display text-5xl text-[#0B3A6E] leading-[1.04] mb-3">
                {mode === 'login' ? (
                  <>Entre na <em className="italic font-normal text-[#1E6BB8]">SA Imóveis</em></>
                ) : mode === 'register' ? (
                  <>Criar <em className="italic font-normal text-[#1E6BB8]">conta</em></>
                ) : (
                  <>Recuperar <em className="italic font-normal text-[#1E6BB8]">senha</em></>
                )}
              </h1>
              <p className="text-sm text-[#64748B] leading-relaxed mb-6">
                Acesse com e-mail e senha para gerenciar imóveis de baixo, médio e alto padrão em seu painel isolado.
              </p>

              {/* Mode toggle pills */}
              <div className="inline-flex items-center gap-1 p-1 bg-[#F0F4F8] rounded-full mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setResetSent(false);
                  }}
                  className={`px-5 py-2 text-xs font-semibold rounded-full cursor-pointer ${
                    mode === 'login' ? 'bg-[#0B3A6E] text-white' : 'text-[#64748B] hover:text-[#0B3A6E]'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setResetSent(false);
                  }}
                  className={`px-5 py-2 text-xs font-semibold rounded-full cursor-pointer ${
                    mode === 'register' ? 'bg-[#0B3A6E] text-white' : 'text-[#64748B] hover:text-[#0B3A6E]'
                  }`}
                >
                  Cadastrar
                </button>
              </div>

              <form onSubmit={handleEmailAuth} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-medium text-[#0F172A] mb-1.5">Seu nome *</label>
                    <input
                      type="text"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Nome completo"
                      className="w-full h-12 px-4 border border-[#D6E6F5] focus:border-[#0B3A6E] text-sm outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1.5">E-mail *</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-4" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="voce@exemplo.com"
                      className="w-full h-12 pl-10 pr-4 border border-[#D6E6F5] focus:border-[#0B3A6E] text-sm outline-none"
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-[#0F172A]">Senha *</label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode('reset');
                            setError('');
                            setResetSent(false);
                          }}
                          className="text-xs font-medium text-[#1E6BB8] hover:underline cursor-pointer"
                        >
                          Esqueci minha senha
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#64748B] absolute left-3.5 top-4" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : 'Sua senha'}
                        className="w-full h-12 pl-10 pr-11 border border-[#D6E6F5] focus:border-[#0B3A6E] text-sm outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        className="w-9 h-9 absolute right-1.5 top-1.5 flex items-center justify-center text-[#64748B] hover:text-[#0B3A6E] cursor-pointer"
                        aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {resetSent && (
                  <p className="text-xs text-[#0B3A6E] bg-[#E8F1FA] border border-[#D6E6F5] px-4 py-2.5 rounded-xl">
                    Enviamos um link de recuperação para o seu e-mail. Confira a caixa de entrada e spam.
                  </p>
                )}

                {error && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-4 py-2.5 rounded-xl leading-relaxed">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#0B3A6E] hover:bg-[#0A4A8A] disabled:opacity-60 text-white text-sm font-semibold rounded-full cursor-pointer"
                >
                  {busy
                    ? 'Processando...'
                    : mode === 'login'
                    ? 'Entrar com e-mail e senha'
                    : mode === 'register'
                    ? 'Criar minha conta'
                    : 'Enviar link de recuperação'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {mode === 'reset' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className="mt-4 text-xs font-semibold text-[#0B3A6E] hover:underline cursor-pointer"
                >
                  ← Voltar para entrar
                </button>
              )}

              <div className="my-6 flex items-center gap-3 text-xs text-[#64748B]">
                <span className="h-[1px] bg-[#E2E8F0] flex-1" />
                ou
                <span className="h-[1px] bg-[#E2E8F0] flex-1" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="w-full h-12 inline-flex items-center justify-center gap-2.5 bg-white border border-[#D6E6F5] hover:border-[#0B3A6E] hover:bg-[#F7F9FC] disabled:opacity-60 text-[#0B3A6E] text-sm font-semibold rounded-full cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Continuar com Google
              </button>
            </>
          ) : (
            <>
              <h1 className="font-display text-4xl md:text-5xl text-[#0B3A6E] leading-[1.04] mb-3">
                Ative seu painel
              </h1>
              <p className="text-sm text-[#64748B] mb-6 leading-relaxed">
                Conectado como <strong className="text-[#0F172A]">{user.email}</strong>.{' '}
                {isAdmin && (
                  <>
                    Acesso liberado ao{' '}
                    <Link to="/admin" className="text-[#0B3A6E] font-semibold underline">
                      Super-Admin
                    </Link>
                    .
                  </>
                )}
              </p>

              <form onSubmit={handleRegisterBroker} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">Nome profissional *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!slug || slug === slugify(name, 64)) setSlug(slugify(e.target.value, 64));
                    }}
                    className="w-full h-11 px-3.5 border border-[#D6E6F5] focus:border-[#0B3A6E] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Endereço do seu site individual *
                  </label>
                  <div className="flex items-center border border-[#D6E6F5] rounded-xl overflow-hidden bg-white">
                    <span className="px-3 text-xs text-[#64748B] bg-[#F7F9FC] h-11 flex items-center border-r border-[#D6E6F5]">
                      /corretor/
                    </span>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => setSlug(slugify(e.target.value, 64))}
                      className="flex-1 h-11 px-3 text-sm outline-none !rounded-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#0F172A] mb-1">CRECI</label>
                    <input type="text" value={creci} onChange={(e) => setCreci(e.target.value)} placeholder="Ex.: 12345-F" className="w-full h-11 px-3.5 border border-[#D6E6F5] text-sm outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0F172A] mb-1">Cidade principal</label>
                    <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ex.: Curitiba" className="w-full h-11 px-3.5 border border-[#D6E6F5] text-sm outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#0F172A] mb-1">Telefone</label>
                    <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(00) 00000-0000" className="w-full h-11 px-3.5 border border-[#D6E6F5] text-sm outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0F172A] mb-1">WhatsApp</label>
                    <input type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="(00) 00000-0000" className="w-full h-11 px-3.5 border border-[#D6E6F5] text-sm outline-none" />
                  </div>
                </div>
                <label className="flex items-start gap-2 text-xs text-[#64748B] cursor-pointer">
                  <input type="checkbox" checked={whatsappConfirmed} onChange={(e) => setWhatsappConfirmed(e.target.checked)} className="mt-0.5 accent-[#0B3A6E]" />
                  <span>Confirmo que o número de WhatsApp acima está correto para exibir o botão público.</span>
                </label>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">Bio / apresentação</label>
                  <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Conte sua atuação (baixo, médio ou alto padrão)." className="w-full p-3 border border-[#D6E6F5] text-sm outline-none resize-y" />
                </div>

                {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">{error}</p>}

                <button type="submit" disabled={saving} className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#0B3A6E] hover:bg-[#0A4A8A] disabled:opacity-60 text-white text-sm font-semibold rounded-full cursor-pointer">
                  {saving ? 'Criando cadastro...' : 'Continuar e escolher meu plano'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="mt-6 flex items-center justify-between text-xs text-[#64748B]">
                {isAdmin && (
                  <Link to="/admin" className="text-[#0B3A6E] font-semibold hover:underline">
                    Ir para Super-Admin →
                  </Link>
                )}
                <button type="button" onClick={() => void signOut()} className="hover:text-[#0B3A6E] cursor-pointer ml-auto">
                  Sair da conta
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="lg:col-span-6 hidden lg:block relative bg-[#E8F1FA] overflow-hidden">
        <img
          src={EDITORIAL_ASSETS.courtyard}
          alt="Arquitetura clara com espelho d’água"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
}
