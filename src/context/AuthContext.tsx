import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { getBrokerPrivate, getPlatformConfig } from '../lib/repository';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  ADMIN_BOOTSTRAP_UID,
  DEFAULT_PLATFORM_CONFIG,
  type BrokerPrivate,
  type PlatformConfig,
} from '../types/domain';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  broker: BrokerPrivate | null;
  brokerLoaded: boolean;
  platformConfig: PlatformConfig;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<User>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshBroker: () => Promise<void>;
  refreshPlatformConfig: () => Promise<void>;
  reloadUserSession: () => Promise<boolean>;
  resendVerificationEmail: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [broker, setBroker] = useState<BrokerPrivate | null>(null);
  const [brokerLoaded, setBrokerLoaded] = useState(false);
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>(DEFAULT_PLATFORM_CONFIG);

  const refreshPlatformConfig = useCallback(async () => {
    const cfg = await getPlatformConfig();
    setPlatformConfig(cfg);
  }, []);

  const loadUserContext = useCallback(async (u: User | null) => {
    if (!u) {
      setIsAdmin(false);
      setBroker(null);
      setBrokerLoaded(true);
      return;
    }
    try {
      const uidAdmin = u.uid === ADMIN_BOOTSTRAP_UID;
      const emailAdmin =
        u.emailVerified && u.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
      let dbAdmin = false;
      if (!uidAdmin && !emailAdmin) {
        try {
          const snap = await getDoc(doc(db, 'admins', u.uid));
          dbAdmin = snap.exists();
        } catch {
          dbAdmin = false;
        }
      }
      setIsAdmin(Boolean(uidAdmin || emailAdmin || dbAdmin));

      try {
        const b = await getBrokerPrivate(u.uid);
        setBroker(b);
      } catch {
        setBroker(null);
      }
    } finally {
      setBrokerLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshPlatformConfig();
  }, [refreshPlatformConfig]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setBrokerLoaded(false);
      await loadUserContext(u);
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserContext]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // non-fatal if verification email rate-limited or disabled
    }
    return cred.user;
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOut = useCallback(async () => {
    await fbSignOut(auth);
  }, []);

  const refreshBroker = useCallback(async () => {
    if (!user) return;
    const b = await getBrokerPrivate(user.uid);
    setBroker(b);
  }, [user]);

  const reloadUserSession = useCallback(async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    await current.reload();
    await current.getIdToken(true);
    setUser(auth.currentUser);
    await loadUserContext(auth.currentUser);
    return Boolean(auth.currentUser?.emailVerified);
  }, [loadUserContext]);

  const resendVerificationEmail = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    await sendEmailVerification(current);
  }, []);

  return (
    <AuthContext.Provider
      value={{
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
        signOut,
        refreshBroker,
        refreshPlatformConfig,
        reloadUserSession,
        resendVerificationEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
