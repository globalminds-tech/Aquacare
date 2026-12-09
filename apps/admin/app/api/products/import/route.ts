export async function POST() {
  return Response.json({ error: "CSV import has been disabled" }, { status: 410 });
}
