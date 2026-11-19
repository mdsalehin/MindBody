import { Languages } from "lucide-react";
import { useT } from "../../lib/i18n/LocalizationProvider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "../../shared/ui/dropdown-menu";

// Offers English and বাংলা only (the provider filters out other tenant
// languages such as German).
export function LanguageSwitcher() {
  const { language, languages, setLanguage, t } = useT();
  if (languages.length < 2) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="icon-button" aria-label={t("layout.changeLanguage")}>
        <Languages size={18} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        {languages.map((entry) => (
          <DropdownMenuItem key={entry.code} onSelect={() => setLanguage(entry.code)}>
            {entry.name}{entry.code === language ? " \u2713" : ""}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
