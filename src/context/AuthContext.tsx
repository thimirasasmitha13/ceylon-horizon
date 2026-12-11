import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  OWNER_ADMIN_EMAIL,
} from '../firebase';

export interface AdminProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'super_admin' | 'manager';
  status: 'active' | 'revoked';
}

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  adminProfile: AdminProfile | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue>({
  authReady: false,
  user: null,
  adminProfile: null,
  isAdmin: false,
  isSuperAdmin: false,
  signingIn: false,
  authError: null,
  signInWithGoogle: async () => {},
  signOutAdmin: async () => {},
  getIdToken: async () => null,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const inFlightVerifyRef = useCallback((() => {
    const map = new Map<string, Promise<void>>();
    return () => map;
  })(), []);

  const verifyAdminRecord = useCallback(
    async (currentUser: User | null) => {
      if (!currentUser) {
        setAdminProfile(null);
        return;
      }

      if (!currentUser.emailVerified || !currentUser.email) {
        setAdminProfile(null);
        return;
      }

      const activeMap = inFlightVerifyRef();
      const existingPromise = activeMap.get(currentUser.uid);
      if (existingPromise) {
        return existingPromise;
      }

      const task = (async () => {
        await currentUser.getIdToken();
        const adminRef = doc(db, 'admins', currentUser.uid);
        let snap;
        try {
          snap = await getDoc(adminRef);
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.GET,
            `admins/${currentUser.uid}`,
          );
        }

        if (snap.exists()) {
          const data = snap.data() as Partial<AdminProfile>;
          if (data.status === 'active') {
            setAdminProfile({
              uid: currentUser.uid,
              email: data.email || currentUser.email!,
              displayName:
                data.displayName || currentUser.displayName || 'Administrator',
              role: data.role === 'super_admin' ? 'super_admin' : 'manager',
              status: 'active',
            });
            return;
          }
          setAdminProfile(null);
          return;
        }

        // Bootstrap the designated owner as super_admin on first verified sign-in
        if (currentUser.email!.toLowerCase() === OWNER_ADMIN_EMAIL) {
          const rawName = (currentUser.displayName || '').trim().slice(0, 100);
          const safeDisplayName =
            rawName.length >= 2 ? rawName : 'Ceylon Horizon Owner';
          const bootstrapPayload = {
            uid: currentUser.uid,
            email: currentUser.email!.slice(0, 160),
            displayName: safeDisplayName,
            role: 'super_admin' as const,
            status: 'active' as const,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          try {
            await setDoc(adminRef, bootstrapPayload);
          } catch (err) {
            // If a parallel tab created the doc milliseconds earlier, verify via read
            const retrySnap = await getDoc(adminRef).catch(() => null);
            if (retrySnap?.exists()) {
              const existing = retrySnap.data() as Partial<AdminProfile>;
              if (existing.status === 'active') {
                setAdminProfile({
                  uid: currentUser.uid,
                  email: existing.email || bootstrapPayload.email,
                  displayName:
                    existing.displayName || bootstrapPayload.displayName,
                  role:
                    existing.role === 'super_admin'
                      ? 'super_admin'
                      : 'manager',
                  status: 'active',
                });
                return;
              }
            }
            handleFirestoreError(
              err,
              OperationType.CREATE,
              `admins/${currentUser.uid}`,
            );
          }
          setAdminProfile({
            uid: currentUser.uid,
            email: bootstrapPayload.email,
            displayName: bootstrapPayload.displayName,
            role: 'super_admin',
            status: 'active',
          });
          return;
        }

        setAdminProfile(null);
      })();

      activeMap.set(currentUser.uid, task);
      try {
        await task;
      } finally {
        activeMap.delete(currentUser.uid);
      }
    },
    [inFlightVerifyRef],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      try {
        await verifyAdminRecord(nextUser);
        setAuthError(null);
      } catch (err) {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Unable to verify admin privileges.',
        );
        setAdminProfile(null);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [verifyAdminRecord]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      await verifyAdminRecord(cred.user);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google authentication failed.',
      );
    } finally {
      setSigningIn(false);
    }
  }, [verifyAdminRecord]);

  const signOutAdmin = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setAdminProfile(null);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      adminProfile &&
      adminProfile.status === 'active',
  );
  const isSuperAdmin = Boolean(isAdmin && adminProfile?.role === 'super_admin');

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        adminProfile,
        isAdmin,
        isSuperAdmin,
        signingIn,
        authError,
        signInWithGoogle,
        signOutAdmin,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
