import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Admin login", robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-5">
      <div className="w-full max-w-sm rounded-3xl bg-cream p-8 ring-1 ring-line">
        <p className="text-center font-serif text-3xl tracking-[0.12em]">KALP</p>
        <p className="mb-8 text-center text-xs tracking-[0.3em] text-muted">ADMIN</p>
        <LoginForm />
      </div>
    </main>
  );
}
