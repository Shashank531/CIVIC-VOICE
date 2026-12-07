import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  createCitizenCode,
  fetchCitizenProfile,
  loginWithCitizenCode,
  updateCitizenProfile,
  type CitizenUser,
} from "@/lib/api";

const STORAGE_KEY = "civic_voice_user_code";

interface AuthContextValue {
  user: CitizenUser | null;
  isRestoring: boolean;
  loginNew: (name: string, city?: string) => Promise<CitizenUser>;
  loginExisting: (code: string) => Promise<CitizenUser>;
  updateProfile: (displayName: string, city?: string) => Promise<CitizenUser>;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CitizenUser | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    const savedCode = localStorage.getItem(STORAGE_KEY);
    if (!savedCode) {
      setIsRestoring(false);
      return;
    }

    let cancelled = false;
    fetchCitizenProfile(savedCode)
      .then((profile) => {
        if (!cancelled) {
          setUser(profile);
        }
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem(STORAGE_KEY);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsRestoring(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const loginNew = useCallback(async (name: string, city = "") => {
    const res = await createCitizenCode(name, city);
    localStorage.setItem(STORAGE_KEY, res.user.user_code);
    setUser(res.user);
    return res.user;
  }, []);

  const loginExisting = useCallback(async (code: string) => {
    const res = await loginWithCitizenCode(code);
    localStorage.setItem(STORAGE_KEY, res.user.user_code);
    setUser(res.user);
    return res.user;
  }, []);

  const refreshUser = useCallback(async () => {
    const code = user?.user_code ?? localStorage.getItem(STORAGE_KEY);
    if (!code) return;
    try {
      const profile = await fetchCitizenProfile(code);
      setUser(profile);
    } catch {
      // Keep current session state on transient network error
    }
  }, [user?.user_code]);

  const updateProfile = useCallback(
    async (displayName: string, city = "") => {
      if (!user?.user_code) {
        throw new Error("Sign in first to update your profile.");
      }
      const updated = await updateCitizenProfile(
        user.user_code,
        displayName,
        city,
      );
      setUser(updated);
      return updated;
    },
    [user?.user_code],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isRestoring,
        loginNew,
        loginExisting,
        updateProfile,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
