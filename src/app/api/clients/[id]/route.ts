import { NextResponse } from "next/server";
import { deleteClient, updateClient } from "@/lib/db";

export async function PUT(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await req.json();
  const updated = await updateClient(Number(id), body);
  if (!updated) return NextResponse.json({ error: "Client tidak ditemukan" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  await deleteClient(Number(id));
  return NextResponse.json({ ok: true });
}
