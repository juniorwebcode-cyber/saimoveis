import { useEffect, useState, type FormEvent } from 'react';
import { Moon, Plus, Save, Sun, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMContext';
import { useToast } from '../context/ToastContext';
import { getInitials } from '../lib/formatters';
import {
  createPipelineStage,
  deletePipelineStage,
  updateBrokerProfile,
  updateBrokerSettings,
  updatePipelineStage,
} from '../services/crmService';
import { ACCENT_COLORS, type PipelineStage } from '../types/crm';

import studioBanner from '../assets/images/brand_office_banner_1798559977760.jpg';

const STUDIO_BANNER = studioBanner;

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30';

export function SettingsPage() {
  const { user } = useAuth();
  const { profile, settings, stages, leads, applyThemeLocal } = useCRM();
  const { notify } = useToast();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [brokerTitle, setBrokerTitle] = useState('Corretor de Imóveis');
  const [savingProfile, setSavingProfile] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(settings.theme);
  const [accentColor, setAccentColor] = useState(settings.accentColor);
  const [defaultFollowUpDays, setDefaultFollowUpDays] = useState(settings.defaultFollowUpDays);
  const [overdueAlerts, setOverdueAlerts] = useState(settings.overdueAlerts);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [newStageName, setNewStageName] = useState('');
  const [newStageColor, setNewStageColor] = useState('#1D4ED8');
  const [stageDrafts, setStageDrafts] = useState<Record<string, { name: string; color: string }>>({});
  const [bannerFailed, setBannerFailed] = useState(false);

  useEffect(() => {
    setName(profile?.name || user?.displayName || '');
    setPhone(profile?.phone || '');
    setEmail(profile?.email || user?.email || '');
    setPhotoURL(profile?.photoURL || user?.photoURL || '');
  }, [profile, user]);

  useEffect(() => {
    setTheme(settings.theme);
    setAccentColor(settings.accentColor);
    setBrokerTitle(settings.brokerTitle);
    setDefaultFollowUpDays(settings.defaultFollowUpDays);
    setOverdueAlerts(settings.overdueAlerts);
  }, [settings]);

  useEffect(() => {
    const map: Record<string, { name: string; color: string }> = {};
    stages.forEach((s) => {
      map[s.id] = { name: s.name, color: s.color };
    });
    setStageDrafts(map);
  }, [stages]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!user.emailVerified) {
      notify('Confirme seu e-mail antes de salvar alterações', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateBrokerProfile(user.uid, { name, email, phone, photoURL });
      await updateBrokerSettings(user.uid, {
        theme,
        accentColor,
        brokerTitle,
        defaultFollowUpDays,
        overdueAlerts,
      });
      notify('Perfil atualizado com sucesso', 'success');
    } catch (err) {
      console.error(err);
      notify('Erro ao salvar perfil', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePrefs = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!user.emailVerified) {
      notify('Confirme seu e-mail antes de salvar preferências', 'error');
      return;
    }
    setSavingPrefs(true);
    try {
      applyThemeLocal(theme);
      await updateBrokerSettings(user.uid, {
        theme,
        accentColor,
        brokerTitle,
        defaultFollowUpDays,
        overdueAlerts,
      });
      notify('Preferências salvas', 'success');
    } catch (err) {
      console.error(err);
      notify('Erro ao salvar preferências', 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleUpdateStage = async (stage: PipelineStage) => {
    const draft = stageDrafts[stage.id];
    if (!draft || !draft.name.trim()) return;
    if (stage.id.startsWith('fallback_')) return;
    try {
      await updatePipelineStage(stage, { name: draft.name, color: draft.color });
      notify('Etapa atualizada', 'success', draft.name);
    } catch (err) {
      console.error(err);
      notify('Erro ao atualizar etapa', 'error');
    }
  };

  const handleAddStage = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !newStageName.trim()) return;
    try {
      await createPipelineStage(user.uid, newStageName.trim(), newStageColor, stages.length);
      setNewStageName('');
      notify('Nova etapa criada no funil', 'success');
    } catch (err) {
      console.error(err);
      notify('Erro ao criar etapa', 'error');
    }
  };

  const handleDeleteStage = async (stage: PipelineStage) => {
    const inUse = leads.some((l) => l.stage === stage.key);
    if (inUse) {
      notify(
        'Etapa em uso',
        'error',
        'Mova os clientes desta coluna antes de excluí-la.'
      );
      return;
    }
    if (stages.length <= 2) {
      notify('Mantenha pelo menos duas etapas no funil', 'info');
      return;
    }
    try {
      await deletePipelineStage(stage.id);
      notify('Etapa removida', 'success', stage.name);
    } catch (err) {
      console.error(err);
      notify('Erro ao remover etapa', 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Studio Banner */}
      <div className="relative h-36 sm:h-44 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0C1E3C]">
        {!bannerFailed && (
          <img
            src={STUDIO_BANNER}
            alt="Sala executiva Sarmento Imóveis"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0C1E3C]/90 via-[#0C1E3C]/55 to-transparent flex items-end p-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">
              Configurações
            </h1>
            <p className="text-sm text-slate-200/90 mt-1">
              Personalize seu perfil, aparência e etapas do funil do SARMENTO IMÓVEIS.
            </p>
          </div>
        </div>
      </div>

      {/* Broker Profile */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
          Perfil do corretor
        </h2>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            {photoURL ? (
              <img
                src={photoURL}
                alt={name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#0C1E3C] text-white text-lg font-semibold flex items-center justify-center shrink-0">
                {getInitials(name)}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                URL da foto de perfil
              </label>
              <input
                type="url"
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                placeholder="https://..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Nome completo
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Cargo / título
              </label>
              <input
                type="text"
                value={brokerTitle}
                onChange={(e) => setBrokerTitle(e.target.value)}
                placeholder="Corretor de Imóveis"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Telefone / WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                E-mail comercial
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              style={{ backgroundColor: 'var(--sarmento-accent)' }}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-lg text-white hover:opacity-90 disabled:opacity-60 transition-opacity"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? 'Salvando...' : 'Salvar perfil'}
            </button>
          </div>
        </form>
      </section>

      {/* Theme & Preferences */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
          Aparência e preferências
        </h2>
        <form onSubmit={handleSavePrefs} className="space-y-5">
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Tema da interface
            </p>
            <div className="flex items-center gap-2 w-fit p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setTheme('light');
                  applyThemeLocal('light');
                }}
                className={`inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Claro
              </button>
              <button
                type="button"
                onClick={() => {
                  setTheme('dark');
                  applyThemeLocal('dark');
                }}
                className={`inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  theme === 'dark'
                    ? 'bg-[#111A2E] text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Escuro
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Cor de destaque dos botões principais
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setAccentColor(c.hex)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    accentColor === c.hex
                      ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Prazo padrão de follow-up (dias)
              </label>
              <input
                type="number"
                min={0}
                max={365}
                value={defaultFollowUpDays}
                onChange={(e) => setDefaultFollowUpDays(Number(e.target.value) || 0)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={overdueAlerts}
                  onChange={(e) => setOverdueAlerts(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                Exibir alertas de tarefas vencidas
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingPrefs}
              style={{ backgroundColor: 'var(--sarmento-accent)' }}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-lg text-white hover:opacity-90 disabled:opacity-60 transition-opacity"
            >
              <Save className="w-4 h-4" />
              {savingPrefs ? 'Salvando...' : 'Salvar preferências'}
            </button>
          </div>
        </form>
      </section>

      {/* Pipeline Stages Customization */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
        <div className="mb-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Etapas do funil Kanban
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Personalize nomes, cores ou crie novas colunas para o seu fluxo comercial.
          </p>
        </div>

        <div className="space-y-2.5">
          {stages.map((stage) => {
            const draft = stageDrafts[stage.id] || { name: stage.name, color: stage.color };
            const isDirty = draft.name !== stage.name || draft.color !== stage.color;
            return (
              <div
                key={stage.id}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1526]"
              >
                <input
                  type="color"
                  aria-label={`Cor da etapa ${stage.name}`}
                  value={draft.color}
                  onChange={(e) =>
                    setStageDrafts((prev) => ({
                      ...prev,
                      [stage.id]: { ...draft, color: e.target.value },
                    }))
                  }
                  className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent shrink-0"
                />
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) =>
                    setStageDrafts((prev) => ({
                      ...prev,
                      [stage.id]: { ...draft, name: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() => void handleUpdateStage(stage)}
                  disabled={!isDirty}
                  className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  Salvar
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteStage(stage)}
                  aria-label={`Excluir etapa ${stage.name}`}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddStage} className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <input
            type="color"
            aria-label="Cor da nova etapa"
            value={newStageColor}
            onChange={(e) => setNewStageColor(e.target.value)}
            className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent shrink-0"
          />
          <input
            type="text"
            value={newStageName}
            onChange={(e) => setNewStageName(e.target.value)}
            placeholder="Nome da nova etapa (ex.: Análise de crédito)"
            className={INPUT_CLASS}
          />
          <button
            type="submit"
            disabled={!newStageName.trim()}
            style={{ backgroundColor: 'var(--sarmento-accent)' }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg text-white hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Adicionar
          </button>
        </form>
      </section>
    </div>
  );
}
