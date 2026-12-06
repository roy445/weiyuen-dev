import { NextResponse } from "next/server";
// The login API moved in redesign v7: it now lives ONLY at
// /api/<ADMIN_LOGIN_PATH>/login (see src/lib/admin-access.ts and
// src/app/api/[secret]/login/route.ts). This old path behaves as if it
// does not exist. The file stays because snapshot pushes cannot delete
// files.
export const dynamic = "force-dynamic";
function notFound() {
  return NextResponse.json({ error: "Not found." }, { status: 404 });
}
export async function GET() { return notFound(); }
export async function POST() { return notFound(); }
export async function PUT() { return notFound(); }
export async function PATCH() { return notFound(); }
export async function DELETE() { return notFound(); }
