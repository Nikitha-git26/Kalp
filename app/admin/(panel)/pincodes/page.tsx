import { requireAdmin } from "@/lib/admin";
import { secretClient } from "@/lib/supabase/clients";
import { AddPincodeForm, RemovePincodeButton } from "./PincodeForms";

// Needs the login session on every visit, so navigations here wait for the server.
export const instant = false;

export default async function AdminPincodesPage() {
  await requireAdmin();
  const { data, error } = await secretClient().from("delivery_pincodes").select("code, label").order("code");
  if (error) throw error;

  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-4xl">Fresh-flower PIN codes</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Products marked “Fresh flowers” can only be delivered to these PIN codes. Add a full 6-digit PIN (like 562149), or
        just the first digits to cover a whole area (560 covers every PIN starting with 560, which is all of Bengaluru).
      </p>

      <AddPincodeForm />

      {data.length === 0 ? (
        <p className="mt-6 text-rose">No PIN codes yet, so nobody can order fresh flowers.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line rounded-2xl bg-cream ring-1 ring-line">
          {data.map((p) => (
            <li key={p.code} className="flex items-center justify-between gap-3 px-4 py-3">
              <span>
                <span className="font-medium tabular-nums">{p.code.length < 6 ? `${p.code}xxx`.slice(0, 6) : p.code}</span>
                {p.label && <span className="ml-3 text-sm text-muted">{p.label}</span>}
              </span>
              <RemovePincodeButton code={p.code} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
