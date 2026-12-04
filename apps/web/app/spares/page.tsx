import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

async function RedirectToSpares() {
  await connection();
  return redirect("/shop?category=spares-pumps");
}

export default function SparesRedirectPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading spares...</div>}>
      <RedirectToSpares />
    </Suspense>
  );
}
