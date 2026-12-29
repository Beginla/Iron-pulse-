import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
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
  testConnection,
} from '../firebase';
import { TODAY_STR } from '../data/seedData';
import type {
  AppNotification,
  AttendanceLog,
  AttendanceMethod,
  BillingCycle,
  DietPlan,
  Gym,
  Member,
  PaymentMethod,
  PaymentRecord,
  Product,
  Review,
  UserProfile,
  UserRole,
} from '../types';
import {
  addDaysFromUtcIso,
  addDaysIso,
  currentTimeLabel,
  generateCheckInCode,
  generateId,
  generateReceiptNumber,
  getUtcTodayIso,
  isValidUpiId,
  parseGymQrPayload,
  safeExternalUrl,
} from '../utils/format';
import {
  loadLocalProfileCacheSync,
  loadProfileFromStore,
  removeProfileFromStore,
  saveProfileToStore,
} from '../utils/profileStore';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface EnrollmentInput {
  gym: Gym;
  planId: string;
  slotId: string;
  method: PaymentMethod;
  customerName?: string;
  customerPhone?: string;
}

interface AppContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  portalRole: UserRole | null;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  signInWithGoogleAccount: (role: UserRole) => Promise<void>;
  signInLocalAccount: (role: UserRole, name: string, contact: string) => Promise<void>;
  logOut: () => Promise<void>;
  deleteAccount: () => Promise<{ ok: boolean; error?: string }>;
  updateUserProfile: (
    patch: Partial<Omit<UserProfile, 'uid' | 'email' | 'role'>>,
    options?: { toastMessage?: string },
  ) => Promise<void>;

  gyms: Gym[];
  activeOwnerGymId: string;
  setActiveOwnerGymId: (id: string) => void;
  activeOwnerGym: Gym | undefined;
  members: Member[];
  attendance: AttendanceLog[];
  payments: PaymentRecord[];
  dietPlans: DietPlan[];
  products: Product[];
  reviews: Review[];
  notifications: AppNotification[];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (text: string, tone?: 'success' | 'info' | 'error') => void;

  // Owner mutations
  saveGymProfile: (gym: Gym, isNew?: boolean) => Promise<void>;
  updateGymPaymentDetails: (gymId: string, details: { upiId?: string; paymentLink?: string }) => Promise<void>;
  rotateGymCheckInCode: (gymId: string) => Promise<string | null>;
  toggleMemberCheckIn: (memberId: string, method?: AttendanceMethod) => Promise<void>;
  addManualMember: (
    member: Omit<
      Member,
      'id' | 'ownerId' | 'membershipCode' | 'attendanceCount' | 'streakDays' | 'isCheckedIn' | 'lastCheckInAt'
    >,
  ) => Promise<void>;
  updateMemberDetails: (
    memberId: string,
    patch: Partial<
      Pick<
        Member,
        'name' | 'age' | 'photoUrl' | 'phone' | 'email' | 'planId' | 'planName' | 'planPrice' | 'slotId' | 'slotLabel' | 'startDate' | 'endDate' | 'status' | 'paymentStatus' | 'frozenAt' | 'freezeReason' | 'exitedAt' | 'exitReason'
      >
    >,
  ) => Promise<void>;
  deleteMember: (memberId: string) => Promise<void>;
  freezeMemberMembership: (memberId: string, reason?: string) => Promise<boolean>;
  unfreezeMemberMembership: (memberId: string) => Promise<boolean>;
  exitMemberGym: (memberId: string, reason?: string) => Promise<boolean>;
  recordOwnerPayment: (paymentId: string) => Promise<void>;
  sendFeeReminder: (
    member: Member,
    options?: { amountDue?: number; upiId?: string; paymentLink?: string; note?: string },
  ) => Promise<void>;
  saveDietPlan: (plan: Omit<DietPlan, 'id' | 'ownerId'> & { id?: string }) => Promise<void>;
  deleteDietPlan: (planId: string) => Promise<void>;
  saveProduct: (product: Omit<Product, 'id' | 'ownerId'> & { id?: string }) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;

  // Customer mutations
  scanGymQrCheckIn: (rawPayload: string) => Promise<{ ok: boolean; message: string; status?: 'in' | 'out' }>;
  enrollMembership: (input: EnrollmentInput) => Promise<PaymentRecord>;
  submitMemberRenewalPayment: (memberId: string, method: PaymentMethod) => Promise<PaymentRecord | null>;
  switchMemberSlot: (memberId: string, slotId: string) => Promise<void>;
  addReview: (gymId: string, rating: number, comment: string) => Promise<void>;
  markNotificationRead: (notifId: string) => void;
  markAllNotificationsRead: () => void;
  customerMembership: Member | undefined;
}

const STORAGE_KEY = 'ironpulse_live_state_v2';
const PROFILE_STORAGE_KEY = 'ironpulse_profile_v2';

interface PersistedState {
  gyms: Gym[];
  members: Member[];
  attendance: AttendanceLog[];
  payments: PaymentRecord[];
  dietPlans: DietPlan[];
  products: Product[];
  reviews: Review[];
  notifications: AppNotification[];
  activeOwnerGymId: string;
}

function loadLocalState(): PersistedState {
  try {
    // Clean up old demo cache if present
    localStorage.removeItem('ironpulse_platform_state_v1');
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const loadedGyms = Array.isArray(parsed.gyms)
        ? parsed.gyms.map((g) => ({
            ...g,
            checkInCode: g.checkInCode || generateCheckInCode(),
            slots: Array.isArray(g.slots)
              ? g.slots.filter((s) => s.period === 'Morning' || s.period === 'Evening')
              : [],
          }))
        : [];
      return {
        gyms: loadedGyms,
        members: Array.isArray(parsed.members) ? parsed.members : [],
        attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
        payments: Array.isArray(parsed.payments) ? parsed.payments : [],
        dietPlans: Array.isArray(parsed.dietPlans) ? parsed.dietPlans : [],
        products: Array.isArray(parsed.products) ? parsed.products : [],
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        activeOwnerGymId: parsed.activeOwnerGymId || loadedGyms[0]?.id || '',
      };
    }
  } catch {
    // start empty
  }
  return {
    gyms: [],
    members: [],
    attendance: [],
    payments: [],
    dietPlans: [],
    products: [],
    reviews: [],
    notifications: [],
    activeOwnerGymId: '',
  };
}

function loadLocalProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserProfile;
      if (parsed?.uid && (parsed.role === 'owner' || parsed.role === 'customer')) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('maxfitness_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('maxfitness_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const initialState = useMemo(() => loadLocalState(), []);
  const [gyms, setGyms] = useState<Gym[]>(initialState.gyms);
  const [activeOwnerGymId, setActiveOwnerGymId] = useState<string>(initialState.activeOwnerGymId);
  const [members, setMembers] = useState<Member[]>(initialState.members);
  const [attendance, setAttendance] = useState<AttendanceLog[]>(initialState.attendance);
  const [payments, setPayments] = useState<PaymentRecord[]>(initialState.payments);
  const [dietPlans, setDietPlans] = useState<DietPlan[]>(initialState.dietPlans);
  const [products, setProducts] = useState<Product[]>(initialState.products);
  const [reviews, setReviews] = useState<Review[]>(initialState.reviews);
  const [notifications, setNotifications] = useState<AppNotification[]>(initialState.notifications);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(() => loadLocalProfile());
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const portalRole: UserRole | null = profile?.role ?? null;

  const notify = useCallback((text: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        gyms,
        members,
        attendance,
        payments,
        dietPlans,
        products,
        reviews,
        notifications,
        activeOwnerGymId,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      console.warn('Local storage quota exceeded; relying on cloud Firestore for persistence.');
    }
  }, [gyms, members, attendance, payments, dietPlans, products, reviews, notifications, activeOwnerGymId]);

  useEffect(() => {
    try {
      if (profile) {
        void saveProfileToStore(profile);
        if (!firebaseUser) {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
        }
      } else {
        localStorage.removeItem(PROFILE_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [profile, firebaseUser]);

  // Startup Firestore connectivity check
  useEffect(() => {
    void testConnection();
  }, []);

  // Load real published gyms and user-scoped records from Cloud Firestore
  const hydrateFromFirestore = useCallback(async (user: User | null) => {
    try {
      const gymsQ = query(collection(db, 'gyms'), where('published', '==', true), limit(30));
      const gymSnaps = await getDocs(gymsQ);
      const gymMap = new Map<string, Gym>();
      for (const d of gymSnaps.docs) {
        const g = d.data() as Gym;
        gymMap.set(g.id, {
          ...g,
          checkInCode: g.checkInCode || '',
          slots: Array.isArray(g.slots)
            ? g.slots.filter((s) => s.period === 'Morning' || s.period === 'Evening')
            : [],
        });
      }

      if (user) {
        try {
          const ownGymsQ = query(collection(db, 'gyms'), where('ownerId', '==', user.uid), limit(20));
          const ownGymSnaps = await getDocs(ownGymsQ);
          for (const d of ownGymSnaps.docs) {
            const g = d.data() as Gym;
            gymMap.set(g.id, {
              ...g,
              checkInCode: g.checkInCode || '',
              slots: Array.isArray(g.slots)
                ? g.slots.filter((s) => s.period === 'Morning' || s.period === 'Evening')
                : [],
            });
          }
        } catch {
          // Ignore if no owned gyms or permissions unavailable
        }

        // Load signed-in contact details & owner-only desk QR secret
        await Promise.all(
          Array.from(gymMap.values()).map(async (g) => {
            const isOwner = g.ownerId === user.uid;
            try {
              const contactSnap = await getDoc(doc(db, 'gyms', g.id, 'contact', 'details'));
              if (contactSnap.exists()) {
                const c = contactSnap.data() as Partial<Pick<Gym, 'phone' | 'trainerPhone' | 'upiId' | 'paymentLink'>>;
                gymMap.set(g.id, {
                  ...g,
                  phone: c.phone ?? g.phone ?? '',
                  trainerPhone: c.trainerPhone ?? g.trainerPhone ?? '',
                  upiId: c.upiId ?? g.upiId ?? '',
                  paymentLink: c.paymentLink ?? g.paymentLink ?? '',
                });
              }
            } catch {
              // Legacy gym doc without contact/details subdoc
            }
            if (isOwner) {
              try {
                const qrSnap = await getDoc(doc(db, 'gyms', g.id, 'private', 'checkin'));
                if (qrSnap.exists()) {
                  const current = gymMap.get(g.id) || g;
                  const code = qrSnap.data()?.code;
                  if (typeof code === 'string' && code.trim()) {
                    gymMap.set(g.id, { ...current, checkInCode: code.trim() });
                  }
                } else {
                  const current = gymMap.get(g.id) || g;
                  if (!current.checkInCode) {
                    gymMap.set(g.id, { ...current, checkInCode: generateCheckInCode() });
                  }
                }
              } catch {
                // Keep existing checkInCode if unavailable
              }
            }
          }),
        );
      }

      const cloudGyms = Array.from(gymMap.values());

      if (cloudGyms.length > 0) {
        setGyms((prev) => {
          const map = new Map<string, Gym>();
          for (const g of prev) map.set(g.id, g);
          for (const g of cloudGyms) map.set(g.id, g);
          return Array.from(map.values());
        });
      }

      if (!user) return;

      // For each gym owned by or relevant to this user, hydrate authorized subcollections
      const relevantGyms = cloudGyms.filter((g) => g.ownerId === user.uid);
      if (relevantGyms.length > 0) {
        setActiveOwnerGymId((prev) => prev || relevantGyms[0].id);
      }

      const todayUtc = getUtcTodayIso();
      for (const gym of cloudGyms) {
        const isOwner = gym.ownerId === user.uid;
        try {
          const membersQ = isOwner
            ? query(collection(db, 'gyms', gym.id, 'members'), where('ownerId', '==', user.uid), limit(100))
            : query(collection(db, 'gyms', gym.id, 'members'), where('userId', '==', user.uid), limit(10));
          const memberSnap = await getDocs(membersQ);
          const loadedMembers = memberSnap.docs.map((d) => d.data() as Member);

          const attQ = isOwner
            ? query(collection(db, 'gyms', gym.id, 'attendance'), where('ownerId', '==', user.uid), limit(100))
            : query(collection(db, 'gyms', gym.id, 'attendance'), where('memberUserId', '==', user.uid), limit(100));
          const attSnap = await getDocs(attQ);
          const loadedAtt = attSnap.docs.map((d) => d.data() as AttendanceLog);

          if (loadedMembers.length > 0) {
            const derivedMembers = isOwner
              ? loadedMembers
              : loadedMembers.map((m) => {
                  const myLogs = loadedAtt.filter((a) => a.memberId === m.id);
                  const openToday = myLogs.find(
                    (a) => (a.dateStr === todayUtc || a.dateStr === TODAY_STR) && a.status === 'in',
                  );
                  return {
                    ...m,
                    isCheckedIn: Boolean(openToday),
                    attendanceCount: Math.max(m.attendanceCount || 0, myLogs.length),
                  };
                });
            setMembers((prev) => {
              const map = new Map(prev.map((m) => [m.id, m]));
              for (const m of derivedMembers) map.set(m.id, m);
              return Array.from(map.values());
            });
          }

          if (loadedAtt.length > 0) {
            setAttendance((prev) => {
              const map = new Map(prev.map((a) => [a.id, a]));
              for (const a of loadedAtt) map.set(a.id, a);
              return Array.from(map.values());
            });
          }

          const payQ = isOwner
            ? query(collection(db, 'gyms', gym.id, 'payments'), where('ownerId', '==', user.uid), limit(100))
            : query(collection(db, 'gyms', gym.id, 'payments'), where('userId', '==', user.uid), limit(50));
          const paySnap = await getDocs(payQ);
          if (!paySnap.empty) {
            const loaded = paySnap.docs.map((d) => d.data() as PaymentRecord);
            setPayments((prev) => {
              const map = new Map(prev.map((p) => [p.id, p]));
              for (const p of loaded) map.set(p.id, p);
              return Array.from(map.values());
            });
          }

          const prodQ = isOwner
            ? query(collection(db, 'gyms', gym.id, 'products'), where('ownerId', '==', user.uid), limit(50))
            : query(collection(db, 'gyms', gym.id, 'products'), where('active', '==', true), limit(50));
          const prodSnap = await getDocs(prodQ);
          if (!prodSnap.empty) {
            const loaded = prodSnap.docs.map((d) => d.data() as Product);
            setProducts((prev) => {
              const map = new Map(prev.map((p) => [p.id, p]));
              for (const p of loaded) map.set(p.id, p);
              return Array.from(map.values());
            });
          }

          const revQ = query(collection(db, 'gyms', gym.id, 'reviews'), where('gymId', '==', gym.id), limit(50));
          const revSnap = await getDocs(revQ);
          if (!revSnap.empty) {
            const loaded = revSnap.docs.map((d) => d.data() as Review);
            setReviews((prev) => {
              const map = new Map(prev.map((r) => [r.id, r]));
              for (const r of loaded) map.set(r.id, r);
              return Array.from(map.values());
            });
          }

          if (isOwner) {
            const dietQ = query(collection(db, 'gyms', gym.id, 'dietPlans'), where('ownerId', '==', user.uid), limit(50));
            const dietSnap = await getDocs(dietQ);
            if (!dietSnap.empty) {
              const loaded = dietSnap.docs.map((d) => d.data() as DietPlan);
              setDietPlans((prev) => {
                const map = new Map(prev.map((d) => [d.id, d]));
                for (const d of loaded) map.set(d.id, d);
                return Array.from(map.values());
              });
            }
          } else {
            const myActiveMember = loadedMembers.find(
              (m) => m.id === user.uid && (m.status === 'active' || m.status === 'expiring'),
            );
            const [tierSnap, myDietSnap] = await Promise.all([
              myActiveMember
                ? getDocs(
                    query(
                      collection(db, 'gyms', gym.id, 'dietPlans'),
                      where('targetScope', '==', 'tier'),
                      where('tierName', '==', myActiveMember.planName),
                      limit(20),
                    ),
                  )
                : Promise.resolve({ docs: [] }),
              getDocs(
                query(
                  collection(db, 'gyms', gym.id, 'dietPlans'),
                  where('targetScope', '==', 'individual'),
                  where('memberUserId', '==', user.uid),
                  limit(20),
                ),
              ),
            ]);
            const loaded = [
              ...tierSnap.docs.map((d) => d.data() as DietPlan),
              ...myDietSnap.docs.map((d) => d.data() as DietPlan),
            ];
            if (loaded.length > 0) {
              setDietPlans((prev) => {
                const map = new Map(prev.map((d) => [d.id, d]));
                for (const d of loaded) map.set(d.id, d);
                return Array.from(map.values());
              });
            }
          }
        } catch {
          // Ignore subcollection permission warnings if not enrolled/owner
        }
      }

      // Hydrate notifications addressed to this user
      try {
        const notifQ = query(
          collection(db, 'notifications'),
          where('userId', '==', user.uid),
          limit(50),
        );
        const notifSnap = await getDocs(notifQ);
        if (!notifSnap.empty) {
          const loaded: AppNotification[] = notifSnap.docs.map((d) => {
            const n = d.data() as AppNotification;
            return {
              ...n,
              timeLabel: n.timeLabel || 'Recent',
            };
          });
          setNotifications((prev) => {
            const map = new Map(prev.map((n) => [n.id, n]));
            for (const n of loaded) map.set(n.id, n);
            return Array.from(map.values());
          });
        }
      } catch {
        // Ignore if unauthorized or empty
      }
    } catch {
      // Quietly continue if offline or empty
    }
  }, []);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const userRef = doc(db, 'users', user.uid);
          const [snap, cached] = await Promise.all([
            getDoc(userRef),
            loadProfileFromStore(user.uid),
          ]);
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            const resolvedPhoto = data.photoUrl || cached?.photoUrl || '';
            const mergedProfile: UserProfile = {
              uid: user.uid,
              displayName: data.displayName || cached?.displayName || user.displayName || 'Member',
              email: data.email || cached?.email || user.email || '',
              phone: data.phone || cached?.phone || '',
              role: data.role === 'owner' ? 'owner' : 'customer',
              activeGymId: data.activeGymId || cached?.activeGymId,
              photoUrl: resolvedPhoto,
              age: typeof data.age === 'number' ? data.age : cached?.age,
              heightCm: typeof data.heightCm === 'number' ? data.heightCm : cached?.heightCm,
              weightKg: typeof data.weightKg === 'number' ? data.weightKg : cached?.weightKg,
              fitnessGoal: data.fitnessGoal || cached?.fitnessGoal || '',
              preferredSlot:
                data.preferredSlot === 'Morning' || data.preferredSlot === 'Evening'
                  ? data.preferredSlot
                  : cached?.preferredSlot,
              emergencyContact: data.emergencyContact || cached?.emergencyContact || '',
            };
            setProfile(mergedProfile);
            void saveProfileToStore(mergedProfile);
            // Backfill photoUrl to Firestore if an earlier upload only made it to local cache
            if (user.emailVerified && !data.photoUrl && cached?.photoUrl) {
              void updateDoc(userRef, {
                photoUrl: cached.photoUrl,
                updatedAt: serverTimestamp(),
              }).catch(() => {
                // ignore offline backfill error
              });
            }
          }
          await hydrateFromFirestore(user);
        } catch (error) {
          console.warn('Profile bootstrap warning:', error);
        }
      } else {
        await hydrateFromFirestore(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [hydrateFromFirestore]);

  const signInWithGoogleAccount = useCallback(
    async (role: UserRole) => {
      try {
        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;
        const userRef = doc(db, 'users', user.uid);
        const [snap, cached] = await Promise.all([
          getDoc(userRef),
          loadProfileFromStore(user.uid),
        ]);
        let assignedRole: UserRole = role;
        let existingData: UserProfile | null = null;
        const googlePhoto =
          user.photoURL && user.photoURL.startsWith('https://') && user.photoURL.length <= 160000
            ? user.photoURL
            : '';
        if (!snap.exists()) {
          const initialPhoto = cached?.photoUrl || googlePhoto;
          await setDoc(userRef, {
            uid: user.uid,
            displayName: (cached?.displayName || user.displayName || user.email?.split('@')[0] || 'MAX FITNESS User').slice(0, 100),
            email: (user.email || '').slice(0, 160),
            ...(initialPhoto ? { photoUrl: initialPhoto } : {}),
            role,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          existingData = snap.data() as UserProfile;
          assignedRole = existingData.role === 'owner' ? 'owner' : 'customer';
          if (user.emailVerified && !existingData.photoUrl && cached?.photoUrl) {
            void updateDoc(userRef, {
              photoUrl: cached.photoUrl,
              updatedAt: serverTimestamp(),
            }).catch(() => {
              // ignore offline backfill error
            });
          }
        }
        const resolvedPhoto = existingData?.photoUrl || cached?.photoUrl || (!snap.exists() ? googlePhoto : '');
        const nextProfile: UserProfile = {
          uid: user.uid,
          displayName: existingData?.displayName || cached?.displayName || user.displayName || user.email?.split('@')[0] || 'MAX FITNESS User',
          email: existingData?.email || user.email || '',
          phone: existingData?.phone || cached?.phone || user.phoneNumber || '',
          role: assignedRole,
          activeGymId: existingData?.activeGymId || cached?.activeGymId,
          photoUrl: resolvedPhoto,
          age: typeof existingData?.age === 'number' ? existingData.age : cached?.age,
          heightCm: typeof existingData?.heightCm === 'number' ? existingData.heightCm : cached?.heightCm,
          weightKg: typeof existingData?.weightKg === 'number' ? existingData.weightKg : cached?.weightKg,
          fitnessGoal: existingData?.fitnessGoal || cached?.fitnessGoal || '',
          preferredSlot:
            existingData?.preferredSlot === 'Morning' || existingData?.preferredSlot === 'Evening'
              ? existingData.preferredSlot
              : cached?.preferredSlot,
          emergencyContact: existingData?.emergencyContact || cached?.emergencyContact || '',
        };
        setProfile(nextProfile);
        await saveProfileToStore(nextProfile);
        await hydrateFromFirestore(user);
        setAuthModalOpen(false);
        notify(`Signed in as ${assignedRole === 'owner' ? 'Gym Owner' : 'Customer'}.`);
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
        notify(msg, 'error');
      }
    },
    [hydrateFromFirestore, notify],
  );

  const signInLocalAccount = useCallback(
    async (role: UserRole, name: string, contact: string) => {
      const normalized = contact.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || role;
      const uid = `${role}-${normalized}`.slice(0, 48);
      const cached = (await loadProfileFromStore(uid)) || loadLocalProfileCacheSync()[uid];
      const existingMember = members.find((m) => m.userId === uid);
      const nextProfile: UserProfile = {
        ...cached,
        uid,
        displayName:
          name.trim() ||
          cached?.displayName ||
          existingMember?.name ||
          (contact.includes('@') ? contact.split('@')[0] : '') ||
          (role === 'owner' ? 'Gym Owner' : 'Member'),
        email: contact.includes('@') ? contact.trim() : cached?.email || `${normalized}@local.ironpulse`,
        phone: !contact.includes('@') ? contact.trim() : cached?.phone || existingMember?.phone || '',
        photoUrl: cached?.photoUrl !== undefined ? cached.photoUrl : existingMember?.photoUrl || '',
        age: cached?.age ?? existingMember?.age,
        role,
      };
      setProfile(nextProfile);
      await saveProfileToStore(nextProfile);
      setAuthModalOpen(false);
      notify(`Signed in as ${role === 'owner' ? 'Gym Owner' : 'Customer'}.`);
    },
    [members, notify],
  );

  const logOut = useCallback(async () => {
    // Always flush the current profile & avatar into durable storage before ending the session
    if (profile) {
      await saveProfileToStore(profile);
    }
    if (firebaseUser) {
      await signOut(auth);
    }
    setProfile(null);
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    notify('Signed out. Your profile and photo remain saved.', 'info');
  }, [firebaseUser, profile, notify]);

  const deleteAccount = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!profile) return { ok: false, error: 'No active account.' };
    const uid = firebaseUser?.uid || profile.uid;
    const isOwner = profile.role === 'owner';
    const ownedGymIds = new Set(gyms.filter((g) => g.ownerId === uid).map((g) => g.id));

    try {
      // 1. Delete cloud Firestore records for verified Firebase Auth accounts
      if (firebaseUser?.emailVerified) {
        if (isOwner) {
          for (const gymId of ownedGymIds) {
            try {
              const [prodSnap, dietSnap, memSnap] = await Promise.all([
                getDocs(query(collection(db, 'gyms', gymId, 'products'), where('ownerId', '==', uid), limit(100))),
                getDocs(query(collection(db, 'gyms', gymId, 'dietPlans'), where('ownerId', '==', uid), limit(100))),
                getDocs(query(collection(db, 'gyms', gymId, 'members'), where('ownerId', '==', uid), limit(100))),
              ]);
              await Promise.all([
                ...prodSnap.docs.map((d) => deleteDoc(d.ref)),
                ...dietSnap.docs.map((d) => deleteDoc(d.ref)),
                ...memSnap.docs.map((d) => deleteDoc(d.ref)),
              ]);
              await deleteDoc(doc(db, 'gyms', gymId));
            } catch {
              // Continue best-effort cleanup
            }
          }
        } else {
          for (const gym of gyms) {
            try {
              const [memSnap, revSnap] = await Promise.all([
                getDocs(query(collection(db, 'gyms', gym.id, 'members'), where('userId', '==', uid), limit(20))),
                getDocs(query(collection(db, 'gyms', gym.id, 'reviews'), where('userId', '==', uid), limit(50))),
              ]);
              const exitDate = getUtcTodayIso();
              await Promise.all([
                ...memSnap.docs
                  .filter((d) => d.data().status !== 'exited')
                  .map((d) =>
                    updateDoc(d.ref, {
                      status: 'exited',
                      isCheckedIn: false,
                      exitedAt: exitDate,
                      exitReason: 'Account deleted',
                      frozenAt: deleteField(),
                      freezeReason: deleteField(),
                      updatedAt: serverTimestamp(),
                    }),
                  ),
                ...revSnap.docs.map((d) => deleteDoc(d.ref)),
              ]);
            } catch {
              // Continue best-effort cleanup
            }
          }
        }

        try {
          const notifSnap = await getDocs(
            query(collection(db, 'notifications'), where('userId', '==', uid), limit(100)),
          );
          await Promise.all(notifSnap.docs.map((d) => deleteDoc(d.ref)));
        } catch {
          // Continue best-effort cleanup
        }

        try {
          await deleteDoc(doc(db, 'users', uid));
        } catch {
          // Continue best-effort cleanup
        }

        // 2. Delete Firebase Auth account (reauthenticate once if session is stale)
        try {
          await deleteUser(firebaseUser);
        } catch (authErr: unknown) {
          const code = (authErr as { code?: string })?.code;
          if (code === 'auth/requires-recent-login') {
            try {
              await reauthenticateWithPopup(firebaseUser, googleProvider);
              await deleteUser(firebaseUser);
            } catch {
              return {
                ok: false,
                error: 'For security, please sign out, sign back in with Google, and delete your account again.',
              };
            }
          } else {
            return {
              ok: false,
              error: authErr instanceof Error ? authErr.message : 'Could not delete account.',
            };
          }
        }
      }

      // 3. Remove user-owned data from local state & storage
      if (isOwner) {
        setGyms((prev) => prev.filter((g) => !ownedGymIds.has(g.id)));
        setMembers((prev) => prev.filter((m) => !ownedGymIds.has(m.gymId)));
        setAttendance((prev) => prev.filter((a) => !ownedGymIds.has(a.gymId)));
        setPayments((prev) => prev.filter((p) => !ownedGymIds.has(p.gymId)));
        setDietPlans((prev) => prev.filter((d) => !ownedGymIds.has(d.gymId)));
        setProducts((prev) => prev.filter((p) => !ownedGymIds.has(p.gymId)));
        setReviews((prev) => prev.filter((r) => !ownedGymIds.has(r.gymId)));
        setActiveOwnerGymId('');
      } else {
        setMembers((prev) => prev.filter((m) => m.userId !== uid));
        setAttendance((prev) => prev.filter((a) => a.memberUserId !== uid));
        setPayments((prev) => prev.filter((p) => p.userId !== uid));
        setReviews((prev) => prev.filter((r) => r.userId !== uid));
      }
      setNotifications((prev) => prev.filter((n) => n.userId !== uid));
      setProfile(null);
      localStorage.removeItem(PROFILE_STORAGE_KEY);
      await removeProfileFromStore(uid);
      notify('Account deleted permanently.', 'info');
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not delete account.';
      return { ok: false, error: message };
    }
  }, [firebaseUser, gyms, profile, notify]);

  const updateUserProfile = useCallback(
    async (
      patch: Partial<Omit<UserProfile, 'uid' | 'email' | 'role'>>,
      options?: { toastMessage?: string },
    ) => {
      if (!profile) return;
      const hasKey = (k: keyof typeof patch) => Object.prototype.hasOwnProperty.call(patch, k);

      const nextDisplayName =
        hasKey('displayName') && patch.displayName?.trim()
          ? patch.displayName.trim().slice(0, 100)
          : profile.displayName;
      const nextPhone = hasKey('phone') ? (patch.phone || '').trim().slice(0, 32) : profile.phone;
      const nextPhotoUrl = hasKey('photoUrl')
        ? (patch.photoUrl || '').slice(0, 160000)
        : profile.photoUrl;
      const nextEmergencyContact = hasKey('emergencyContact')
        ? (patch.emergencyContact || '').trim().slice(0, 80)
        : profile.emergencyContact;
      const nextFitnessGoal = hasKey('fitnessGoal')
        ? (patch.fitnessGoal || '').trim().slice(0, 80)
        : profile.fitnessGoal;
      const nextPreferredSlot = hasKey('preferredSlot')
        ? patch.preferredSlot === 'Morning' || patch.preferredSlot === 'Evening'
          ? patch.preferredSlot
          : undefined
        : profile.preferredSlot;
      const nextActiveGymId = hasKey('activeGymId')
        ? (patch.activeGymId || '').trim().slice(0, 128)
        : profile.activeGymId;
      const nextAge = hasKey('age')
        ? typeof patch.age === 'number' && Number.isFinite(patch.age) && patch.age >= 10 && patch.age <= 110
          ? Math.round(patch.age)
          : undefined
        : profile.age;
      const nextHeightCm = hasKey('heightCm')
        ? typeof patch.heightCm === 'number' && patch.heightCm >= 80 && patch.heightCm <= 260
          ? patch.heightCm
          : undefined
        : profile.heightCm;
      const nextWeightKg = hasKey('weightKg')
        ? typeof patch.weightKg === 'number' && patch.weightKg >= 20 && patch.weightKg <= 300
          ? patch.weightKg
          : undefined
        : profile.weightKg;

      const updated: UserProfile = {
        ...profile,
        displayName: nextDisplayName,
        phone: nextPhone,
        photoUrl: nextPhotoUrl,
        emergencyContact: nextEmergencyContact,
        fitnessGoal: nextFitnessGoal,
        preferredSlot: nextPreferredSlot,
        activeGymId: nextActiveGymId,
        age: nextAge,
        heightCm: nextHeightCm,
        weightKg: nextWeightKg,
      };

      setProfile(updated);
      await saveProfileToStore(updated);

      const memberPhotoChanged = hasKey('photoUrl') && nextPhotoUrl !== profile.photoUrl;
      const nameChanged = nextDisplayName !== profile.displayName;
      if (nameChanged || memberPhotoChanged) {
        setMembers((prev) =>
          prev.map((m) =>
            m.userId === profile.uid
              ? {
                  ...m,
                  ...(nameChanged ? { name: nextDisplayName } : {}),
                  ...(memberPhotoChanged ? { photoUrl: nextPhotoUrl || undefined } : {}),
                }
              : m,
          ),
        );
      }

      if (firebaseUser?.emailVerified) {
        try {
          const payload: Record<string, unknown> = {
            updatedAt: serverTimestamp(),
          };
          if (hasKey('displayName')) payload.displayName = nextDisplayName;
          if (hasKey('phone')) payload.phone = nextPhone ?? '';
          if (hasKey('photoUrl')) payload.photoUrl = nextPhotoUrl ?? '';
          if (hasKey('emergencyContact')) payload.emergencyContact = nextEmergencyContact ?? '';
          if (hasKey('fitnessGoal')) payload.fitnessGoal = nextFitnessGoal ?? '';
          if (hasKey('activeGymId')) payload.activeGymId = nextActiveGymId ?? '';
          if (hasKey('preferredSlot')) {
            payload.preferredSlot = nextPreferredSlot ? nextPreferredSlot : deleteField();
          }
          if (hasKey('age')) {
            payload.age = nextAge !== undefined ? nextAge : deleteField();
          }
          if (hasKey('heightCm')) {
            payload.heightCm = nextHeightCm !== undefined ? nextHeightCm : deleteField();
          }
          if (hasKey('weightKg')) {
            payload.weightKg = nextWeightKg !== undefined ? nextWeightKg : deleteField();
          }
          await updateDoc(doc(db, 'users', firebaseUser.uid), payload);
          if (memberPhotoChanged) {
            const myMembers = members.filter((m) => m.userId === firebaseUser.uid);
            await Promise.all(
              myMembers.map((m) =>
                updateDoc(doc(db, 'gyms', m.gymId, 'members', m.id), {
                  photoUrl: nextPhotoUrl ? nextPhotoUrl : deleteField(),
                  updatedAt: serverTimestamp(),
                }).catch(() => {
                  // Ignore if member doc doesn't exist in cloud yet
                }),
              ),
            );
          }
        } catch (err) {
          console.warn('Cloud profile sync warning:', err);
          notify('Saved locally on this device; cloud sync failed. Check your connection and try again.', 'error');
          return;
        }
      }

      notify(options?.toastMessage || 'Profile updated.');
    },
    [firebaseUser, members, profile, notify],
  );

  const ownerGyms = useMemo(() => {
    if (!profile) return [];
    return gyms.filter((g) => g.ownerId === profile.uid);
  }, [gyms, profile]);

  const activeOwnerGym = useMemo(
    () => ownerGyms.find((g) => g.id === activeOwnerGymId) || ownerGyms[0],
    [ownerGyms, activeOwnerGymId],
  );

  const customerMembership = useMemo(() => {
    if (!profile) return undefined;
    const mine = members.filter((m) => m.userId === profile.uid);
    const activeOnes = mine.filter((m) => m.status !== 'exited');
    const pool = activeOnes.length > 0 ? activeOnes : mine;
    return (
      pool.find((m) => m.joinedByMember === true) ||
      (profile.activeGymId ? pool.find((m) => m.gymId === profile.activeGymId) : undefined) ||
      pool.find((m) => m.id === profile.uid)
    );
  }, [members, profile]);

  const saveGymProfile = useCallback(
    async (gym: Gym, isNew = false) => {
      if (!profile) return;
      const targetId = isNew ? generateId('gym') : gym.id;
      const ownerId = firebaseUser?.uid || profile.uid;
      const cleanSlots = gym.slots.filter((s) => s.period === 'Morning' || s.period === 'Evening');
      const minMonthlyPrice = gym.plans.length
        ? Math.min(
            ...gym.plans.map((p) =>
              p.billingCycle === 'monthly'
                ? p.price
                : Math.round(p.price / (p.billingCycle === 'quarterly' ? 3 : 12)),
            ),
          )
        : gym.minMonthlyPrice;

      const cleanUpi = gym.upiId?.trim() && isValidUpiId(gym.upiId) ? gym.upiId.trim() : '';
      const cleanPaymentLink = safeExternalUrl(gym.paymentLink) || '';

      const updated: Gym = {
        ...gym,
        id: targetId,
        ownerId: isNew ? ownerId : gym.ownerId,
        galleryImages: Array.isArray(gym.galleryImages) ? gym.galleryImages.slice(0, 5) : [],
        slots: cleanSlots,
        minMonthlyPrice,
        checkInCode: gym.checkInCode || generateCheckInCode(),
        trainerPhone: (gym.trainerPhone || '').trim(),
        trainerPhotoUrl: gym.trainerPhotoUrl || '',
        upiId: cleanUpi,
        paymentLink: cleanPaymentLink,
      };

      setGyms((prev) =>
        isNew ? [updated, ...prev] : prev.map((g) => (g.id === targetId ? updated : g)),
      );
      setActiveOwnerGymId(targetId);

      if (firebaseUser?.emailVerified && (isNew || gym.ownerId === firebaseUser.uid)) {
        const path = `gyms/${targetId}`;
        try {
          const {
            checkInCode: _omitCode,
            phone: _omitPhone,
            trainerPhone: _omitTrainerPhone,
            upiId: _omitUpi,
            paymentLink: _omitPayLink,
            ...publicGym
          } = updated;
          void _omitCode;
          void _omitPhone;
          void _omitTrainerPhone;
          void _omitUpi;
          void _omitPayLink;

          if (isNew) {
            await setDoc(doc(db, 'gyms', targetId), {
              ...publicGym,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(doc(db, 'gyms', targetId), {
              name: publicGym.name,
              tagline: publicGym.tagline,
              description: publicGym.description,
              address: publicGym.address,
              city: publicGym.city,
              area: publicGym.area,
              imageUrl: publicGym.imageUrl,
              galleryImages: publicGym.galleryImages || [],
              minMonthlyPrice: publicGym.minMonthlyPrice,
              amenities: publicGym.amenities,
              slots: publicGym.slots,
              plans: publicGym.plans,
              trainerName: publicGym.trainerName,
              trainerPhotoUrl: publicGym.trainerPhotoUrl || '',
              trainerBio: publicGym.trainerBio,
              trainerExperience: publicGym.trainerExperience,
              published: publicGym.published,
              phone: deleteField(),
              trainerPhone: deleteField(),
              checkInCode: deleteField(),
              upiId: deleteField(),
              paymentLink: deleteField(),
              updatedAt: serverTimestamp(),
            });
          }

          await Promise.all([
            setDoc(doc(db, 'gyms', targetId, 'contact', 'details'), {
              ownerId: updated.ownerId,
              phone: updated.phone || '',
              trainerPhone: updated.trainerPhone || '',
              upiId: updated.upiId || '',
              paymentLink: updated.paymentLink || '',
              updatedAt: serverTimestamp(),
            }),
            setDoc(doc(db, 'gyms', targetId, 'private', 'checkin'), {
              ownerId: updated.ownerId,
              code: updated.checkInCode,
              updatedAt: serverTimestamp(),
            }),
          ]);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
      notify(isNew ? `Published "${updated.name}" to the marketplace.` : `Updated "${updated.name}".`);
    },
    [firebaseUser, profile, notify],
  );

  const updateGymPaymentDetails = useCallback(
    async (gymId: string, details: { upiId?: string; paymentLink?: string }) => {
      const target = gyms.find((g) => g.id === gymId);
      if (!target) return;
      const rawUpi = details.upiId?.trim() || '';
      if (rawUpi && !isValidUpiId(rawUpi)) {
        notify('Enter a valid UPI ID (e.g. mygym@okicici).', 'error');
        return;
      }
      const rawLink = details.paymentLink?.trim() || '';
      const validLink = rawLink ? safeExternalUrl(rawLink) : '';
      if (rawLink && !validLink) {
        notify('Enter a valid payment link starting with https://.', 'error');
        return;
      }
      const cleanLink = validLink || '';

      setGyms((prev) =>
        prev.map((g) => (g.id === gymId ? { ...g, upiId: rawUpi, paymentLink: cleanLink } : g)),
      );

      if (firebaseUser?.emailVerified && target.ownerId === firebaseUser.uid) {
        const path = `gyms/${gymId}/contact/details`;
        try {
          await setDoc(doc(db, 'gyms', gymId, 'contact', 'details'), {
            ownerId: target.ownerId,
            phone: target.phone || '',
            trainerPhone: target.trainerPhone || '',
            upiId: rawUpi,
            paymentLink: cleanLink,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      notify('Payment options updated for members.');
    },
    [firebaseUser, gyms, notify],
  );

  const rotateGymCheckInCode = useCallback(
    async (gymId: string): Promise<string | null> => {
      const target = gyms.find((g) => g.id === gymId);
      if (!target) return null;
      const nextCode = generateCheckInCode();
      setGyms((prev) => prev.map((g) => (g.id === gymId ? { ...g, checkInCode: nextCode } : g)));
      if (firebaseUser?.emailVerified && target.ownerId === firebaseUser.uid) {
        const path = `gyms/${gymId}/private/checkin`;
        try {
          await setDoc(doc(db, 'gyms', gymId, 'private', 'checkin'), {
            ownerId: target.ownerId,
            code: nextCode,
            updatedAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'gyms', gymId), {
            checkInCode: deleteField(),
            updatedAt: serverTimestamp(),
          }).catch(() => {
            // Legacy cleanup best-effort
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      notify(`New desk QR code generated (${nextCode}).`);
      return nextCode;
    },
    [firebaseUser, gyms, notify],
  );

  const toggleMemberCheckIn = useCallback(
    async (memberId: string, method: AttendanceMethod = 'toggle', qrCheckInCode?: string) => {
      const target = members.find((m) => m.id === memberId);
      if (!target) return;
      const nowTime = currentTimeLabel();
      const todayUtc = getUtcTodayIso();
      const isMemberQrSelf =
        method === 'qr' && Boolean(firebaseUser?.emailVerified && target.ownerId !== firebaseUser.uid);
      const effectiveDate = firebaseUser?.emailVerified ? todayUtc : TODAY_STR;
      const existingOpenLog = attendance.find(
        (a) =>
          a.memberId === target.id &&
          (a.dateStr === effectiveDate || a.dateStr === TODAY_STR) &&
          a.status === 'in',
      );
      const checkingIn = isMemberQrSelf ? !existingOpenLog : !target.isCheckedIn;
      const nextCount = checkingIn ? target.attendanceCount + 1 : target.attendanceCount;
      const nextStreak = checkingIn ? target.streakDays + 1 : target.streakDays;

      if (checkingIn) {
        const logId =
          method === 'qr' && firebaseUser?.emailVerified
            ? `${target.id}_${todayUtc}`
            : generateId('att');
        const log: AttendanceLog = {
          id: logId,
          gymId: target.gymId,
          ownerId: target.ownerId,
          memberId: target.id,
          memberUserId: target.userId,
          memberName: target.name,
          slotId: target.slotId,
          slotLabel: target.slotLabel,
          dateStr: effectiveDate,
          checkInTime: nowTime,
          method,
          ...(qrCheckInCode ? { checkInCode: qrCheckInCode } : {}),
          status: 'in',
        };

        if (firebaseUser?.emailVerified) {
          try {
            await setDoc(doc(db, 'gyms', target.gymId, 'attendance', log.id), {
              ...log,
              createdAt: serverTimestamp(),
            });
            if (!isMemberQrSelf) {
              await updateDoc(doc(db, 'gyms', target.gymId, 'members', target.id), {
                isCheckedIn: true,
                lastCheckInAt: nowTime,
                attendanceCount: nextCount,
                streakDays: nextStreak,
                updatedAt: serverTimestamp(),
              });
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Check-in failed. Verify QR code and membership status.';
            notify(msg, 'error');
            throw err;
          }
        }

        setAttendance((prev) => [log, ...prev.filter((a) => a.id !== log.id)]);
        setMembers((prev) =>
          prev.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  isCheckedIn: true,
                  lastCheckInAt: nowTime,
                  attendanceCount: nextCount,
                  streakDays: nextStreak,
                }
              : m,
          ),
        );
        notify(`${target.name} checked in at ${nowTime}.`);
      } else {
        if (existingOpenLog) {
          if (firebaseUser?.emailVerified) {
            try {
              await updateDoc(doc(db, 'gyms', target.gymId, 'attendance', existingOpenLog.id), {
                checkOutTime: nowTime,
                status: 'out',
              });
              if (!isMemberQrSelf) {
                await updateDoc(doc(db, 'gyms', target.gymId, 'members', target.id), {
                  isCheckedIn: false,
                  updatedAt: serverTimestamp(),
                });
              }
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Check-out failed.';
              notify(msg, 'error');
              throw err;
            }
          }
          setAttendance((prev) =>
            prev.map((a) =>
              a.id === existingOpenLog.id ? { ...a, checkOutTime: nowTime, status: 'out' } : a,
            ),
          );
        } else if (!isMemberQrSelf && firebaseUser?.emailVerified) {
          try {
            await updateDoc(doc(db, 'gyms', target.gymId, 'members', target.id), {
              isCheckedIn: false,
              updatedAt: serverTimestamp(),
            });
          } catch {
            // keep local sync resilient for owner toggle
          }
        }

        setMembers((prev) =>
          prev.map((m) => (m.id === memberId ? { ...m, isCheckedIn: false } : m)),
        );
        notify(`${target.name} checked out at ${nowTime}.`, 'info');
      }
    },
    [attendance, firebaseUser, members, notify],
  );

  // Member scans Gym Owner's Desk QR code to mark their own attendance
  const scanGymQrCheckIn = useCallback(
    async (rawPayload: string): Promise<{ ok: boolean; message: string; status?: 'in' | 'out' }> => {
      if (!profile) {
        return { ok: false, message: 'Sign in first to mark your attendance.' };
      }
      const parsed = parseGymQrPayload(rawPayload);
      if (!parsed) {
        return { ok: false, message: 'Unrecognized QR code. Scan the MAX FITNESS desk QR.' };
      }

      const matchedGym = firebaseUser?.emailVerified
        ? gyms.find((g) => (parsed.gymId ? g.id === parsed.gymId : g.checkInCode.toUpperCase() === parsed.checkInCode))
        : gyms.find((g) => {
            if (parsed.gymId && g.id !== parsed.gymId) return false;
            return g.checkInCode.toUpperCase() === parsed.checkInCode;
          });

      if (!matchedGym) {
        return {
          ok: false,
          message: 'No active gym matched this QR code. Ask the front desk for the latest code.',
        };
      }

      const enrolledMember = members.find(
        (m) => m.gymId === matchedGym.id && m.userId === profile.uid,
      );

      if (!enrolledMember) {
        return {
          ok: false,
          message: `You are not enrolled at ${matchedGym.name}. Enroll from Discover Gyms first.`,
        };
      }

      if (enrolledMember.status === 'frozen') {
        return {
          ok: false,
          message: 'Your membership is currently frozen. Resume it from the Membership page before checking in.',
        };
      }

      if (enrolledMember.status === 'exited') {
        return {
          ok: false,
          message: `You have exited ${matchedGym.name}. Enroll in a gym from Discover Gyms to check in.`,
        };
      }

      const todayUtc = getUtcTodayIso();
      const openToday = attendance.find(
        (a) =>
          a.memberId === enrolledMember.id &&
          (a.dateStr === todayUtc || a.dateStr === TODAY_STR) &&
          a.status === 'in',
      );
      const checkingIn = !openToday;

      try {
        await toggleMemberCheckIn(enrolledMember.id, 'qr', parsed.checkInCode);
        return {
          ok: true,
          status: checkingIn ? 'in' : 'out',
          message: checkingIn
            ? `Checked in at ${matchedGym.name} (${currentTimeLabel()}).`
            : `Checked out from ${matchedGym.name} (${currentTimeLabel()}).`,
        };
      } catch {
        return {
          ok: false,
          message: 'Invalid desk QR code or inactive membership. Ask the front desk for the latest QR.',
        };
      }
    },
    [attendance, firebaseUser, gyms, members, profile, toggleMemberCheckIn],
  );

  const addManualMember = useCallback(
    async (
      input: Omit<
        Member,
        'id' | 'ownerId' | 'membershipCode' | 'attendanceCount' | 'streakDays' | 'isCheckedIn' | 'lastCheckInAt'
      >,
    ) => {
      if (!profile) return;
      const cleanAge =
        typeof input.age === 'number' && Number.isFinite(input.age) && input.age >= 10 && input.age <= 110
          ? Math.round(input.age)
          : undefined;
      const cleanPhoto =
        typeof input.photoUrl === 'string' && input.photoUrl.trim().length > 0 && input.photoUrl.trim().length <= 160000
          ? input.photoUrl.trim()
          : undefined;
      const newMember: Member = {
        ...input,
        ...(cleanAge !== undefined ? { age: cleanAge } : {}),
        ...(cleanPhoto !== undefined ? { photoUrl: cleanPhoto } : {}),
        id: generateId('mem'),
        ownerId: firebaseUser?.uid || profile.uid,
        membershipCode: `MF-${Math.floor(2100 + Math.random() * 7800)}`,
        attendanceCount: 0,
        streakDays: 0,
        isCheckedIn: false,
        lastCheckInAt: 'Not checked in yet',
      };
      if (cleanAge === undefined) delete newMember.age;
      if (cleanPhoto === undefined) delete newMember.photoUrl;
      setMembers((prev) => [newMember, ...prev]);

      if (firebaseUser?.emailVerified) {
        const path = `gyms/${newMember.gymId}/members/${newMember.id}`;
        try {
          await setDoc(doc(db, 'gyms', newMember.gymId, 'members', newMember.id), {
            ...newMember,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      notify(`Added ${newMember.name} (${newMember.membershipCode}).`);
    },
    [firebaseUser, profile, notify],
  );

  const updateMemberDetails = useCallback(
    async (
      memberId: string,
      patch: Partial<
        Pick<
          Member,
          'name' | 'age' | 'photoUrl' | 'phone' | 'email' | 'planId' | 'planName' | 'planPrice' | 'slotId' | 'slotLabel' | 'startDate' | 'endDate' | 'status' | 'paymentStatus' | 'frozenAt' | 'freezeReason' | 'exitedAt' | 'exitReason'
        >
      >,
    ) => {
      const target = members.find((m) => m.id === memberId);
      if (!target) return;

      const hasAge = Object.prototype.hasOwnProperty.call(patch, 'age');
      const cleanAge =
        typeof patch.age === 'number' && Number.isFinite(patch.age) && patch.age >= 10 && patch.age <= 110
          ? Math.round(patch.age)
          : undefined;
      const hasPhoto = Object.prototype.hasOwnProperty.call(patch, 'photoUrl');
      const cleanPhoto =
        typeof patch.photoUrl === 'string' && patch.photoUrl.trim().length > 0 && patch.photoUrl.trim().length <= 160000
          ? patch.photoUrl.trim()
          : undefined;

      const updated: Member = {
        ...target,
        ...patch,
      };
      if (hasAge) {
        if (cleanAge !== undefined) updated.age = cleanAge;
        else delete updated.age;
      }
      if (hasPhoto) {
        if (cleanPhoto !== undefined) updated.photoUrl = cleanPhoto;
        else delete updated.photoUrl;
      }
      for (const optKey of ['frozenAt', 'freezeReason', 'exitedAt', 'exitReason'] as const) {
        if (Object.prototype.hasOwnProperty.call(patch, optKey) && !patch[optKey]) {
          delete updated[optKey];
        }
      }

      setMembers((prev) => prev.map((m) => (m.id === memberId ? updated : m)));

      if (firebaseUser?.emailVerified) {
        const firestorePatch: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        const allowedKeys = [
          'name',
          'phone',
          'email',
          'planId',
          'planName',
          'planPrice',
          'slotId',
          'slotLabel',
          'startDate',
          'endDate',
          'status',
          'paymentStatus',
        ] as const;
        for (const k of allowedKeys) {
          if (patch[k] !== undefined) {
            firestorePatch[k] = patch[k];
          }
        }
        if (hasAge) {
          firestorePatch.age = cleanAge !== undefined ? cleanAge : deleteField();
        }
        if (hasPhoto) {
          firestorePatch.photoUrl = cleanPhoto !== undefined ? cleanPhoto : deleteField();
        }
        for (const optKey of ['frozenAt', 'freezeReason', 'exitedAt', 'exitReason'] as const) {
          if (Object.prototype.hasOwnProperty.call(patch, optKey)) {
            const val = typeof patch[optKey] === 'string' ? patch[optKey]!.trim() : '';
            firestorePatch[optKey] = val ? val : deleteField();
          }
        }
        try {
          await updateDoc(doc(db, 'gyms', target.gymId, 'members', memberId), firestorePatch);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `gyms/${target.gymId}/members/${memberId}`);
        }
      }
      notify(`Updated details for ${updated.name}.`);
    },
    [firebaseUser, members, notify],
  );

  const deleteMember = useCallback(
    async (memberId: string) => {
      const target = members.find((m) => m.id === memberId);
      if (!target) return;
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      if (firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'gyms', target.gymId, 'members', memberId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `gyms/${target.gymId}/members/${memberId}`);
        }
      }
      notify(`Removed ${target.name} from roster.`);
    },
    [firebaseUser, members, notify],
  );

  const freezeMemberMembership = useCallback(
    async (memberId: string, reason = ''): Promise<boolean> => {
      const target = members.find((m) => m.id === memberId);
      if (!target) return false;
      if (target.status === 'frozen') {
        notify('Membership is already frozen.', 'error');
        return false;
      }
      if (target.status === 'exited') {
        notify('Cannot freeze an exited membership.', 'error');
        return false;
      }
      if (target.status === 'expired' || target.status === 'pending') {
        notify('Only active or due-soon memberships can be frozen.', 'error');
        return false;
      }
      const isOwnerAction = profile?.uid === target.ownerId || (firebaseUser?.uid === target.ownerId);
      if (!isOwnerAction && target.paymentStatus !== 'paid') {
        notify('Only paid active or due-soon memberships can be frozen.', 'error');
        return false;
      }

      const todayUtc = getUtcTodayIso();
      const nowTime = currentTimeLabel();
      const openLog = target.isCheckedIn
        ? attendance.find(
            (a) =>
              a.memberId === memberId &&
              (a.dateStr === todayUtc || a.dateStr === TODAY_STR) &&
              a.status === 'in',
          )
        : undefined;
      const cleanReason = reason.trim().slice(0, 200);
      const updated: Member = {
        ...target,
        status: 'frozen',
        isCheckedIn: false,
        frozenAt: todayUtc,
        ...(cleanReason ? { freezeReason: cleanReason } : {}),
      };
      if (!cleanReason) delete updated.freezeReason;

      setMembers((prev) => prev.map((m) => (m.id === memberId ? updated : m)));
      if (openLog) {
        setAttendance((prev) =>
          prev.map((a) =>
            a.id === openLog.id ? { ...a, checkOutTime: nowTime, status: 'out' } : a,
          ),
        );
      }

      if (firebaseUser?.emailVerified) {
        try {
          const patch: Record<string, unknown> = {
            status: 'frozen',
            isCheckedIn: false,
            frozenAt: todayUtc,
            updatedAt: serverTimestamp(),
          };
          if (cleanReason) patch.freezeReason = cleanReason;
          else patch.freezeReason = deleteField();
          await updateDoc(doc(db, 'gyms', target.gymId, 'members', memberId), patch);
          if (openLog) {
            await updateDoc(doc(db, 'gyms', target.gymId, 'attendance', openLog.id), {
              checkOutTime: nowTime,
              status: 'out',
            }).catch(() => {});
          }
        } catch {
          setMembers((prev) => prev.map((m) => (m.id === memberId ? target : m)));
          if (openLog) {
            setAttendance((prev) => prev.map((a) => (a.id === openLog.id ? openLog : a)));
          }
          notify('Could not freeze membership. Please try again.', 'error');
          return false;
        }
      }

      notify(`Membership frozen for ${target.name}. Check-in is paused until resumed.`);
      return true;
    },
    [attendance, firebaseUser, members, notify, profile],
  );

  const unfreezeMemberMembership = useCallback(
    async (memberId: string): Promise<boolean> => {
      const target = members.find((m) => m.id === memberId);
      if (!target || target.status !== 'frozen') return false;

      const endMs = Date.parse(`${target.endDate}T00:00:00Z`);
      const todayMs = Date.parse(`${getUtcTodayIso()}T00:00:00Z`);
      const daysLeftUtc =
        Number.isFinite(endMs) && Number.isFinite(todayMs)
          ? Math.floor((endMs - todayMs) / 86400000)
          : -1;
      const nextStatus: Member['status'] =
        target.paymentStatus === 'pending'
          ? 'pending'
          : target.paymentStatus === 'overdue' || daysLeftUtc < 0
            ? 'expired'
            : daysLeftUtc <= 5
              ? 'expiring'
              : 'active';

      const updated: Member = { ...target, status: nextStatus };
      delete updated.frozenAt;
      delete updated.freezeReason;

      setMembers((prev) => prev.map((m) => (m.id === memberId ? updated : m)));

      if (firebaseUser?.emailVerified) {
        try {
          await updateDoc(doc(db, 'gyms', target.gymId, 'members', memberId), {
            status: nextStatus,
            frozenAt: deleteField(),
            freezeReason: deleteField(),
            updatedAt: serverTimestamp(),
          });
        } catch {
          setMembers((prev) => prev.map((m) => (m.id === memberId ? target : m)));
          notify('Could not resume membership. Please try again.', 'error');
          return false;
        }
      }

      notify(`Membership resumed for ${target.name} (${nextStatus === 'active' ? 'Active' : nextStatus === 'expiring' ? 'Due soon' : nextStatus === 'expired' ? 'Expired' : 'Pending'}).`);
      return true;
    },
    [firebaseUser, members, notify],
  );

  const exitMemberGym = useCallback(
    async (memberId: string, reason = ''): Promise<boolean> => {
      const target = members.find((m) => m.id === memberId);
      if (!target) return false;
      if (target.status === 'exited') {
        notify('Membership is already marked as exited.', 'error');
        return false;
      }

      const todayUtc = getUtcTodayIso();
      const nowTime = currentTimeLabel();
      const openLog = target.isCheckedIn
        ? attendance.find(
            (a) =>
              a.memberId === memberId &&
              (a.dateStr === todayUtc || a.dateStr === TODAY_STR) &&
              a.status === 'in',
          )
        : undefined;
      const cleanReason = reason.trim().slice(0, 200);
      const updated: Member = {
        ...target,
        status: 'exited',
        isCheckedIn: false,
        exitedAt: todayUtc,
        ...(cleanReason ? { exitReason: cleanReason } : {}),
      };
      delete updated.frozenAt;
      delete updated.freezeReason;
      if (!cleanReason) delete updated.exitReason;

      setMembers((prev) => prev.map((m) => (m.id === memberId ? updated : m)));
      if (openLog) {
        setAttendance((prev) =>
          prev.map((a) =>
            a.id === openLog.id ? { ...a, checkOutTime: nowTime, status: 'out' } : a,
          ),
        );
      }

      if (firebaseUser?.emailVerified) {
        try {
          const patch: Record<string, unknown> = {
            status: 'exited',
            isCheckedIn: false,
            exitedAt: todayUtc,
            frozenAt: deleteField(),
            freezeReason: deleteField(),
            updatedAt: serverTimestamp(),
          };
          if (cleanReason) patch.exitReason = cleanReason;
          else patch.exitReason = deleteField();
          await updateDoc(doc(db, 'gyms', target.gymId, 'members', memberId), patch);
          if (openLog) {
            await updateDoc(doc(db, 'gyms', target.gymId, 'attendance', openLog.id), {
              checkOutTime: nowTime,
              status: 'out',
            }).catch(() => {});
          }
        } catch {
          setMembers((prev) => prev.map((m) => (m.id === memberId ? target : m)));
          if (openLog) {
            setAttendance((prev) => prev.map((a) => (a.id === openLog.id ? openLog : a)));
          }
          notify('Could not exit gym membership. Please try again.', 'error');
          return false;
        }
      }

      notify(`${target.name} has exited the gym membership.`);
      return true;
    },
    [attendance, firebaseUser, members, notify],
  );

  const recordOwnerPayment = useCallback(
    async (paymentId: string) => {
      const target = payments.find((p) => p.id === paymentId);
      if (!target) return;
      const nextEnd = addDaysIso(
        target.billingCycle === 'monthly' ? 30 : target.billingCycle === 'quarterly' ? 90 : 365,
      );
      setPayments((prev) =>
        prev.map((p) => (p.id === paymentId ? { ...p, status: 'paid', paidDate: TODAY_STR } : p)),
      );
      setMembers((prev) =>
        prev.map((m) => {
          if (m.id !== target.memberId) return m;
          const nextMember: Member = {
            ...m,
            status: 'active',
            paymentStatus: 'paid',
            endDate: nextEnd,
          };
          delete nextMember.frozenAt;
          delete nextMember.freezeReason;
          delete nextMember.exitedAt;
          delete nextMember.exitReason;
          return nextMember;
        }),
      );
      if (firebaseUser?.emailVerified) {
        try {
          await updateDoc(doc(db, 'gyms', target.gymId, 'payments', paymentId), {
            status: 'paid',
          });
          await updateDoc(doc(db, 'gyms', target.gymId, 'members', target.memberId), {
            status: 'active',
            paymentStatus: 'paid',
            endDate: nextEnd,
            frozenAt: deleteField(),
            freezeReason: deleteField(),
            exitedAt: deleteField(),
            exitReason: deleteField(),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // ignore
        }
      }
      notify(`Marked receipt ${target.receiptNumber} as paid.`);
    },
    [firebaseUser, payments, notify],
  );

  const sendFeeReminder = useCallback(
    async (
      member: Member,
      options?: { amountDue?: number; upiId?: string; paymentLink?: string; note?: string },
    ) => {
      const gym = gyms.find((g) => g.id === member.gymId);
      const gymName = gym?.name || 'your gym';
      const amountDue = options?.amountDue ?? member.planPrice;
      const rawUpi = (options?.upiId ?? gym?.upiId ?? '').trim();
      const upiId = rawUpi && isValidUpiId(rawUpi) ? rawUpi : undefined;
      const paymentLink = safeExternalUrl(options?.paymentLink ?? gym?.paymentLink) || undefined;
      const noteText = options?.note?.trim();
      const bodyParts = [
        noteText ||
          `Your ${member.planName} plan at ${gymName} is ${member.status === 'expired' ? 'overdue' : 'expiring soon'}.`,
      ];
      if (upiId) bodyParts.push(`UPI: ${upiId}`);
      if (paymentLink) bodyParts.push('Payment link attached below.');

      const notif: AppNotification = {
        id: generateId('notif'),
        userId: member.userId,
        gymId: member.gymId,
        title: 'Membership renewal reminder',
        body: bodyParts.join(' '),
        category: 'payment',
        read: false,
        timeLabel: 'Just now',
        amountDue,
        upiId,
        paymentLink,
      };
      setNotifications((prev) => [notif, ...prev]);

      if (
        firebaseUser?.emailVerified &&
        gym?.ownerId === firebaseUser.uid &&
        gym.published &&
        member.joinedByMember
      ) {
        try {
          const payload: Record<string, unknown> = {
            id: notif.id,
            userId: notif.userId,
            gymId: notif.gymId,
            memberId: member.id,
            title: notif.title,
            body: notif.body,
            category: notif.category,
            read: false,
            amountDue,
            createdAt: serverTimestamp(),
          };
          if (upiId) payload.upiId = upiId;
          if (paymentLink) payload.paymentLink = paymentLink;
          await setDoc(doc(db, 'notifications', notif.id), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `notifications/${notif.id}`);
        }
      }

      notify(`Fee reminder sent to ${member.name}.`);
    },
    [firebaseUser, gyms, notify],
  );

  const saveDietPlan = useCallback(
    async (input: Omit<DietPlan, 'id' | 'ownerId'> & { id?: string }) => {
      if (!profile) return;
      const id = input.id || generateId('diet');
      const ownerId = firebaseUser?.uid || profile.uid;
      const plan: DietPlan = { ...input, id, ownerId };
      setDietPlans((prev) =>
        input.id ? prev.map((d) => (d.id === input.id ? plan : d)) : [plan, ...prev],
      );

      if (firebaseUser?.emailVerified) {
        try {
          if (input.id) {
            await updateDoc(doc(db, 'gyms', plan.gymId, 'dietPlans', plan.id), {
              title: plan.title,
              goal: plan.goal,
              targetScope: plan.targetScope,
              memberId: plan.memberId || '',
              memberUserId: plan.memberUserId || '',
              memberName: plan.memberName || '',
              tierName: plan.tierName || '',
              dailyCalories: plan.dailyCalories,
              proteinG: plan.proteinG,
              carbsG: plan.carbsG,
              fatsG: plan.fatsG,
              hydrationLiters: plan.hydrationLiters ?? 0,
              notes: plan.notes || '',
              meals: plan.meals,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'gyms', plan.gymId, 'dietPlans', plan.id), {
              ...plan,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // ignore if offline
        }
      }

      if (plan.targetScope === 'individual' && plan.memberUserId) {
        const notif: AppNotification = {
          id: generateId('notif'),
          userId: plan.memberUserId,
          gymId: plan.gymId,
          title: 'New nutrition plan assigned',
          body: `"${plan.title}" (${plan.dailyCalories} kcal/day) is now available in your Nutrition tab.`,
          category: 'nutrition',
          read: false,
          timeLabel: 'Just now',
        };
        setNotifications((prev) => [notif, ...prev]);
        if (firebaseUser?.emailVerified && plan.memberId) {
          try {
            await setDoc(doc(db, 'notifications', notif.id), {
              id: notif.id,
              userId: notif.userId,
              gymId: notif.gymId,
              memberId: plan.memberId,
              title: notif.title,
              body: notif.body,
              category: notif.category,
              read: false,
              createdAt: serverTimestamp(),
            });
          } catch {
            // ignore if offline
          }
        }
      }
      notify(input.id ? `Updated "${plan.title}".` : `Assigned "${plan.title}".`);
    },
    [firebaseUser, profile, notify],
  );

  const deleteDietPlan = useCallback(
    async (planId: string) => {
      const target = dietPlans.find((d) => d.id === planId);
      setDietPlans((prev) => prev.filter((d) => d.id !== planId));
      if (target && firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'gyms', target.gymId, 'dietPlans', planId));
        } catch {
          // ignore if offline
        }
      }
      notify('Removed nutrition plan.', 'info');
    },
    [dietPlans, firebaseUser, notify],
  );

  const saveProduct = useCallback(
    async (input: Omit<Product, 'id' | 'ownerId'> & { id?: string }) => {
      if (!profile) return;
      const id = input.id || generateId('prod');
      const ownerId = firebaseUser?.uid || profile.uid;
      const product: Product = { ...input, id, ownerId };
      setProducts((prev) =>
        input.id ? prev.map((p) => (p.id === input.id ? product : p)) : [product, ...prev],
      );

      if (firebaseUser?.emailVerified) {
        try {
          if (input.id) {
            await updateDoc(doc(db, 'gyms', product.gymId, 'products', product.id), {
              name: product.name,
              category: product.category,
              price: product.price,
              description: product.description,
              usageGuide: product.usageGuide,
              stockStatus: product.stockStatus,
              imageUrl: product.imageUrl || '',
              buyLink: product.buyLink || '',
              featured: Boolean(product.featured),
              active: Boolean(product.active),
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'gyms', product.gymId, 'products', product.id), {
              ...product,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // ignore if offline
        }
      }
      notify(input.id ? `Updated "${product.name}".` : `Added "${product.name}" to catalog.`);
    },
    [firebaseUser, profile, notify],
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      const target = products.find((p) => p.id === productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      if (target && firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'gyms', target.gymId, 'products', productId));
        } catch {
          // ignore if offline
        }
      }
      notify('Removed product.', 'info');
    },
    [products, firebaseUser, notify],
  );

  const enrollMembership = useCallback(
    async ({ gym, planId, slotId, method, customerName, customerPhone }: EnrollmentInput): Promise<PaymentRecord> => {
      if (!profile) {
        throw new Error('Sign in required to enroll.');
      }
      const plan = gym.plans.find((p) => p.id === planId) || gym.plans[0];
      const slot = gym.slots.find((s) => s.id === slotId) || gym.slots[0];
      const userId = profile.uid;
      const memberName = customerName?.trim() || profile.displayName;
      const isVerifiedCloud = Boolean(firebaseUser?.emailVerified && gym.ownerId !== firebaseUser.uid);
      const startDate = isVerifiedCloud ? getUtcTodayIso() : TODAY_STR;
      const validUntil = isVerifiedCloud
        ? addDaysFromUtcIso(startDate, plan.durationDays)
        : addDaysIso(plan.durationDays);

      const existingMember = members.find((m) => m.userId === userId && m.gymId === gym.id);
      if (
        isVerifiedCloud &&
        existingMember &&
        (existingMember.planId !== plan.id ||
          existingMember.planName !== plan.name ||
          existingMember.planPrice !== plan.price)
      ) {
        const msg = 'To switch membership plans, please ask the gym owner to update your plan before submitting payment.';
        notify(msg, 'error');
        throw new Error(msg);
      }

      if (existingMember?.status === 'exited') {
        const msg = 'You previously exited this gym. Please ask the gym owner to reactivate your membership before re-enrolling.';
        notify(msg, 'error');
        throw new Error(msg);
      }

      const memberId = existingMember?.id || (isVerifiedCloud ? userId : generateId('mem'));
      const paymentId = isVerifiedCloud ? `${memberId}_${startDate}` : generateId('pay');

      const memberPhoto = (profile.photoUrl || existingMember?.photoUrl || '').trim();
      const memberAge = typeof profile.age === 'number' ? profile.age : existingMember?.age;

      const memberRecord: Member = {
        id: memberId,
        gymId: gym.id,
        ownerId: gym.ownerId,
        userId,
        name: existingMember?.name || memberName,
        ...(memberAge !== undefined ? { age: memberAge } : {}),
        ...(memberPhoto ? { photoUrl: memberPhoto } : {}),
        email: profile.email,
        phone: customerPhone?.trim() || profile.phone || '',
        membershipCode: existingMember?.membershipCode || `IF-${Math.floor(2200 + Math.random() * 7500)}`,
        planId: plan.id,
        planName: plan.name,
        planPrice: plan.price,
        slotId: slot.id,
        slotLabel: `${slot.label} (${slot.startTime}–${slot.endTime})`,
        status: existingMember ? existingMember.status : isVerifiedCloud ? 'pending' : 'active',
        paymentStatus: existingMember ? existingMember.paymentStatus : isVerifiedCloud ? 'pending' : 'paid',
        startDate: existingMember ? existingMember.startDate : startDate,
        endDate: existingMember ? existingMember.endDate : validUntil,
        attendanceCount: existingMember?.attendanceCount ?? 0,
        streakDays: existingMember?.streakDays ?? 0,
        isCheckedIn: existingMember?.isCheckedIn ?? false,
        lastCheckInAt: existingMember?.lastCheckInAt ?? 'Ready for first check-in',
        ...(existingMember?.frozenAt ? { frozenAt: existingMember.frozenAt } : {}),
        ...(existingMember?.freezeReason ? { freezeReason: existingMember.freezeReason } : {}),
        ...(isVerifiedCloud ? { joinedByMember: true } : existingMember?.joinedByMember ? { joinedByMember: true } : {}),
      };

      const receipt: PaymentRecord = {
        id: paymentId,
        gymId: gym.id,
        ownerId: gym.ownerId,
        memberId,
        userId,
        memberName: memberRecord.name,
        planId: plan.id,
        planName: plan.name,
        billingCycle: plan.billingCycle as BillingCycle,
        amount: plan.price,
        method,
        status: isVerifiedCloud ? 'pending' : 'paid',
        receiptNumber: generateReceiptNumber(),
        paidDate: startDate,
        validUntil,
      };

      const canChangeSlot = Boolean(
        existingMember && ['active', 'expiring', 'pending'].includes(existingMember.status),
      );
      const slotChanged = existingMember && canChangeSlot
        ? existingMember.slotId !== memberRecord.slotId || existingMember.slotLabel !== memberRecord.slotLabel
        : false;
      const photoChanged = existingMember
        ? (existingMember.photoUrl || '') !== (memberRecord.photoUrl || '')
        : false;
      const canUpdateExistingMember = Boolean(
        existingMember && (slotChanged || photoChanged),
      );
      const effectiveMemberRecord: Member =
        existingMember && !canChangeSlot
          ? {
              ...memberRecord,
              slotId: existingMember.slotId,
              slotLabel: existingMember.slotLabel,
            }
          : memberRecord;

      if (firebaseUser?.emailVerified) {
        try {
          if (existingMember) {
            if (canUpdateExistingMember) {
              const memberPatch: Record<string, unknown> = {
                updatedAt: serverTimestamp(),
              };
              if (slotChanged) {
                memberPatch.slotId = effectiveMemberRecord.slotId;
                memberPatch.slotLabel = effectiveMemberRecord.slotLabel;
              }
              if (photoChanged) {
                memberPatch.photoUrl = memberPhoto ? memberPhoto : deleteField();
              }
              await updateDoc(doc(db, 'gyms', gym.id, 'members', memberId), memberPatch);
            }
          } else {
            const { lastCheckInAt: _omitLastCheckIn, ...cloudBase } = effectiveMemberRecord;
            void _omitLastCheckIn;
            await setDoc(doc(db, 'gyms', gym.id, 'members', memberId), {
              ...(isVerifiedCloud ? cloudBase : effectiveMemberRecord),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await setDoc(doc(db, 'gyms', gym.id, 'payments', receipt.id), {
            ...receipt,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to submit enrollment right now.';
          notify(`Enrollment failed: ${msg}`, 'error');
          throw err;
        }
      }

      setMembers((prev) =>
        existingMember
          ? prev.map((m) => (m.id === memberId ? effectiveMemberRecord : m))
          : [effectiveMemberRecord, ...prev],
      );

      setGyms((prev) =>
        prev.map((g) => {
          if (g.id !== gym.id) return g;
          return {
            ...g,
            slots: g.slots.map((s) =>
              s.id === slot.id && s.enrolled < s.capacity ? { ...s, enrolled: s.enrolled + 1 } : s,
            ),
          };
        }),
      );

      setPayments((prev) => [receipt, ...prev.filter((p) => p.id !== receipt.id)]);

      const notif: AppNotification = {
        id: generateId('notif'),
        userId,
        gymId: gym.id,
        title: isVerifiedCloud ? `Enrollment submitted at ${gym.name}` : `Slot confirmed at ${gym.name}`,
        body: isVerifiedCloud
          ? `${plan.name} request recorded (${receipt.receiptNumber}). The gym owner will confirm payment and activate access.`
          : `${plan.name} is active until ${validUntil}. Daily batch: ${slot.label} (${slot.startTime}–${slot.endTime}).`,
        category: 'slot',
        read: false,
        timeLabel: 'Just now',
      };
      setNotifications((prev) => [notif, ...prev]);

      notify(
        isVerifiedCloud
          ? `Enrollment requested · Receipt ${receipt.receiptNumber} (awaiting confirmation)`
          : `Payment confirmed · Receipt ${receipt.receiptNumber}`,
      );
      return receipt;
    },
    [firebaseUser, members, profile, notify],
  );

  const submitMemberRenewalPayment = useCallback(
    async (memberId: string, method: PaymentMethod): Promise<PaymentRecord | null> => {
      const member = members.find((m) => m.id === memberId);
      if (!member) return null;
      if (member.status === 'exited') {
        notify('You have exited this gym. Ask the gym owner to reactivate your membership to renew.', 'error');
        return null;
      }
      const gym = gyms.find((g) => g.id === member.gymId);
      const plan = gym?.plans.find((p) => p.id === member.planId);
      const isVerifiedCloud = Boolean(firebaseUser?.emailVerified && member.ownerId !== firebaseUser.uid);

      if (isVerifiedCloud && (!plan || plan.name !== member.planName || plan.price !== member.planPrice)) {
        notify('Your gym updated this plan. Please contact the gym owner to sync your plan before renewing.', 'error');
        return null;
      }

      const durationDays = plan?.durationDays || 30;
      const paidDate = isVerifiedCloud ? getUtcTodayIso() : TODAY_STR;
      const validUntil = isVerifiedCloud
        ? addDaysFromUtcIso(paidDate, durationDays)
        : addDaysIso(durationDays);
      const billingCycle: BillingCycle = plan?.billingCycle || 'monthly';
      const paymentId = isVerifiedCloud ? `${member.id}_${paidDate}` : generateId('pay');

      const receipt: PaymentRecord = {
        id: paymentId,
        gymId: member.gymId,
        ownerId: member.ownerId,
        memberId: member.id,
        userId: member.userId,
        memberName: member.name,
        planId: member.planId,
        planName: member.planName,
        billingCycle,
        amount: member.planPrice,
        method,
        status: isVerifiedCloud ? 'pending' : 'paid',
        receiptNumber: generateReceiptNumber(),
        paidDate,
        validUntil,
      };

      if (firebaseUser?.emailVerified) {
        try {
          await setDoc(doc(db, 'gyms', member.gymId, 'payments', receipt.id), {
            ...receipt,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to submit renewal right now.';
          notify(`Renewal failed: ${msg}`, 'error');
          return null;
        }
      }

      setPayments((prev) => [receipt, ...prev.filter((p) => p.id !== receipt.id)]);
      if (!isVerifiedCloud) {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  status: 'active',
                  paymentStatus: 'paid',
                  endDate: validUntil,
                }
              : m,
          ),
        );
      }

      const notif: AppNotification = {
        id: generateId('notif'),
        userId: member.userId,
        gymId: member.gymId,
        title: isVerifiedCloud ? 'Renewal submitted for confirmation' : 'Renewal payment confirmed',
        body: isVerifiedCloud
          ? `Submitted ${member.planName} renewal via ${method.toUpperCase()}. Receipt ${receipt.receiptNumber} is awaiting owner confirmation.`
          : `Received ${member.planName} renewal via ${method.toUpperCase()}. Valid until ${validUntil}. Receipt ${receipt.receiptNumber}.`,
        category: 'payment',
        read: false,
        timeLabel: 'Just now',
      };
      setNotifications((prev) => [notif, ...prev]);

      notify(
        isVerifiedCloud
          ? `Renewal submitted · Receipt ${receipt.receiptNumber} (awaiting confirmation)`
          : `Renewal confirmed · Receipt ${receipt.receiptNumber}`,
      );
      return receipt;
    },
    [firebaseUser, gyms, members, notify],
  );

  const switchMemberSlot = useCallback(
    async (memberId: string, slotId: string) => {
      const targetMember = members.find((m) => m.id === memberId);
      if (!targetMember) return;
      const gym = gyms.find((g) => g.id === targetMember.gymId);
      const slot = gym?.slots.find((s) => s.id === slotId);
      if (!slot) return;
      const previousSlotId = targetMember.slotId;
      const previousSlotLabel = targetMember.slotLabel;
      const label = `${slot.label} (${slot.startTime}–${slot.endTime})`;
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, slotId: slot.id, slotLabel: label } : m)),
      );
      if (firebaseUser?.emailVerified) {
        try {
          await updateDoc(doc(db, 'gyms', targetMember.gymId, 'members', memberId), {
            slotId: slot.id,
            slotLabel: label,
            updatedAt: serverTimestamp(),
          });
        } catch {
          setMembers((prev) =>
            prev.map((m) =>
              m.id === memberId
                ? { ...m, slotId: previousSlotId, slotLabel: previousSlotLabel }
                : m,
            ),
          );
          notify('Could not switch batch slot. Please ensure your membership is active.', 'error');
          return;
        }
      }
      notify(`Switched daily batch to ${slot.label}.`);
    },
    [firebaseUser, members, gyms, notify],
  );

  const addReview = useCallback(
    async (gymId: string, rating: number, comment: string) => {
      if (!profile) return;
      const trimmed = comment.trim();
      if (trimmed.length < 3) return;
      const review: Review = {
        id: firebaseUser?.emailVerified ? firebaseUser.uid : generateId('rev'),
        gymId,
        userId: profile.uid,
        authorName: profile.displayName,
        rating: Math.max(1, Math.min(5, Math.round(rating))),
        comment: trimmed.slice(0, 800),
        dateStr: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      };
      setReviews((prev) => [review, ...prev.filter((r) => r.id !== review.id)]);
      setGyms((prev) =>
        prev.map((g) => {
          if (g.id !== gymId) return g;
          const total = g.rating * g.reviewCount + review.rating;
          const nextCount = g.reviewCount + 1;
          return {
            ...g,
            reviewCount: nextCount,
            rating: Number((total / nextCount).toFixed(1)),
          };
        }),
      );
      if (firebaseUser?.emailVerified) {
        try {
          await setDoc(doc(db, 'gyms', gymId, 'reviews', review.id), {
            ...review,
            createdAt: serverTimestamp(),
          });
        } catch {
          // ignore
        }
      }
      notify('Review published.');
    },
    [firebaseUser, profile, notify],
  );

  const markNotificationRead = useCallback(
    (notifId: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
      if (firebaseUser?.emailVerified) {
        void updateDoc(doc(db, 'notifications', notifId), { read: true }).catch(() => {
          // ignore if offline or local-only notification
        });
      }
    },
    [firebaseUser],
  );

  const markAllNotificationsRead = useCallback(() => {
    const unreadIds = notifications
      .filter((n) => !n.read && (!profile || n.userId === profile.uid))
      .map((n) => n.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (firebaseUser?.emailVerified) {
      for (const id of unreadIds) {
        void updateDoc(doc(db, 'notifications', id), { read: true }).catch(() => {
          // ignore if offline or local-only notification
        });
      }
    }
  }, [firebaseUser, notifications, profile]);

  const value: AppContextValue = {
    theme,
    toggleTheme,
    authReady,
    firebaseUser,
    profile,
    portalRole,
    isAuthModalOpen,
    setAuthModalOpen,
    signInWithGoogleAccount,
    signInLocalAccount,
    logOut,
    deleteAccount,
    updateUserProfile,
    gyms: portalRole === 'owner' ? ownerGyms : gyms,
    activeOwnerGymId,
    setActiveOwnerGymId,
    activeOwnerGym,
    members,
    attendance,
    payments,
    dietPlans,
    products,
    reviews,
    notifications,
    toasts,
    dismissToast,
    notify,
    saveGymProfile,
    updateGymPaymentDetails,
    rotateGymCheckInCode,
    toggleMemberCheckIn,
    addManualMember,
    updateMemberDetails,
    deleteMember,
    freezeMemberMembership,
    unfreezeMemberMembership,
    exitMemberGym,
    recordOwnerPayment,
    sendFeeReminder,
    saveDietPlan,
    deleteDietPlan,
    saveProduct,
    deleteProduct,
    scanGymQrCheckIn,
    enrollMembership,
    submitMemberRenewalPayment,
    switchMemberSlot,
    addReview,
    markNotificationRead,
    markAllNotificationsRead,
    customerMembership,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
