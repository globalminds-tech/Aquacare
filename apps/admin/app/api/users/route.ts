export async function POST() {
  return Response.json(
    { error: "Single admin mode: creating additional admin accounts is disabled" },
    { status: 403 }
  );
}

export async function PATCH() {
  return Response.json(
    { error: "Single admin mode: modifying admin accounts is disabled" },
    { status: 403 }
  );
}
