import type { ReactNode } from "react";
import { HelpButton } from "./HelpButton";

// `help`: the short note behind the "?" next to the title.
export function PageHeader({ actions, help, subtitle, title }: { actions?: ReactNode; help?: string; subtitle: string; title: string }) {
  return (
    <header className="page-header">
      <div className="page-header-text">
        <div className="page-title-row">
          <h2>{title}</h2>
          {help ? <HelpButton text={help} /> : null}
        </div>
        <p>{subtitle}</p>
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  );
}
