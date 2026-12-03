export async function POST() {
  return Response.json({ error: "Newsletter subscription is disabled" }, { status: 410 });
}
