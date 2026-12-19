import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import api, { initializeCsrf, clearCsrfToken } from "../services/api";

const MemberAuthContext = createContext(null);

export function MemberAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  // Restore an existing member session.
  const restoreSession = useCallback(async () => {
    try {
      setAuthError("");

      await initializeCsrf(true, "member");

      const response = await api.get("/member-auth/me");

      setUser(response.data.user);
      setMember(response.data.member || null);
    } catch (error) {
      setUser(null);
      setMember(null);

      if (error.response?.status === 401) {
        setAuthError("");
      } else {
        console.error("Member session restoration error:", error);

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

  // Member login.
  const login = async (credentials) => {
    const response = await api.post("/member-auth/login", credentials);

    setUser(response.data.user);
    setMember(response.data.member || null);
    setAuthError("");

    return response.data;
  };

  // Accept an invitation and create a member account.
  const acceptInvitation = async (payload) => {
    const response = await api.post("/member-auth/accept-invitation", payload);

    setUser(response.data.user);
    setMember(response.data.member || null);
    setAuthError("");

    return response.data;
  };

  // Member logout.
  const logout = async () => {
    try {
      await api.post("/member-auth/logout");
    } finally {
      setUser(null);
      setMember(null);
      clearCsrfToken("member");
      setAuthError("");
    }
  };

  const value = {
    user,
    member,
    loading,
    authError,
    isAuthenticated: Boolean(user),
    login,
    logout,
    acceptInvitation,
    restoreSession,
  };

  return (
    <MemberAuthContext.Provider value={value}>
      {children}
    </MemberAuthContext.Provider>
  );
}

export function useMemberAuth() {
  const context = useContext(MemberAuthContext);

  if (!context) {
    throw new Error("useMemberAuth must be used within a MemberAuthProvider.");
  }

  return context;
}
