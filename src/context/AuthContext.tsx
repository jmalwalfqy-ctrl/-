import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  OWNER_EMAIL,
  PLATFORM_OWNER_RECIPIENT_ID,
  testFirestoreConnection,
} from '@/src/lib/firebase';
import { createNotification } from '@/src/services/firestoreService';
import type {
  CartItemRecord,
  FavoriteItemRecord,
  UserProfile,
  UserRole,
} from '@/src/types/marketplace';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isOwner: boolean;
  isMerchant: boolean;
  isBuyer: boolean;
  isSuspended: boolean;
  cartItems: CartItemRecord[];
  cartCount: number;
  favorites: FavoriteItemRecord[];
  favoriteIds: Set<string>;
  unreadNotifications: number;
  connectionOk: boolean;
  signInWithGoogle: (preferredRole?: 'buyer' | 'merchant') => Promise<UserProfile>;
  registerWithEmail: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: 'buyer' | 'merchant';
  }) => Promise<UserProfile>;
  loginWithEmail: (email: string, password: string) => Promise<UserProfile>;
  requestPasswordReset: (email: string) => Promise<void>;
  updateOwnProfile: (updates: {
    name: string;
    phone?: string;
    preferredLanguage?: 'ar' | 'en';
    preferredTheme?: 'light' | 'dark';
  }) => Promise<void>;
  changeOwnPassword: (newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isVerifiedOwnerUser(user: User): boolean {
  return user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase() && user.emailVerified;
}

async function ensureUserProfile(
  user: User,
  desiredRole?: 'buyer' | 'merchant',
  overrideName?: string,
  overridePhone?: string
): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const existing = await getDoc(userRef);
  const verifiedOwner = isVerifiedOwnerUser(user);

  if (existing.exists()) {
    const data = existing.data() as UserProfile;
    // Promote verified owner email to trusted admin marker if not yet stored
    if (verifiedOwner && data.role !== 'owner') {
      await setDoc(doc(db, 'admins', user.uid), {
        uid: user.uid,
        email: user.email ?? OWNER_EMAIL,
        createdAt: serverTimestamp(),
      });
      await updateDoc(userRef, {
        role: 'owner',
        updatedAt: serverTimestamp(),
      });
      const updated = await getDoc(userRef);
      return updated.data() as UserProfile;
    }
    return data;
  }

  // Strictly prevent any self-assigned 'owner' role during registration!
  const safeRole: UserRole = verifiedOwner ? 'owner' : desiredRole ?? 'buyer';

  if (verifiedOwner) {
    await setDoc(doc(db, 'admins', user.uid), {
      uid: user.uid,
      email: user.email ?? OWNER_EMAIL,
      createdAt: serverTimestamp(),
    });
  }

  const profilePayload = {
    uid: user.uid,
    name: (overrideName || user.displayName || user.email?.split('@')[0] || 'مستخدم').slice(0, 100),
    email: (user.email ?? '').slice(0, 160),
    phone: (overridePhone ?? '').slice(0, 32),
    role: safeRole,
    status: 'active' as const,
    preferredLanguage: 'ar' as const,
    preferredTheme: 'light' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(userRef, profilePayload);

  if (safeRole === 'merchant') {
    await createNotification({
      recipientId: PLATFORM_OWNER_RECIPIENT_ID,
      recipientRole: 'owner',
      type: 'new_merchant',
      title: `تاجر جديد: ${profilePayload.name}`,
      body: `قام ${profilePayload.email} بإنشاء حساب تاجر جديد على المنصة.`,
      targetView: 'owner:merchants',
      relatedId: user.uid,
    }).catch(() => {});
  }

  const created = await getDoc(userRef);
  return created.data() as UserProfile;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [connectionOk, setConnectionOk] = useState(true);

  const [cartItems, setCartItems] = useState<CartItemRecord[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItemRecord[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    testFirestoreConnection().then(setConnectionOk).catch(() => setConnectionOk(false));
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setCartItems([]);
        setFavorites([]);
        setUnreadNotifications(0);
        setAuthReady(true);
        return;
      }
      try {
        const p = await ensureUserProfile(user);
        setProfile(p);
      } catch (err) {
        console.error('Failed to load user profile:', err);
        setProfile(null);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const uid = firebaseUser?.uid;
  const isOwner = Boolean(profile?.role === 'owner' || (firebaseUser && isVerifiedOwnerUser(firebaseUser)));

  // Live Cart Listener
  useEffect(() => {
    if (!authReady || !uid) {
      setCartItems([]);
      return;
    }
    const path = `users/${uid}/cart`;
    const q = query(collection(db, path), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setCartItems(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CartItemRecord, 'id'>) }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, uid]);

  // Live Favorites Listener
  useEffect(() => {
    if (!authReady || !uid) {
      setFavorites([]);
      return;
    }
    const path = `users/${uid}/favorites`;
    const q = query(collection(db, path), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setFavorites(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FavoriteItemRecord, 'id'>) }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, uid]);

  // Live Unread Notifications Counter
  useEffect(() => {
    if (!authReady || !uid) {
      setUnreadNotifications(0);
      return;
    }
    const path = 'notifications';
    const q = isOwner
      ? query(collection(db, path), where('isRead', '==', false), limit(50))
      : query(
          collection(db, path),
          where('recipientId', '==', uid),
          where('isRead', '==', false),
          limit(50)
        );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setUnreadNotifications(snap.size);
      },
      () => {
        setUnreadNotifications(0);
      }
    );
    return unsub;
  }, [authReady, uid, isOwner]);

  const signInWithGoogle = useCallback(async (preferredRole?: 'buyer' | 'merchant') => {
    const result = await signInWithPopup(auth, googleProvider);
    const p = await ensureUserProfile(result.user, preferredRole);
    setProfile(p);
    return p;
  }, []);

  const registerWithEmail = useCallback(
    async (input: {
      name: string;
      email: string;
      phone: string;
      password: string;
      role: 'buyer' | 'merchant';
    }) => {
      const result = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
      await updateProfile(result.user, { displayName: input.name.trim() });
      const p = await ensureUserProfile(
        result.user,
        input.role,
        input.name.trim(),
        input.phone.trim()
      );
      setProfile(p);
      return p;
    },
    []
  );

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    const p = await ensureUserProfile(result.user);
    setProfile(p);
    return p;
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const updateOwnProfile = useCallback(
    async (updates: {
      name: string;
      phone?: string;
      preferredLanguage?: 'ar' | 'en';
      preferredTheme?: 'light' | 'dark';
    }) => {
      if (!firebaseUser) throw new Error('NOT_AUTHENTICATED');
      const path = `users/${firebaseUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          name: updates.name.trim().slice(0, 100),
          ...(updates.phone !== undefined ? { phone: updates.phone.trim().slice(0, 32) } : {}),
          ...(updates.preferredLanguage ? { preferredLanguage: updates.preferredLanguage } : {}),
          ...(updates.preferredTheme ? { preferredTheme: updates.preferredTheme } : {}),
          updatedAt: serverTimestamp(),
        });
        const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [firebaseUser]
  );

  const changeOwnPassword = useCallback(
    async (newPassword: string) => {
      if (!firebaseUser) throw new Error('NOT_AUTHENTICATED');
      await updatePassword(firebaseUser, newPassword);
    },
    [firebaseUser]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) return;
    const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (snap.exists()) {
      setProfile(snap.data() as UserProfile);
    }
  }, [firebaseUser]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((f) => f.productId)),
    [favorites]
  );

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + (item.quantity || 0), 0),
    [cartItems]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      profile,
      authReady,
      isOwner,
      isMerchant: Boolean(profile?.role === 'merchant'),
      isBuyer: Boolean(profile?.role === 'buyer'),
      isSuspended: Boolean(profile?.status === 'suspended'),
      cartItems,
      cartCount,
      favorites,
      favoriteIds,
      unreadNotifications,
      connectionOk,
      signInWithGoogle,
      registerWithEmail,
      loginWithEmail,
      requestPasswordReset,
      updateOwnProfile,
      changeOwnPassword,
      logout,
      refreshProfile,
    }),
    [
      firebaseUser,
      profile,
      authReady,
      isOwner,
      cartItems,
      cartCount,
      favorites,
      favoriteIds,
      unreadNotifications,
      connectionOk,
      signInWithGoogle,
      registerWithEmail,
      loginWithEmail,
      requestPasswordReset,
      updateOwnProfile,
      changeOwnPassword,
      logout,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
