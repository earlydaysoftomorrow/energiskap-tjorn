import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types/database";

export interface UserWithRole {
  id: string;
  email: string | null;
  displayName: string;
  role: Role;
}

/**
 * Looks up the current session's user plus its project-scoped role from
 * energiskap_tjorn.profiles. Returns null when nobody is signed in or no
 * profile row exists yet.
 */
export async function getUserWithRole(): Promise<UserWithRole | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return null;

  return {
    id: user.id,
    email: user.email ?? null,
    displayName: profile.display_name,
    role: profile.role as Role,
  };
}

export function canEdit(user: UserWithRole | null): boolean {
  return user?.role === "editor" || user?.role === "admin";
}
