import { notFound } from "next/navigation";
// The login page moved in redesign v7: it now lives ONLY at
// /<ADMIN_LOGIN_PATH> (see src/lib/admin-access.ts). This old page
// behaves as if it does not exist. The file stays because snapshot
// pushes cannot delete files.
export default function AdminLoginPage(): never {
  notFound();
}
