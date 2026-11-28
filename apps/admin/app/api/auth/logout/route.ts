import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, revokeSession } from "@aquacare/db";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  await revokeSession(token);
  cookieStore.delete(ADMIN_COOKIE_NAME);
  return Response.json({ ok: true });
}
