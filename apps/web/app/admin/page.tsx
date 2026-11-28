import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

async function RedirectToAdmin() {
  await connection();
  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:3001";
  return redirect(adminUrl);
}

export default function AdminRedirectPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Redirecting to AquaCare Admin...</div>}>
      <RedirectToAdmin />
    </Suspense>
  );
}
