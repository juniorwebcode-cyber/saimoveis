import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getEffectiveTaskStatus, isDateOverdue, isDateToday, toDate } from '../lib/formatters';
import { ensureUserWorkspace, updateBrokerSettings } from '../services/crmService';
import {
  ADMIN_EMAIL,
  DEFAULT_PIPELINE_STAGES,
  type Lead,
  type LeadHistory,
  type PipelineStage,
  type Task,
  type UserProfile,
  type UserSettings,
} from '../types/crm';
import { useAuth } from './AuthContext';

interface CRMContextValue {
  profile: UserProfile | null;
  settings: UserSettings;
  stages: PipelineStage[];
  leads: Lead[];
  tasks: Task[];
  history: LeadHistory[];
  stageMap: Map<string, string>;
  stageColorMap: Map<string, string>;
  attentionLeads: Lead[];
  overdueTasks: Task[];
  todayTasks: Task[];
  loading: boolean;
  workspaceError: string | null;
  isAdmin: boolean;
  toggleTheme: () => Promise<void>;
  applyThemeLocal: (theme: 'light' | 'dark') => void;
}

const DEFAULT_SETTINGS: UserSettings = {
  userId: '',
  theme: 'light',
  accentColor: '#1D4ED8',
  brokerTitle: 'Corretor de Imóveis',
  defaultFollowUpDays: 2,
  overdueAlerts: true,
};

const CRMContext = createContext<CRMContextValue | null>(null);

function applyThemeToDOM(theme: 'light' | 'dark', accentColor: string) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.style.setProperty('--sarmento-accent', accentColor || '#1D4ED8');
  try {
    localStorage.setItem('sarmento_theme', theme);
  } catch {
    // ignore storage errors
  }
}

