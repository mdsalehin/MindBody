import { jsx as _jsx } from "react/jsx-runtime";
import { AppProviders } from "./providers/AppProviders";
import { AuthProvider } from "./providers/AuthProvider";
import { AppRouter } from "./router/routes";
export function App() {
    return (_jsx(AppProviders, { children: _jsx(AuthProvider, { children: _jsx(AppRouter, {}) }) }));
}
