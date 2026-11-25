import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Clock, Mail, RefreshCw, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../../app/providers/AuthProvider";
import { blocksConfig } from "../../lib/blocks/config";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { ActionButton } from "../../shared/ui/ActionButton";
import { ChipList } from "../../shared/ui/Chip";
import { JsonPanel } from "../../shared/ui/JsonPanel";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Skeleton } from "../../shared/ui/Skeleton";
import { StatusPill } from "../../shared/ui/StatusPill";
import { useCurrentUser, userDisplayName, userInitials } from "./useCurrentUser";
export function ProfilePage() {
    const me = useCurrentUser();
    const { claims } = useAuth();
    const { language, t } = useT();
    const locale = dateLocale(language);
    const profile = me.data?.data;
    const name = userDisplayName(profile);
    const issuedAt = typeof claims?.iat === "number" ? new Date(claims.iat * 1000) : undefined;
    const expiresAt = typeof claims?.exp === "number" ? new Date(claims.exp * 1000) : undefined;
    return (_jsxs("section", { children: [_jsx(PageHeader, { help: t("help.profile"), title: t("profile.title"), subtitle: t("profile.subtitle"), actions: _jsx(ActionButton, { variant: "icon", onClick: () => me.refetch(), title: t("profile.refresh"), icon: _jsx(RefreshCw, { size: 18 }) }) }), me.isLoading ? (_jsxs("div", { className: "profile-card", children: [_jsx(Skeleton, { className: "skeleton-avatar-lg" }), _jsxs("div", { className: "profile-heading", children: [_jsx(Skeleton, { className: "skeleton-line-lg" }), _jsx(Skeleton, { className: "skeleton-line" })] })] })) : (_jsxs("div", { className: "profile-card", children: [_jsx("span", { className: "avatar avatar-lg", children: userInitials(profile) }), _jsxs("div", { className: "profile-heading", children: [_jsx("h3", { children: name || (me.isError ? t("profile.sessionUnavailable") : t("profile.unknownUser")) }), profile?.email ? _jsxs("span", { className: "muted", children: [_jsx(Mail, { size: 14 }), " ", profile.email] }) : null, _jsx(StatusPill, { tone: me.isSuccess ? "good" : "warn", children: me.isSuccess ? t("profile.authenticated") : t("profile.sessionUnavailable") })] })] })), _jsxs("div", { className: "grid", children: [_jsx(DetailCard, { icon: _jsx(UserRound, { size: 16 }), label: t("profile.userId"), loading: me.isLoading, value: profile?.itemId }), _jsx(DetailCard, { icon: _jsx(ShieldCheck, { size: 16 }), label: t("profile.tenantId"), value: blocksConfig.xBlocksKey }), _jsx(DetailCard, { icon: _jsx(Clock, { size: 16 }), label: t("profile.sessionExpires"), value: expiresAt?.toLocaleString(locale) })] }), _jsxs("div", { className: "panel", children: [_jsxs("div", { className: "panel-title", children: [_jsx(ShieldCheck, { size: 16 }), _jsx("span", { children: t("profile.roles") })] }), me.isLoading ? _jsx(Skeleton, { className: "skeleton-line" }) : _jsx(ChipList, { empty: t("profile.noRoles"), items: profile?.roles })] }), _jsxs("div", { className: "panel", children: [_jsxs("div", { className: "panel-title", children: [_jsx(ShieldCheck, { size: 16 }), _jsx("span", { children: t("profile.permissions", { count: profile?.permissions?.length ?? 0 }) })] }), me.isLoading ? _jsx(Skeleton, { className: "skeleton-line" }) : _jsx(ChipList, { empty: t("profile.noPermissions"), items: profile?.permissions })] }), _jsxs("div", { className: "panel", children: [_jsxs("div", { className: "panel-title", children: [_jsx(Clock, { size: 16 }), _jsx("span", { children: t("profile.session") })] }), _jsxs("div", { className: "chips", children: [_jsx("span", { className: "chip", children: t("profile.signedIn", { time: issuedAt ? issuedAt.toLocaleTimeString(locale) : t("profile.unknown") }) }), _jsx("span", { className: "chip", children: t("profile.expires", { time: expiresAt ? expiresAt.toLocaleTimeString(locale) : t("profile.unknown") }) })] })] }), _jsxs("details", { className: "raw-details", children: [_jsx("summary", { children: t("profile.raw") }), _jsx(JsonPanel, { value: profile ?? me.error ?? me.data })] })] }));
}
function DetailCard({ icon, label, loading, value }) {
    const { t } = useT();
    return (_jsxs("div", { className: "panel", children: [_jsxs("div", { className: "panel-title", children: [icon, _jsx("span", { children: label })] }), loading ? _jsx(Skeleton, { className: "skeleton-line" }) : _jsx("strong", { className: "mono", children: value || t("ui.notAvailable") })] }));
}
