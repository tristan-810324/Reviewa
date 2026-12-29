// Kinukuha ang kasalukuyang user (galing sa /api/auth/me) at ibinabahagi sa buong app.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../api/client.js";

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Tinatanong ang server kung sino ang naka-login. Null kung wala.
  const refresh = useCallback(async () => {
    try {
      const data = await api("/api/auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <UserContext.Provider value={{ user, setUser, loading, refresh }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
