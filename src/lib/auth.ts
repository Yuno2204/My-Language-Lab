import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/types/database";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  displayName: string;
  role: UserRole;
  profile: Profile | null;
}

export async function getAuthenticatedContext(): Promise<AuthenticatedContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    return null;
  }

  const normalizedEmail = user.email.trim().toLowerCase();

  const { data: allowedRow, error: whitelistError } = await supabase
    .from("allowed_emails")
    .select("email, role")
    .eq("email", normalizedEmail)
    .maybeSingle();

  if (whitelistError || !allowedRow) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const displayName =
    profile?.display_name ||
    (typeof user.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : null) ||
    normalizedEmail.split("@")[0];

  return {
    userId: user.id,
    email: normalizedEmail,
    displayName,
    role: (allowedRow.role as UserRole) || "member",
    profile: (profile as Profile | null) ?? null,
  };
}

export async function requireAuthenticatedUser(): Promise<AuthenticatedContext> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login");
  }
  return ctx;
}

export async function requireAdminUser(): Promise<AuthenticatedContext> {
  const ctx = await requireAuthenticatedUser();
  if (ctx.role !== "admin") {
    redirect("/dashboard");
  }
  return ctx;
}
