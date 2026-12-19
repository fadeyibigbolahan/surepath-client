import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import api, { initializeCsrf, clearCsrfToken } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  // Restore an existing staff session.
  const restoreSession = useCallback(async () => {
    try {
      setAuthError("");

      // Refresh CSRF cookie and synchronize its token.
      await initializeCsrf(true);

      const response = await api.get("/auth/me");

      setUser(response.data.user);
    } catch (error) {
      setUser(null);

      if (error.response?.status === 401) {
        // No valid staff session.
        setAuthError("");
      } else {
        console.error("Session restoration error:", error);

        setAuthError(
          error.response?.data?.message ||
            "Unable to connect to PATH. Please check that the server is running.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  // Staff login.
  const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);

    setUser(response.data.user);
    setAuthError("");

    return response.data;
  };

  // Staff logout.
  const logout = async () => {
    await api.post("/auth/logout");

    setUser(null);
    clearCsrfToken();
    setAuthError("");
  };

  const changePassword = async (payload) => {
    const response = await api.post("/auth/change-password", payload);

    setUser(null);
    clearCsrfToken();

    return response.data;
  };

  const value = {
    user,
    loading,
    authError,
    isAuthenticated: Boolean(user),
    login,
    logout,
    changePassword,
    restoreSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}
