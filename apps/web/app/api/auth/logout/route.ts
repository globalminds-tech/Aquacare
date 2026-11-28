import { cookies } from "next/headers";
import { revokeSession, WEB_COOKIE_NAME } from "@aquacare/db";

export async function POST() {
  const cookieStore = await cookies();
  await revokeSession(cookieStore.get(WEB_COOKIE_NAME)?.value);
  cookieStore.delete(WEB_COOKIE_NAME);
  return Response.json({ ok: true });
}
