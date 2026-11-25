import { jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect } from "react";
import { useAuth } from "../providers/AuthProvider";
import { LoadingScreen } from "../../shared/ui/LoadingScreen";
// currentPath is passed in from router state rather than read live from
// window.location.pathname: under StrictMode's dev-only double-invoked
// effects, the first invocation's pushState() already mutates
// window.location before the second invocation runs, which would nest the
// returnTo query param (e.g. /login?returnTo=%2Flogin) if read live here.
export function RequireAuth({ children, currentPath, onNavigate }) {
    const { status } = useAuth();
    useEffect(() => {
        if (status === "unauthenticated") {
            onNavigate(`/login?returnTo=${encodeURIComponent(currentPath)}`);
        }
    }, [currentPath, status, onNavigate]);
    if (status !== "authenticated")
        return _jsx(LoadingScreen, {});
    return _jsx(_Fragment, { children: children });
}
// `to` is where a signed-in person goes instead (the page they first asked for).
export function RedirectIfAuthenticated({ children, onNavigate, to = "/" }) {
    const { status } = useAuth();
    useEffect(() => {
        if (status === "authenticated")
            onNavigate(to);
    }, [status, onNavigate, to]);
    if (status === "loading" || status === "authenticated")
        return _jsx(LoadingScreen, {});
    return _jsx(_Fragment, { children: children });
}
