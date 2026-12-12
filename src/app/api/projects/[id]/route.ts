import { NextResponse } from "next/server";
import { updateProjectStatus } from "@/lib/db";

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await req.json();
  if (body.status) {
    await updateProjectStatus(Number(id), body.status);
  }
  return NextResponse.json({ ok: true });
}
