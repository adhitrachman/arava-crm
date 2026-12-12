import { NextResponse } from "next/server";
import { deleteCatalogItem } from "@/lib/db";

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  await deleteCatalogItem(Number(id));
  return NextResponse.json({ ok: true });
}
