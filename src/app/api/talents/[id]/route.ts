import { NextResponse } from "next/server";
import { deleteTalent } from "@/lib/db";

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  await deleteTalent(Number(id));
  return NextResponse.json({ ok: true });
}
