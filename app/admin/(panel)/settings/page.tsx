import { requireAdmin } from "@/lib/admin";
import { currentSettings } from "@/lib/orders";
import { PaymentSettingsForm } from "./PaymentSettingsForm";

export default async function AdminPaymentSettingsPage() {
  await requireAdmin();
  const settings = await currentSettings();

  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-4xl">Payments</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Choose which payment options customers see at checkout. Changes apply straight away.
      </p>
      <PaymentSettingsForm settings={settings} />
    </div>
  );
}
