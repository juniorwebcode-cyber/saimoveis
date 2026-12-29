import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  BarChart3,
  Bell,
  CheckSquare,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMContext';
import { useToast } from '../context/ToastContext';
import { formatDateBR, getInitials } from '../lib/formatters';
import { BrandMark } from './BrandMark';
import { LeadFormModal } from './LeadFormModal';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pipeline', label: 'Funil de vendas', icon: Kanban },
  { to: '/leads', label: 'Leads e clientes', icon: Users },
  { to: '/tasks', label: 'Tarefas e acompanhamentos', icon: CheckSquare },
  { to: '/reports', label: 'Relatórios', icon: BarChart3 },
  { to: '/settings', label: 'Configurações', icon: Settings },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout, resendVerificationEmail, refreshUser } = useAuth();
  const {
    profile,
    settings,
    leads,
    tasks,
    overdueTasks,
    todayTasks,
    attentionLeads,
    stageMap,
    workspaceError,
    isAdmin,
    toggleTheme,
  } = useCRM();

  const navItems = isAdmin
    ? [...NAV_ITEMS, { to: '/admin', label: 'Administração', icon: ShieldCheck }]
    : NAV_ITEMS;
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [quickLeadOpen, setQuickLeadOpen] = useState(false);
  const [checkingVerify, setCheckingVerify] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { leads: [], tasks: [] };
    return {
      leads: leads
        .filter(
          (l) =>
            l.name.toLowerCase().includes(q) ||
            l.phone.toLowerCase().includes(q) ||
            l.email.toLowerCase().includes(q) ||
            l.neighborhood.toLowerCase().includes(q) ||
            l.city.toLowerCase().includes(q) ||
            l.desiredRegion.toLowerCase().includes(q)
        )
        .slice(0, 6),
      tasks: tasks
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.leadName.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [searchQuery, leads, tasks]);

  const totalAlerts = overdueTasks.length + todayTasks.length + Math.min(attentionLeads.length, 5);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      notify('E-mail de verificação reenviado', 'success', 'Verifique sua caixa de entrada e spam.');
    } catch {
      notify('Não foi possível reenviar agora', 'error', 'Aguarde alguns instantes e tente novamente.');
    }
  };

  const handleCheckVerified = async () => {
    setCheckingVerify(true);
    try {
      const verified = await refreshUser();
      if (verified) {
        notify('E-mail verificado com sucesso', 'success');
      } else {
        notify('E-mail ainda não verificado', 'info', 'Clique no link enviado para sua caixa de entrada.');
      }
    } finally {
      setCheckingVerify(false);
    }
  };

  const brokerName = profile?.name || user?.displayName || user?.email?.split('@')[0] || 'Corretor';
  const brokerPhoto = profile?.photoURL || user?.photoURL || '';

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[252px] lg:shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1627] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center border-b border-slate-100 dark:border-slate-800/80">
          <NavLink to="/" className="focus:outline-none">
            <BrandMark />
          </NavLink>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#0C1E3C] text-white dark:bg-blue-600/20 dark:text-blue-200'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => setQuickLeadOpen(true)}
            style={{ backgroundColor: 'var(--sarmento-accent)' }}
            className="w-full flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            Novo lead
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: -272 }}
              animate={{ x: 0 }}
              exit={{ x: -272 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 w-[272px] max-w-[85vw] bg-white dark:bg-[#0E1627] border-r border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl"
            >
              <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
                <BrandMark />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Fechar menu"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {navItems.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#0C1E3C] text-white dark:bg-blue-600/20 dark:text-blue-200'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`
                    }
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="truncate">{label}</span>
                  </NavLink>
                ))}
              </nav>
              <div className="p-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setQuickLeadOpen(true);
                  }}
                  style={{ backgroundColor: 'var(--sarmento-accent)' }}
                  className="w-full flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white"
                >
                  <Plus className="w-4 h-4" />
                  Novo lead
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0E1627]/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="lg:hidden shrink-0 hidden sm:block">
              <BrandMark compact />
            </div>

            {/* Global Search */}
            <div ref={searchRef} className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Buscar clientes, bairros, telefones ou tarefas..."
                aria-label="Pesquisa global"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#0B1120] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/25 focus:border-blue-600 transition-colors"
              />
              <AnimatePresence>
                {searchOpen && searchQuery.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 right-0 mt-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] shadow-xl overflow-hidden z-40"
                  >
                    {searchResults.leads.length === 0 && searchResults.tasks.length === 0 ? (
                      <p className="px-4 py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                        Nenhum resultado encontrado para "{searchQuery}".
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto custom-scrollbar">
                        {searchResults.leads.length > 0 && (
                          <div className="p-2">
                            <p className="px-2.5 py-1 text-xs font-medium text-slate-400">
                              Leads e clientes
                            </p>
                            {searchResults.leads.map((lead) => (
                              <button
                                key={lead.id}
                                type="button"
                                onClick={() => {
                                  navigate(`/leads/${lead.id}`);
                                  setSearchOpen(false);
                                  setSearchQuery('');
                                }}
                                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                    {lead.name}
                                  </p>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                    {lead.propertyType} · {stageMap.get(lead.stage) || lead.stage}
                                    {lead.neighborhood ? ` · ${lead.neighborhood}` : ''}
                                  </p>
                                </div>
                                <span className="text-xs text-slate-400 shrink-0">
                                  {lead.temperature}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.tasks.length > 0 && (
                          <div className="p-2">
                            <p className="px-2.5 py-1 text-xs font-medium text-slate-400">
                              Tarefas
                            </p>
                            {searchResults.tasks.map((task) => (
                              <button
                                key={task.id}
                                type="button"
                                onClick={() => {
                                  navigate('/tasks');
                                  setSearchOpen(false);
                                  setSearchQuery('');
                                }}
                                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                              >
                                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                  {task.title}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  {task.leadName || 'Geral'} · {formatDateBR(task.dueDate)}
                                </p>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void toggleTheme()}
              aria-label={settings.theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              title={settings.theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              {settings.theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            {/* Notifications Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Central de notificações"
                className="relative p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              >
                <Bell className="w-[18px] h-[18px]" />
                {totalAlerts > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums leading-none">
                    {totalAlerts > 9 ? '9+' : totalAlerts}
                  </span>
                )}
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] shadow-xl overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Notificações
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {totalAlerts} {totalAlerts === 1 ? 'alerta' : 'alertas'}
                      </span>
                    </div>
                    <div className="max-h-80 overflow-y-auto custom-scrollbar divide-y divide-slate-100 dark:divide-slate-800">
                      {overdueTasks.length === 0 &&
                      todayTasks.length === 0 &&
                      attentionLeads.length === 0 ? (
                        <p className="px-4 py-8 text-sm text-slate-500 dark:text-slate-400 text-center">
                          Nenhum acompanhamento pendente para hoje.
                        </p>
                      ) : (
                        <>
                          {overdueTasks.map((t) => (
                            <button
                              key={`over_${t.id}`}
                              type="button"
                              onClick={() => navigate('/tasks')}
                              className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                            >
                              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                                Tarefa atrasada · {formatDateBR(t.dueDate)}
                              </p>
                              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                                {t.title}
                              </p>
                              {t.leadName && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  Cliente: {t.leadName}
                                </p>
                              )}
                            </button>
                          ))}
                          {todayTasks.map((t) => (
                            <button
                              key={`today_${t.id}`}
                              type="button"
                              onClick={() => navigate('/tasks')}
                              className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                            >
                              <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                                Agendada para hoje {t.dueTime ? `· ${t.dueTime}` : ''}
                              </p>
                              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                                {t.title}
                              </p>
                            </button>
                          ))}
                          {attentionLeads.slice(0, 5).map((l) => (
                            <button
                              key={`att_${l.id}`}
                              type="button"
                              onClick={() => navigate(`/leads/${l.id}`)}
                              className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                            >
                              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                                Follow-up pendente · {l.temperature}
                              </p>
                              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                                {l.name}
                              </p>
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => navigate('/settings')}
              aria-label="Configurações rápidas"
              className="hidden sm:inline-flex p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>

            {/* Profile Dropdown */}
            <div ref={profileRef} className="relative pl-1 sm:pl-2 border-l border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2.5 p-1 pr-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {brokerPhoto ? (
                  <img
                    src={brokerPhoto}
                    alt={brokerName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#0C1E3C] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    {getInitials(brokerName)}
                  </div>
                )}
                <div className="hidden md:block text-left min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight max-w-[120px] truncate">
                    {brokerName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight max-w-[120px] truncate">
                    {settings.brokerTitle || 'Corretor'}
                  </p>
                </div>
              </button>
              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] shadow-xl py-1.5 z-40"
                  >
                    <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {brokerName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {user?.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/settings')}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Settings className="w-4 h-4 text-slate-400" />
                      Configurações
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Sair do sistema
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Email verification notice for email/password signups */}
        {user && !user.emailVerified && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-amber-800 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                Confirme seu e-mail ({user.email}) para liberar gravações protegidas no banco de dados.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleResendVerification()}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors whitespace-nowrap"
              >
                Reenviar e-mail
              </button>
              <button
                type="button"
                onClick={() => void handleCheckVerified()}
                disabled={checkingVerify}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors whitespace-nowrap"
              >
                {checkingVerify ? 'Verificando...' : 'Já verifiquei'}
              </button>
            </div>
          </div>
        )}

        {workspaceError && (
          <div className="bg-red-50 dark:bg-red-950/40 border-b border-red-200 dark:border-red-900/60 px-4 sm:px-6 py-2.5 text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{workspaceError}</span>
          </div>
        )}

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7">{children}</main>
      </div>

      <LeadFormModal open={quickLeadOpen} onClose={() => setQuickLeadOpen(false)} />
    </div>
  );
}
