import { useEffect, useState, type FormEvent } from 'react';
import { addDays } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMContext';
import { useToast } from '../context/ToastContext';
import { toISODateInput } from '../lib/formatters';
import { validateLeadForm } from '../lib/validation';
import { createLead, updateLead } from '../services/crmService';
import {
  LEAD_SOURCES,
  PROPERTY_TYPES,
  PURPOSES,
  TEMPERATURES,
  type Lead,
  type LeadFormValues,
  type LeadSource,
  type LeadTemperature,
  type PropertyType,
  type PurposeType,
} from '../types/crm';
import { Modal } from './Modal';

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  editingLead?: Lead | null;
  defaultStage?: string;
  onSaved?: (leadId: string) => void;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 transition-colors';

const LABEL_CLASS =
  'block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5';

export function LeadFormModal({
  open,
  onClose,
  editingLead,
  defaultStage,
  onSaved,
}: LeadFormModalProps) {
  const { user } = useAuth();
  const { profile, settings, stages, stageMap } = useCRM();
  const { notify } = useToast();

  const buildInitial = (): LeadFormValues => {
    if (editingLead) {
      return {
        name: editingLead.name,
        phone: editingLead.phone,
        whatsapp: editingLead.whatsapp,
        email: editingLead.email,
        city: editingLead.city,
        neighborhood: editingLead.neighborhood,
        propertyType: editingLead.propertyType,
        purpose: editingLead.purpose,
        desiredRegion: editingLead.desiredRegion,
        minPrice: editingLead.minPrice,
        maxPrice: editingLead.maxPrice,
        bedrooms: editingLead.bedrooms,
        parkingSpaces: editingLead.parkingSpaces,
        features: editingLead.features,
        temperature: editingLead.temperature,
        source: editingLead.source,
        stage: editingLead.stage,
        assignedTo: editingLead.assignedTo,
        notes: editingLead.notes,
        nextFollowUpAt: editingLead.nextFollowUpAt,
      };
    }

    const followUpDate = addDays(new Date(), settings.defaultFollowUpDays || 2);
    return {
      name: '',
      phone: '',
      whatsapp: '',
      email: '',
      city: '',
      neighborhood: '',
      propertyType: 'Apartamento',
      purpose: 'Compra',
      desiredRegion: '',
      minPrice: 0,
      maxPrice: 0,
      bedrooms: 2,
      parkingSpaces: 1,
      features: '',
      temperature: 'Morno',
      source: 'Instagram',
      stage: defaultStage || stages[0]?.key || 'NOVO_LEAD',
      assignedTo: profile?.name || user?.displayName || '',
      notes: '',
      nextFollowUpAt: toISODateInput(followUpDate),
    };
  };

  const [values, setValues] = useState<LeadFormValues>(buildInitial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(buildInitial());
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingLead?.id, defaultStage]);

  const setField = <K extends keyof LeadFormValues>(key: K, value: LeadFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!user.emailVerified) {
      setError('Verifique seu e-mail antes de salvar alterações no banco de dados.');
      return;
    }

    const validationError = validateLeadForm(values);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      if (editingLead) {
        await updateLead(user.uid, editingLead, values, stageMap);
        notify('Lead atualizado com sucesso', 'success', values.name);
        onSaved?.(editingLead.id);
      } else {
        const stageLabel = stageMap.get(values.stage) || values.stage;
        const newId = await createLead(user.uid, values, stageLabel);
        notify('Novo lead cadastrado', 'success', `Adicionado em "${stageLabel}".`);
        onSaved?.(newId);
      }
      onClose();
    } catch (err) {
      console.error(err);
      setError('Não foi possível salvar no Firebase. Tente novamente.');
      notify('Erro ao salvar lead', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingLead ? 'Editar lead' : 'Novo lead'}
      subtitle={
        editingLead
          ? 'Atualize os dados do cliente e o registro será adicionado à linha do tempo.'
          : 'O cliente aparecerá automaticamente no funil de vendas após salvar.'
      }
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <section>
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 pb-2 mb-3 border-b border-slate-100 dark:border-slate-800">
            01. Dados pessoais
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS} htmlFor="lead-name">
                Nome completo *
              </label>
              <input
                id="lead-name"
                type="text"
                required
                value={values.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="Ex.: Marcelo Almeida"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-phone">
                Telefone
              </label>
              <input
                id="lead-phone"
                type="tel"
                value={values.phone}
                onChange={(e) => setField('phone', e.target.value)}
                placeholder="(11) 99999-9999"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-whatsapp">
                WhatsApp
              </label>
              <input
                id="lead-whatsapp"
                type="tel"
                value={values.whatsapp}
                onChange={(e) => setField('whatsapp', e.target.value)}
                placeholder="(11) 99999-9999"
                className={INPUT_CLASS}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS} htmlFor="lead-email">
                E-mail
              </label>
              <input
                id="lead-email"
                type="email"
                value={values.email}
                onChange={(e) => setField('email', e.target.value)}
                placeholder="cliente@email.com"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-city">
                Cidade
              </label>
              <input
                id="lead-city"
                type="text"
                value={values.city}
                onChange={(e) => setField('city', e.target.value)}
                placeholder="Ex.: São Paulo"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-neighborhood">
                Bairro
              </label>
              <input
                id="lead-neighborhood"
                type="text"
                value={values.neighborhood}
                onChange={(e) => setField('neighborhood', e.target.value)}
                placeholder="Ex.: Jardins"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 pb-2 mb-3 border-b border-slate-100 dark:border-slate-800">
            02. Interesse imobiliário e preferências
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-property-type">
                Tipo de imóvel
              </label>
              <select
                id="lead-property-type"
                value={values.propertyType}
                onChange={(e) => setField('propertyType', e.target.value as PropertyType)}
                className={INPUT_CLASS}
              >
                {PROPERTY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-purpose">
                Finalidade
              </label>
              <select
                id="lead-purpose"
                value={values.purpose}
                onChange={(e) => setField('purpose', e.target.value as PurposeType)}
                className={INPUT_CLASS}
              >
                {PURPOSES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-region">
                Região desejada
              </label>
              <input
                id="lead-region"
                type="text"
                value={values.desiredRegion}
                onChange={(e) => setField('desiredRegion', e.target.value)}
                placeholder="Zona Sul, Itaim, Moema..."
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-min-price">
                Valor mínimo (R$)
              </label>
              <input
                id="lead-min-price"
                type="number"
                min={0}
                step={1000}
                value={values.minPrice || ''}
                onChange={(e) => setField('minPrice', Number(e.target.value) || 0)}
                placeholder="0"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-max-price">
                Valor máximo (R$)
              </label>
              <input
                id="lead-max-price"
                type="number"
                min={0}
                step={1000}
                value={values.maxPrice || ''}
                onChange={(e) => setField('maxPrice', Number(e.target.value) || 0)}
                placeholder="0"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS} htmlFor="lead-bedrooms">
                  Quartos
                </label>
                <input
                  id="lead-bedrooms"
                  type="number"
                  min={0}
                  max={50}
                  value={values.bedrooms}
                  onChange={(e) => setField('bedrooms', Number(e.target.value) || 0)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="lead-parking">
                  Vagas
                </label>
                <input
                  id="lead-parking"
                  type="number"
                  min={0}
                  max={50}
                  value={values.parkingSpaces}
                  onChange={(e) => setField('parkingSpaces', Number(e.target.value) || 0)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className={LABEL_CLASS} htmlFor="lead-features">
                Características desejadas
              </label>
              <input
                id="lead-features"
                type="text"
                value={values.features}
                onChange={(e) => setField('features', e.target.value)}
                placeholder="Ex.: Varanda gourmet, piscina, andar alto, próximo ao metrô"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 pb-2 mb-3 border-b border-slate-100 dark:border-slate-800">
            03. Qualificação e acompanhamento
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-temperature">
                Temperatura
              </label>
              <select
                id="lead-temperature"
                value={values.temperature}
                onChange={(e) => setField('temperature', e.target.value as LeadTemperature)}
                className={INPUT_CLASS}
              >
                {TEMPERATURES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-source">
                Origem
              </label>
              <select
                id="lead-source"
                value={values.source}
                onChange={(e) => setField('source', e.target.value as LeadSource)}
                className={INPUT_CLASS}
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-stage">
                Etapa do funil
              </label>
              <select
                id="lead-stage"
                value={values.stage}
                onChange={(e) => setField('stage', e.target.value)}
                className={INPUT_CLASS}
              >
                {stages.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-assigned">
                Responsável
              </label>
              <input
                id="lead-assigned"
                type="text"
                value={values.assignedTo}
                onChange={(e) => setField('assignedTo', e.target.value)}
                placeholder="Nome do corretor"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="lead-followup">
                Próximo acompanhamento
              </label>
              <input
                id="lead-followup"
                type="date"
                value={values.nextFollowUpAt}
                onChange={(e) => setField('nextFollowUpAt', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className={LABEL_CLASS} htmlFor="lead-notes">
                Observações
              </label>
              <textarea
                id="lead-notes"
                rows={3}
                value={values.notes}
                onChange={(e) => setField('notes', e.target.value)}
                placeholder="Preferências de horário, forma de pagamento, imóvel visitado..."
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{ backgroundColor: 'var(--sarmento-accent)' }}
            className="px-5 py-2 text-sm font-medium rounded-lg text-white hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap"
          >
            {saving ? 'Salvando...' : editingLead ? 'Salvar alterações' : 'Cadastrar lead'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
