import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateSafeId, slugifyStageKey } from '../lib/formatters';
import { clampNum, clampStr, sanitizeHexColor, sanitizeLeadPayload, sanitizeTaskPayload } from '../lib/validation';
import {
  DEFAULT_PIPELINE_STAGES,
  MAX_LENGTHS,
  type HistoryAction,
  type Lead,
  type LeadFormValues,
  type PipelineStage,
  type Task,
  type TaskFormValues,
  type TaskStatus,
  type UserProfile,
  type UserSettings,
} from '../types/crm';

export async function ensureUserWorkspace(user: User): Promise<void> {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  const settingsRef = doc(db, 'settings', uid);

  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        id: uid,
        name: clampStr(user.displayName || user.email?.split('@')[0] || 'Corretor', MAX_LENGTHS.userName),
        email: clampStr(user.email || '', MAX_LENGTHS.email),
        phone: clampStr(user.phoneNumber || '', MAX_LENGTHS.phone),
        photoURL: clampStr(user.photoURL || '', MAX_LENGTHS.photoURL),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  try {
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      await setDoc(settingsRef, {
        userId: uid,
        theme: 'light',
        accentColor: '#1D4ED8',
        brokerTitle: 'Corretor de Imóveis',
        defaultFollowUpDays: 2,
        overdueAlerts: true,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `settings/${uid}`);
  }

  try {
    const stagesQuery = query(
      collection(db, 'pipeline_stages'),
      where('userId', '==', uid),
      limit(1)
    );
    const stagesSnap = await getDocs(stagesQuery);
    if (stagesSnap.empty) {
      const batch = writeBatch(db);
      for (const stage of DEFAULT_PIPELINE_STAGES) {
        const stageId = `${uid}_stage_${stage.key}`;
        batch.set(doc(db, 'pipeline_stages', stageId), {
          id: stageId,
          userId: uid,
          key: stage.key,
          name: stage.name,
          color: stage.color,
          position: stage.position,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'pipeline_stages');
  }
}

export async function updateBrokerProfile(
  uid: string,
  payload: Pick<UserProfile, 'name' | 'email' | 'phone' | 'photoURL'>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: clampStr(payload.name, MAX_LENGTHS.userName),
      email: clampStr(payload.email, MAX_LENGTHS.email),
      phone: clampStr(payload.phone, MAX_LENGTHS.phone),
      photoURL: clampStr(payload.photoURL, MAX_LENGTHS.photoURL),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBrokerSettings(
  uid: string,
  payload: Pick<
    UserSettings,
    'theme' | 'accentColor' | 'brokerTitle' | 'defaultFollowUpDays' | 'overdueAlerts'
  >
): Promise<void> {
  const path = `settings/${uid}`;
  try {
    await updateDoc(doc(db, 'settings', uid), {
      theme: payload.theme === 'dark' ? 'dark' : 'light',
      accentColor: sanitizeHexColor(payload.accentColor),
      brokerTitle: clampStr(payload.brokerTitle, MAX_LENGTHS.brokerTitle),
      defaultFollowUpDays: Math.round(clampNum(payload.defaultFollowUpDays, 0, 365)),
      overdueAlerts: Boolean(payload.overdueAlerts),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePipelineStage(
  stage: PipelineStage,
  changes: { name?: string; color?: string; position?: number }
): Promise<void> {
  const path = `pipeline_stages/${stage.id}`;
  try {
    await updateDoc(doc(db, 'pipeline_stages', stage.id), {
      name: clampStr(changes.name ?? stage.name, MAX_LENGTHS.stageName) || stage.name,
      color: sanitizeHexColor(changes.color ?? stage.color, stage.color),
      position: Math.round(clampNum(changes.position ?? stage.position, 0, 100)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createPipelineStage(
  uid: string,
  name: string,
  color: string,
  position: number
): Promise<void> {
  const key = `${slugifyStageKey(name)}_${Date.now().toString().slice(-3)}`;
  const stageId = generateSafeId('stage');
  const path = `pipeline_stages/${stageId}`;
  try {
    await setDoc(doc(db, 'pipeline_stages', stageId), {
      id: stageId,
      userId: uid,
      key,
      name: clampStr(name, MAX_LENGTHS.stageName),
      color: sanitizeHexColor(color),
      position: Math.round(clampNum(position, 0, 100)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePipelineStage(stageId: string): Promise<void> {
  const path = `pipeline_stages/${stageId}`;
  try {
    await deleteDoc(doc(db, 'pipeline_stages', stageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createLead(
  uid: string,
  rawValues: LeadFormValues,
  stageLabel: string
): Promise<string> {
  const values = sanitizeLeadPayload(rawValues);
  const leadId = generateSafeId('lead');
  const historyId = generateSafeId('hist');
  const nowIso = new Date().toISOString();

  const batch = writeBatch(db);
  batch.set(doc(db, 'leads', leadId), {
    id: leadId,
    userId: uid,
    ...values,
    lastContactAt: nowIso,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'lead_history', historyId), {
    id: historyId,
    userId: uid,
    leadId,
    leadName: values.name,
    action: 'CADASTRO' as HistoryAction,
    description: clampStr(
      `Lead cadastrado na etapa "${stageLabel}" via ${values.source}.`,
      MAX_LENGTHS.historyDescription
    ),
    previousStage: '',
    newStage: values.stage,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `leads/${leadId}`);
  }
}

export async function updateLead(
  uid: string,
  previousLead: Lead,
  rawValues: LeadFormValues,
  stageMap: Map<string, string>
): Promise<void> {
  const values = sanitizeLeadPayload(rawValues);
  const batch = writeBatch(db);
  const stageChanged = previousLead.stage !== values.stage;

  batch.update(doc(db, 'leads', previousLead.id), {
    ...values,
    lastContactAt: stageChanged ? new Date().toISOString() : previousLead.lastContactAt,
    updatedAt: serverTimestamp(),
  });

  const historyId = generateSafeId('hist');
  const prevName = stageMap.get(previousLead.stage) || previousLead.stage;
  const nextName = stageMap.get(values.stage) || values.stage;
  batch.set(doc(db, 'lead_history', historyId), {
    id: historyId,
    userId: uid,
    leadId: previousLead.id,
    leadName: values.name,
    action: (stageChanged ? 'ETAPA' : 'EDICAO') as HistoryAction,
    description: clampStr(
      stageChanged
        ? `Etapa alterada de "${prevName}" para "${nextName}".`
        : 'Dados cadastrais e preferências do lead atualizados.',
      MAX_LENGTHS.historyDescription
    ),
    previousStage: stageChanged ? previousLead.stage : '',
    newStage: stageChanged ? values.stage : '',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leads/${previousLead.id}`);
  }
}

export async function moveLeadStage(
  uid: string,
  lead: Lead,
  newStageKey: string,
  stageMap: Map<string, string>
): Promise<void> {
  if (lead.stage === newStageKey) return;
  const historyId = generateSafeId('hist');
  const previousLabel = stageMap.get(lead.stage) || lead.stage;
  const newLabel = stageMap.get(newStageKey) || newStageKey;

  const batch = writeBatch(db);
  batch.update(doc(db, 'leads', lead.id), {
    stage: newStageKey,
    lastContactAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'lead_history', historyId), {
    id: historyId,
    userId: uid,
    leadId: lead.id,
    leadName: lead.name,
    action: 'ETAPA' as HistoryAction,
    description: clampStr(
      `Movido no funil de "${previousLabel}" para "${newLabel}".`,
      MAX_LENGTHS.historyDescription
    ),
    previousStage: lead.stage,
    newStage: newStageKey,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leads/${lead.id}`);
  }
}

export async function deleteLeadWithRelations(uid: string, leadId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'leads', leadId));

    const historySnap = await getDocs(
      query(
        collection(db, 'lead_history'),
        where('userId', '==', uid),
        where('leadId', '==', leadId),
        limit(200)
      )
    );
    historySnap.forEach((docSnap) => batch.delete(docSnap.ref));

    const tasksSnap = await getDocs(
      query(
        collection(db, 'tasks'),
        where('userId', '==', uid),
        where('leadId', '==', leadId),
        limit(200)
      )
    );
    tasksSnap.forEach((docSnap) => batch.delete(docSnap.ref));

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `leads/${leadId}`);
  }
}

export async function addLeadHistoryEntry(
  uid: string,
  lead: Lead,
  action: HistoryAction,
  description: string
): Promise<void> {
  const historyId = generateSafeId('hist');
  const cleanDesc = clampStr(description, MAX_LENGTHS.historyDescription);
  if (!cleanDesc) return;

  const batch = writeBatch(db);
  batch.set(doc(db, 'lead_history', historyId), {
    id: historyId,
    userId: uid,
    leadId: lead.id,
    leadName: clampStr(lead.name, MAX_LENGTHS.name),
    action,
    description: cleanDesc,
    previousStage: '',
    newStage: '',
    createdAt: serverTimestamp(),
  });

  if (action === 'CONTATO' || action === 'VISITA' || action === 'PROPOSTA') {
    batch.update(doc(db, 'leads', lead.id), {
      lastContactAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `lead_history/${historyId}`);
  }
}

export async function createTask(uid: string, rawValues: TaskFormValues): Promise<string> {
  const values = sanitizeTaskPayload(rawValues);
  const taskId = generateSafeId('task');
  const batch = writeBatch(db);

  batch.set(doc(db, 'tasks', taskId), {
    id: taskId,
    userId: uid,
    ...values,
    completedAt: values.status === 'Concluída' ? new Date().toISOString() : '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (values.leadId) {
    const historyId = generateSafeId('hist');
    batch.set(doc(db, 'lead_history', historyId), {
      id: historyId,
      userId: uid,
      leadId: values.leadId,
      leadName: values.leadName,
      action: 'TAREFA' as HistoryAction,
      description: clampStr(
        `Tarefa agendada: "${values.title}" para ${values.dueDate}${values.dueTime ? ` às ${values.dueTime}` : ''}.`,
        MAX_LENGTHS.historyDescription
      ),
      previousStage: '',
      newStage: '',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return taskId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tasks/${taskId}`);
  }
}

export async function updateTask(task: Task, rawValues: TaskFormValues): Promise<void> {
  const values = sanitizeTaskPayload(rawValues);
  const path = `tasks/${task.id}`;
  try {
    await updateDoc(doc(db, 'tasks', task.id), {
      ...values,
      completedAt:
        values.status === 'Concluída'
          ? task.completedAt || new Date().toISOString()
          : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleTaskStatus(
  uid: string,
  task: Task,
  nextStatus: TaskStatus
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'tasks', task.id), {
    status: nextStatus,
    completedAt: nextStatus === 'Concluída' ? new Date().toISOString() : '',
    updatedAt: serverTimestamp(),
  });

  if (nextStatus === 'Concluída' && task.leadId) {
    const historyId = generateSafeId('hist');
    batch.set(doc(db, 'lead_history', historyId), {
      id: historyId,
      userId: uid,
      leadId: task.leadId,
      leadName: task.leadName,
      action: 'TAREFA' as HistoryAction,
      description: clampStr(
        `Tarefa concluída: "${task.title}".`,
        MAX_LENGTHS.historyDescription
      ),
      previousStage: '',
      newStage: '',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
  }
}

export async function deleteTask(taskId: string): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function grantAdminAccess(target: {
  userId: string;
  email: string;
  name: string;
}): Promise<void> {
  const path = `admins/${target.userId}`;
  try {
    await setDoc(doc(db, 'admins', target.userId), {
      userId: clampStr(target.userId, MAX_LENGTHS.id),
      email: clampStr(target.email, MAX_LENGTHS.email),
      name: clampStr(target.name, MAX_LENGTHS.userName),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeAdminAccess(targetUserId: string): Promise<void> {
  const path = `admins/${targetUserId}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUserId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAdminOverview(): Promise<{
  users: UserProfile[];
  leads: Lead[];
  tasks: Task[];
  admins: Array<{ userId: string; email: string; name: string }>;
}> {
  try {
    const [usersSnap, leadsSnap, tasksSnap, adminsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(200))),
      getDocs(query(collection(db, 'leads'), limit(500))),
      getDocs(query(collection(db, 'tasks'), limit(500))),
      getDocs(query(collection(db, 'admins'), limit(50))),
    ]);

    const users: UserProfile[] = usersSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        name: data.name || '',
        email: data.email || '',
        phone: data.phone || '',
        photoURL: data.photoURL || '',
      };
    });

    const leads: Lead[] = leadsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        userId: data.userId || '',
        name: data.name || '',
        phone: data.phone || '',
        whatsapp: data.whatsapp || '',
        email: data.email || '',
        city: data.city || '',
        neighborhood: data.neighborhood || '',
        propertyType: data.propertyType || 'Apartamento',
        purpose: data.purpose || 'Compra',
        desiredRegion: data.desiredRegion || '',
        minPrice: Number(data.minPrice || 0),
        maxPrice: Number(data.maxPrice || 0),
        bedrooms: Number(data.bedrooms || 0),
        parkingSpaces: Number(data.parkingSpaces || 0),
        features: data.features || '',
        temperature: data.temperature || 'Morno',
        source: data.source || 'Outros',
        stage: data.stage || 'NOVO_LEAD',
        assignedTo: data.assignedTo || '',
        notes: data.notes || '',
        nextFollowUpAt: data.nextFollowUpAt || '',
        lastContactAt: data.lastContactAt || '',
      };
    });

    const tasks: Task[] = tasksSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        userId: data.userId || '',
        leadId: data.leadId || '',
        leadName: data.leadName || '',
        title: data.title || '',
        description: data.description || '',
        dueDate: data.dueDate || '',
        dueTime: data.dueTime || '',
        priority: data.priority || 'Média',
        status: data.status || 'Pendente',
        completedAt: data.completedAt || '',
      };
    });

    const admins = adminsSnap.docs.map((d) => {
      const data = d.data();
      return {
        userId: data.userId || d.id,
        email: data.email || '',
        name: data.name || '',
      };
    });

    return { users, leads, tasks, admins };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_overview');
  }
}
