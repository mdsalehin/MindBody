import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Bell, CheckCheck } from "lucide-react";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../../shared/ui/dropdown-menu";
// Reference-only shell: Blocks does not expose a notifications API, so this
// renders a real, accessible menu with a static empty state rather than
// faking data against a Blocks endpoint that does not exist.
export function NotificationsMenu() {
    const { t } = useT();
    return (_jsxs(DropdownMenu, { children: [_jsx(DropdownMenuTrigger, { className: "icon-button", "aria-label": t("notifications.title"), children: _jsx(Bell, { size: 18 }) }), _jsxs(DropdownMenuContent, { align: "end", className: "min-w-[300px]", children: [_jsx(DropdownMenuLabel, { children: t("notifications.title") }), _jsx(DropdownMenuSeparator, {}), _jsxs("div", { className: "flex flex-col items-center gap-2 px-3 py-8 text-center", children: [_jsx(CheckCheck, { size: 22, className: "text-[hsl(var(--muted-foreground))]" }), _jsx("p", { className: "text-sm font-medium", children: t("notifications.emptyTitle") }), _jsx("p", { className: "text-xs text-[hsl(var(--muted-foreground))]", children: t("notifications.emptyText") })] })] })] }));
}
