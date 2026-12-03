import type { ReactNode } from "react";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#060d18] text-slate-50 antialiased">
      {children}
    </div>
  );
}
