import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import {
  api, ApiError, loadSession, saveSession, clearSession, tryRefreshSession,
  updateSessionAvatar, type UserDto, type StoredSession, type AuthResponse,
} from "@/lib/api";

export type UserRole = "USER" | "OWNER" | "ADMIN" | "TENANT";

export type AppUser = UserDto & {
  token: string;
  avatarUrl?: string;
};

interface AuthContextType {
  user: AppUser | null;
  login: (username: string, password: string) => Promise<{
    success: boolean;
    error?: string;
    /** "PHONE_NOT_VERIFIED" (never completed signup's one-time OTP) or
     *  "LOGIN_OTP_REQUIRED" (password was correct — every login now needs a
     *  fresh OTP too, even for already-verified accounts). */
    code?: string;
    /** The phone number tied to `code`, when relevant. */
    identifier?: string;
  }>;
  register: (data: {
    username: string;
    email: string;
    password: string;
    fullName?: string;
    phoneNumber: string;
    role: "USER" | "TENANT" | "OWNER";
  }) => Promise<{ success: boolean; error?: string; phoneNumber?: string }>;
  /** Called by the OTP screen once phone verification returns fresh tokens — logs the user in without re-asking for a password. */
  completePhoneVerification: (auth: AuthResponse) => void;
  /** Called by the OTP screen once email verification succeeds — flips the local flag so posting a property unlocks immediately. */
  markEmailVerified: () => void;
  logout: () => Promise<void>;
  updateAvatar: (url: string) => void;
  isAuthenticated: boolean;
}

function sessionToUser(session: StoredSession): AppUser {
  return { ...session.user, token: session.accessToken, avatarUrl: session.avatarUrl };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AppUser | null>(() => {
    const session = loadSession();
    return session ? sessionToUser(session) : null;
  });

  useEffect(() => {
    tryRefreshSession().then((ok) => {
      if (ok) {
        const session = loadSession();
        if (session) setUser(sessionToUser(session));
      }
    });
  }, []);

  const login = async (username: string, password: string) => {
    try {
      const res = await api.login(username, password);
      const existing = loadSession();
      saveSession(res, existing?.avatarUrl);
      setUser(sessionToUser({ accessToken: res.accessToken, refreshToken: res.refreshToken, user: res.user, avatarUrl: existing?.avatarUrl }));
      return { success: true };
    } catch (err) {
      if (err instanceof ApiError) {
        return { success: false, error: err.message, code: err.code, identifier: err.identifier };
      }
      return { success: false, error: err instanceof Error ? err.message : "Login failed." };
    }
  };

  const register = async (data: Parameters<typeof api.register>[0]) => {
    try {
      // No session is created here on purpose — phone verification is
      // mandatory before login works, so registering just kicks off the OTP
      // and the caller (Register.tsx) routes to the verify-phone screen.
      const res = await api.register(data);
      return { success: true, phoneNumber: res.phoneNumber };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : "Registration failed." };
    }
  };

  const completePhoneVerification = (auth: AuthResponse) => {
    const existing = loadSession();
    saveSession(auth, existing?.avatarUrl);
    setUser(sessionToUser({ accessToken: auth.accessToken, refreshToken: auth.refreshToken, user: auth.user, avatarUrl: existing?.avatarUrl }));
  };

  const markEmailVerified = () => {
    const session = loadSession();
    if (session) {
      session.user = { ...session.user, emailVerified: true };
      saveSession({ accessToken: session.accessToken, refreshToken: session.refreshToken, tokenType: "Bearer", user: session.user }, session.avatarUrl);
    }
    setUser((prev) => (prev ? { ...prev, emailVerified: true } : prev));
  };

  const logout = async () => {
    await api.logout();
    clearSession();
    setUser(null);
  };

  const updateAvatar = (url: string) => {
    updateSessionAvatar(url);
    setUser((prev) => prev ? { ...prev, avatarUrl: url } : prev);
  };

  return (
      <AuthContext.Provider value={{ user, login, register, completePhoneVerification, markEmailVerified, logout, updateAvatar, isAuthenticated: !!user }}>
        {children}
      </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};