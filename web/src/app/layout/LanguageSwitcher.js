import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Languages } from "lucide-react";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../shared/ui/dropdown-menu";
// Offers English and বাংলা only (the provider filters out other tenant
// languages such as German).
export function LanguageSwitcher() {
    const { language, languages, setLanguage, t } = useT();
    if (languages.length < 2)
        return null;
    return (_jsxs(DropdownMenu, { children: [_jsx(DropdownMenuTrigger, { className: "icon-button", "aria-label": t("layout.changeLanguage"), children: _jsx(Languages, { size: 18 }) }), _jsx(DropdownMenuContent, { align: "end", className: "min-w-[160px]", children: languages.map((entry) => (_jsxs(DropdownMenuItem, { onSelect: () => setLanguage(entry.code), children: [entry.name, entry.code === language ? " \u2713" : ""] }, entry.code))) })] }));
}
