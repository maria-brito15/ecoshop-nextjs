// Error and empty messages shared by the islands (spec 018).
import type { ReactNode } from "react";
import Icon from "./Icon";

export function ErrorNotice({ title = "Something went wrong", children }: { title?: string; children: ReactNode }) {
  return (
    <div role="alert" className="panel flex items-start gap-3 border-[var(--color-error)] p-4">
      <Icon name="alert" className="mt-0.5 text-[var(--color-error)]" />
      <div>
        <strong className="block">{title}</strong>
        <div className="text-[var(--color-text-secondary)]">{children}</div>
      </div>
    </div>
  );
}

export function EmptyNotice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="panel flex flex-col items-start gap-4 border-dashed p-8 md:p-12">
      <h3 className="text-2xl">{title}</h3>
      {children}
    </div>
  );
}
