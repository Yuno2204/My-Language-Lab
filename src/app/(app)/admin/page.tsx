import { requireAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  WhitelistManager,
  type WhitelistEntry,
} from "@/components/WhitelistManager";

export default async function AdminWhitelistPage() {
  const ctx = await requireAdminUser();
  const admin = createAdminClient();

  const { data: emails } = await admin
    .from("allowed_emails")
    .select("*")
    .order("created_at", { ascending: true });

  const { data: profiles } = await admin
    .from("profiles")
    .select("email, display_name");

  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.email.toLowerCase(), p])
  );

  const initialItems: WhitelistEntry[] = (emails ?? []).map((item) => {
    const profile = profileMap.get(item.email.toLowerCase());
    return {
      ...item,
      activated: Boolean(profile),
      display_name: profile?.display_name ?? null,
    };
  });

  return (
    <WhitelistManager
      currentEmail={ctx.email}
      initialItems={initialItems}
      maxSlots={5}
    />
  );
}
