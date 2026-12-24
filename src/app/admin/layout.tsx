import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { MediaPreconnect } from "@/components/ads/media-preconnect";
import { getCurrentUser } from "@/server/account";
import { isAdminEmail } from "@/server/admin";

// Every /admin page: the admin menu on top. The menu shows only for admins (ADMIN_EMAILS);
// each page still calls requireAdmin() itself (404 for everyone else).

async function AdminMenu() {
  const user = await getCurrentUser();
  return user && isAdminEmail(user.email) ? <AdminNav /> : null;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <MediaPreconnect />
      <Suspense fallback={null}>
        <AdminMenu />
      </Suspense>
      {children}
    </>
  );
}
