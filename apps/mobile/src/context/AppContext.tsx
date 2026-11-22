import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren
} from 'react';
import { themes, type Theme, type ThemeName } from '../constants/theme';
import { getNextLanguage, type Language } from '../constants/translations';
import { login as loginWithApi, logout as logoutFromApi, me, refresh } from '../services/authApi';
import { clearTokens, hasStoredTokens } from '../services/tokenStorage';
import { setSessionExpiredHandler } from '../services/http';
import type { AuthUser, UserRole } from '../types/api';
import type { StudentProfile } from '../types/student';

const LEGACY_ACCOUNT_STORAGE_KEY = '@campus/account';
const LEGACY_SESSION_STORAGE_KEY = '@campus/session';
const PROFILE_STORAGE_KEY = '@campus/profile';

const createEmptyProfile = (fullName = ''): StudentProfile => ({
  fullName,
  photoUri: null,
  iin: '',
  studentId: '',
  birthDate: '',
  gender: 'male',
  group: '',
  course: 1,
  studyForm: 'fullTime',
  studyLanguage: 'ru',
  specialty: '',
  institute: '',
  department: '',
  academicStatus: 'studying'
});

type AppContextValue = {
  themeName: ThemeName;
  theme: Theme;
  toggleTheme: () => void;
  language: Language;
  toggleLanguage: () => void;
  user: AuthUser | null;
  role: UserRole | null;
  profile: StudentProfile;
  updateProfile: (partial: Partial<StudentProfile>) => Promise<void>;
  isAuthLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<StudentProfile>(() => createEmptyProfile());
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [themeName, setThemeName] = useState<ThemeName>('dark');
  const [language, setLanguage] = useState<Language>('ru');
  const theme = themes[themeName];

  useEffect(() => {
    let active = true;

    setSessionExpiredHandler(() => {
      if (active) {
        setUser(null);
      }
    });

    const restoreSession = async (): Promise<void> => {
      try {
        await AsyncStorage.multiRemove([
          LEGACY_ACCOUNT_STORAGE_KEY,
          LEGACY_SESSION_STORAGE_KEY
        ]);

        const storedProfile = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
        let savedProfile: StudentProfile | null = null;
        if (storedProfile) {
          try {
            savedProfile = JSON.parse(storedProfile) as StudentProfile;
          } catch {
            await AsyncStorage.removeItem(PROFILE_STORAGE_KEY);
          }
        }

        let restoredUser: AuthUser | null = null;
        if (await hasStoredTokens()) {
          try {
            restoredUser = await me({ retryOnUnauthorized: false });
          } catch {
            try {
              const session = await refresh();
              restoredUser = session.user;
            } catch {
              await clearTokens();
            }
          }
        }

        if (active) {
          setProfile(savedProfile ?? createEmptyProfile(restoredUser?.email ?? ''));
          setUser(restoredUser);
        }
      } catch {
        console.error('Failed to restore the saved profile or mobile session.');
        if (active) {
          setProfile(createEmptyProfile());
          setUser(null);
        }
      } finally {
        if (active) {
          setIsAuthLoading(false);
        }
      }
    };

    void restoreSession();
    return () => {
      active = false;
      setSessionExpiredHandler(null);
    };
  }, []);

  const handleLogin = async (email: string, password: string): Promise<void> => {
    const session = await loginWithApi(email, password);
    setUser(session.user);
  };

  const handleUpdateProfile = async (partial: Partial<StudentProfile>): Promise<void> => {
    const updatedProfile = { ...profile, ...partial };
    await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updatedProfile));
    setProfile(updatedProfile);
  };

  const handleLogout = async (): Promise<void> => {
    try {
      await logoutFromApi();
    } finally {
      setUser(null);
    }
  };

  const value: AppContextValue = {
    themeName,
    theme,
    toggleTheme: () => setThemeName((current) => current === 'dark' ? 'light' : 'dark'),
    language,
    toggleLanguage: () => setLanguage(getNextLanguage),
    user,
    role: user?.role ?? null,
    profile,
    updateProfile: handleUpdateProfile,
    isAuthLoading,
    login: handleLogin,
    logout: handleLogout
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error('useApp must be used within an AppProvider.');
  }

  return context;
}