export function CRMProvider({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  const uid = user?.uid ?? null;
  const emailVerified = Boolean(user?.emailVerified);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings>(() => {
    let savedTheme: 'light' | 'dark' = 'light';
    try {
      if (localStorage.getItem('sarmento_theme') === 'dark') savedTheme = 'dark';
    } catch {
      // ignore
    }
    return { ...DEFAULT_SETTINGS, theme: savedTheme };
  });
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [history, setHistory] = useState<LeadHistory[]>([]);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [loading, setLoading] = useState(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const initializedUidRef = useRef<string | null>(null);

  const isAdmin = Boolean(
    emailVerified &&
      ((user?.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) || isAdminDoc)
  );

  useEffect(() => {
    applyThemeToDOM(settings.theme, settings.accentColor);
  }, [settings.theme, settings.accentColor]);

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      initializedUidRef.current = null;
      setProfile(null);
      setStages([]);
      setLeads([]);
      setTasks([]);
      setHistory([]);
      setIsAdminDoc(false);
      setWorkspaceError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setWorkspaceError(null);

    if (emailVerified && initializedUidRef.current !== uid && user) {
      initializedUidRef.current = uid;
      void ensureUserWorkspace(user).catch((err) => {
        console.error('Erro ao inicializar workspace:', err);
        setWorkspaceError('Não foi possível preparar os dados iniciais do seu workspace.');
      });
    }

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'admins', uid),
        (snap) => {
          setIsAdminDoc(snap.exists());
        },
        () => {
          setIsAdminDoc(false);
        }
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            setProfile({
              id: d.id,
              name: d.name || '',
              email: d.email || '',
              phone: d.phone || '',
              photoURL: d.photoURL || '',
              createdAt: toDate(d.createdAt),
              updatedAt: toDate(d.updatedAt),
            });
          } else if (user) {
            setProfile({
              id: uid,
              name: user.displayName || user.email?.split('@')[0] || 'Corretor',
              email: user.email || '',
              phone: user.phoneNumber || '',
              photoURL: user.photoURL || '',
            });
          }
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.GET, `users/${uid}`);
          } catch {
            setWorkspaceError('Permissão negada ao carregar perfil.');
          }
        }
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'settings', uid),
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            setSettings({
              userId: d.userId,
              theme: d.theme === 'dark' ? 'dark' : 'light',
              accentColor: d.accentColor || '#1D4ED8',
              brokerTitle: d.brokerTitle || 'Corretor de Imóveis',
              defaultFollowUpDays:
                typeof d.defaultFollowUpDays === 'number' ? d.defaultFollowUpDays : 2,
              overdueAlerts: typeof d.overdueAlerts === 'boolean' ? d.overdueAlerts : true,
              updatedAt: toDate(d.updatedAt),
            });
          }
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.GET, `settings/${uid}`);
          } catch {
            // keep local defaults
          }
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'pipeline_stages'), where('userId', '==', uid), limit(30)),
        (snap) => {
          const items: PipelineStage[] = snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: d.id,
                userId: d.userId,
                key: d.key,
                name: d.name,
                color: d.color,
                position: typeof d.position === 'number' ? d.position : 0,
                createdAt: toDate(d.createdAt),
                updatedAt: toDate(d.updatedAt),
              };
            })
            .sort((a, b) => a.position - b.position);
          setStages(items);
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'pipeline_stages');
          } catch {
            setWorkspaceError('Erro ao carregar etapas do funil.');
          }
        }
      )
    );

    let leadsReady = false;
    let tasksReady = false;
    const markReady = () => {
      if (leadsReady && tasksReady) setLoading(false);
    };

    unsubs.push(
      onSnapshot(
        query(collection(db, 'leads'), where('userId', '==', uid), limit(500)),
        (snap) => {
          const items: Lead[] = snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: d.id,
                userId: d.userId,
                name: d.name || '',
                phone: d.phone || '',
                whatsapp: d.whatsapp || '',
                email: d.email || '',
                city: d.city || '',
                neighborhood: d.neighborhood || '',
                propertyType: d.propertyType || 'Apartamento',
                purpose: d.purpose || 'Compra',
                desiredRegion: d.desiredRegion || '',
                minPrice: Number(d.minPrice || 0),
                maxPrice: Number(d.maxPrice || 0),
                bedrooms: Number(d.bedrooms || 0),
                parkingSpaces: Number(d.parkingSpaces || 0),
                features: d.features || '',
                temperature: d.temperature || 'Morno',
                source: d.source || 'Outros',
                stage: d.stage || 'NOVO_LEAD',
                assignedTo: d.assignedTo || '',
                notes: d.notes || '',
                nextFollowUpAt: d.nextFollowUpAt || '',
                lastContactAt: d.lastContactAt || '',
                createdAt: toDate(d.createdAt),
                updatedAt: toDate(d.updatedAt),
              };
            })
            .sort(
              (a, b) =>
                (b.updatedAt?.getTime() || b.createdAt?.getTime() || 0) -
                (a.updatedAt?.getTime() || a.createdAt?.getTime() || 0)
            );
          setLeads(items);
          leadsReady = true;
          markReady();
        },
        (error) => {
          leadsReady = true;
          markReady();
          try {
            handleFirestoreError(error, OperationType.LIST, 'leads');
          } catch {
            setWorkspaceError('Erro ao carregar leads do banco de dados.');
          }
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'tasks'), where('userId', '==', uid), limit(500)),
        (snap) => {
          const items: Task[] = snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: d.id,
                userId: d.userId,
                leadId: d.leadId || '',
                leadName: d.leadName || '',
                title: d.title || '',
                description: d.description || '',
                dueDate: d.dueDate || '',
                dueTime: d.dueTime || '',
                priority: d.priority || 'Média',
                status: d.status || 'Pendente',
                completedAt: d.completedAt || '',
                createdAt: toDate(d.createdAt),
                updatedAt: toDate(d.updatedAt),
              };
            })
            .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
          setTasks(items);
          tasksReady = true;
          markReady();
        },
        (error) => {
          tasksReady = true;
          markReady();
          try {
            handleFirestoreError(error, OperationType.LIST, 'tasks');
          } catch {
            setWorkspaceError('Erro ao carregar tarefas.');
          }
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'lead_history'), where('userId', '==', uid), limit(400)),
        (snap) => {
          const items: LeadHistory[] = snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: d.id,
                userId: d.userId,
                leadId: d.leadId || '',
                leadName: d.leadName || '',
                action: d.action || 'OBSERVACAO',
                description: d.description || '',
                previousStage: d.previousStage || '',
                newStage: d.newStage || '',
                createdAt: toDate(d.createdAt),
              };
            })
            .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
          setHistory(items);
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'lead_history');
          } catch {
            // keep existing history state
          }
        }
      )
    );

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [authReady, uid, emailVerified, user]);

  const effectiveStages: PipelineStage[] = useMemo(() => {
    if (stages.length > 0) return stages;
    return DEFAULT_PIPELINE_STAGES.map((s) => ({
      id: `fallback_${s.key}`,
      userId: uid || '',
      ...s,
    }));
  }, [stages, uid]);

  const stageMap = useMemo(
    () => new Map(effectiveStages.map((s) => [s.key, s.name])),
    [effectiveStages]
  );

  const stageColorMap = useMemo(
    () => new Map(effectiveStages.map((s) => [s.key, s.color])),
    [effectiveStages]
  );

  const overdueTasks = useMemo(
    () => tasks.filter((t) => getEffectiveTaskStatus(t) === 'Atrasada'),
    [tasks]
  );

  const todayTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'Concluída' && isDateToday(t.dueDate)),
    [tasks]
  );

  const attentionLeads = useMemo(() => {
    return leads
      .filter((lead) => {
        if (lead.stage === 'VENDA_FECHADA' || lead.stage === 'PERDIDO') return false;
        if (!lead.nextFollowUpAt) return lead.temperature === 'Quente';
        return isDateOverdue(lead.nextFollowUpAt) || isDateToday(lead.nextFollowUpAt);
      })
      .sort((a, b) => {
        const aOver = isDateOverdue(a.nextFollowUpAt) ? 0 : isDateToday(a.nextFollowUpAt) ? 1 : 2;
        const bOver = isDateOverdue(b.nextFollowUpAt) ? 0 : isDateToday(b.nextFollowUpAt) ? 1 : 2;
        if (aOver !== bOver) return aOver - bOver;
        return (a.nextFollowUpAt || '9999').localeCompare(b.nextFollowUpAt || '9999');
      });
  }, [leads]);

  const applyThemeLocal = (theme: 'light' | 'dark') => {
    setSettings((prev) => ({ ...prev, theme }));
    applyThemeToDOM(theme, settings.accentColor);
  };

  const toggleTheme = async () => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    applyThemeLocal(nextTheme);
    if (uid && emailVerified) {
      await updateBrokerSettings(uid, {
        ...settings,
        theme: nextTheme,
      });
    }
  };

  return (
    <CRMContext.Provider
      value={{
        profile,
        settings,
        stages: effectiveStages,
        leads,
        tasks,
        history,
        stageMap,
        stageColorMap,
        attentionLeads,
        overdueTasks,
        todayTasks,
        loading,
        workspaceError,
        isAdmin,
        toggleTheme,
        applyThemeLocal,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
}

export function useCRM() {
  const ctx = useContext(CRMContext);
  if (!ctx) {
    throw new Error('useCRM must be used within CRMProvider');
  }
  return ctx;
}
