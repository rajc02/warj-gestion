import type { ReactNode } from "react";

export function Tarjeta({
  children,
  className = "",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-borde bg-tarjeta p-6 ${className}`}>
      {children}
    </section>
  );
}
