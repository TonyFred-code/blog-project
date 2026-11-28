import api, {
  clearAuthSession,
  restoreSession,
  setAuthChangeHandler,
} from "@/lib/axios.js";
import { useCallback, useEffect, useState } from "react";
import AuthContext from "./AuthContext";
import { toast } from "sonner";
import { AuthChannel } from "@/lib/authChannel";
import { AUTH_CHANNEL_DETAILS } from "@/constants/authConstants";

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setAuthChangeHandler((nextUser) => setUser(nextUser));
    return () => {
      setAuthChangeHandler(null);
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    const init = async () => {
      try {
        const data = await restoreSession();

        if (!ignore) setUser(data.user);
      } catch (error) {
        console.error(error);
        if (!ignore) {
          setUser(null);
          clearAuthSession();
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    init();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    const authChannel = new AuthChannel();

    authChannel.onmessage = (event) => {
      if (event.data.type !== AUTH_CHANNEL_DETAILS.TYPE) return;

      const nextUser = event.data.user;
      if (nextUser === null) {
        clearAuthSession();
      } else {
        setUser(nextUser);
      }
    };

    return () => authChannel.close();
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/logout");

      AuthChannel.broadcastUser(null);
      toast.success("User logged out. Come back soon.");
    } catch (error) {
      console.error("Error logging out:", error);
    }
  }, []);

  const value = { user, isAuthenticated: !!user, isLoading, logout };

  return <AuthContext value={value}>{children}</AuthContext>;
}

export default AuthProvider;
