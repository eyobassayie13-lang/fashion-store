import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { getSettings } from "@/server/settings";
import { enabledOnlineProviders } from "@/server/payments";
import { formatPhone } from "@/lib/phone";
import { saveSettings } from "../actions/store";
import { ACheck, AField, AInput, Card, Flash, PageHeader, aBtn } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  await requireAdmin();
  const sp = await searchParams;
  const s = await getSettings();
  const providers = enabledOnlineProviders();
  return (
    <>
      <PageHeader title="Store settings" />
      <Flash sp={sp} />
      <form action={saveSettings} className="grid gap-6 xl:grid-cols-2">
        <Card title="Payments">
          <div className="space-y-3">
            <ACheck name="cashOnDeliveryEnabled" label="Offer pay on delivery (cash or mobile money)" defaultChecked={s.cashOnDeliveryEnabled} />
            <ACheck name="onlinePaymentEnabled" label="Offer online payment" defaultChecked={s.onlinePaymentEnabled} />
            <p className="text-xs text-muted-foreground">
              Online providers configured on the server: {providers.length ? providers.map((p) => p.label).join(", ") : "none"}. Provider credentials are set as server environment variables, never here. See docs/PAYMENTS.md.
            </p>
            <AField label="Cancel unpaid online orders after (minutes)">
              <AInput name="unpaidOrderTimeoutMinutes" type="number" min={10} defaultValue={s.unpaidOrderTimeoutMinutes} />
            </AField>
          </div>
        </Card>
        <Card title="Returns">
          <div className="space-y-3">
            <ACheck name="exchangesEnabled" label="Customers can request exchanges" defaultChecked={s.exchangesEnabled} />
            <ACheck name="refundsEnabled" label="Customers can request returns for refund" defaultChecked={s.refundsEnabled} />
            <AField label="Return window (days after delivery)">
              <AInput name="returnWindowDays" type="number" min={0} max={90} defaultValue={s.returnWindowDays} />
            </AField>
            <p className="text-xs text-muted-foreground">Make sure the Returns page says the same thing.</p>
          </div>
        </Card>
        <Card title="Customer support">
          <div className="grid gap-3 md:grid-cols-2">
            <AField label="Support phone">
              <AInput name="supportPhone" defaultValue={s.supportPhone ? formatPhone(s.supportPhone) : ""} />
            </AField>
            <AField label="Support email">
              <AInput name="supportEmail" type="email" defaultValue={s.supportEmail ?? ""} />
            </AField>
          </div>
        </Card>
        <div className="xl:col-span-2">
          <button className={aBtn}>Save settings</button>
        </div>
      </form>
    </>
  );
}
