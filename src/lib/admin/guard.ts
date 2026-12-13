import { redirect } from "next/navigation";
import {
  getSessionContext,
  hasModuleAccess,
  type AdminModule,
  type SessionContext,
} from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function requireAdminPage(requiredModule?: AdminModule): Promise<{
  session: SessionContext;
  supabase: ReturnType<typeof createServiceRoleClient>;
}> {
  const session = await getSessionContext();
  if (!session) {
    redirect("/admin/login");
  }
  if (!session.isAdmin) {
    redirect("/admin/login?error=unauthorized");
  }
  if (requiredModule && !hasModuleAccess(session.roles, requiredModule)) {
    redirect("/admin?error=forbidden");
  }
  const supabase = createServiceRoleClient();
  return { session, supabase };
}
