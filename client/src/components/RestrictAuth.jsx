import useAuth from "@/hooks/useAuth";
import { Loader } from "lucide-react";
import { useEffect, useRef } from "react";
import { useNavigate, useNavigation, useSearchParams } from "react-router-dom";

function RestrictAuth({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const hasRedirectedRef = useRef(false);
  const rawRedirect = decodeURIComponent(searchParams.get("redirectTo") || "/");
  const redirectTo =
    rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "/";

  useEffect(() => {
    if (
      !isLoading &&
      isAuthenticated &&
      navigation.state === "idle" &&
      !hasRedirectedRef.current
    ) {
      hasRedirectedRef.current = true;
      navigate(redirectTo, { replace: true });
    }
  }, [isLoading, isAuthenticated, navigation.state, redirectTo, navigate]);

  if (isLoading || isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader className="animate-spin h-6 w-6 text-muted-foreground" />
      </div>
    );
  }

  return children;
}

export default RestrictAuth;
