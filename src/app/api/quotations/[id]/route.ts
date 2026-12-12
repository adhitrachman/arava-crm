import { NextResponse } from "next/server";
import { deleteQuotation, getQuotationById, saveQuotationFull } from "@/lib/db";

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const q = await getQuotationById(Number(id));
  if (!q) return NextResponse.json({ error: "Quotation tidak ditemukan" }, { status: 404 });
  return NextResponse.json(q);
}

export async function PUT(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await req.json();
  const updated = await saveQuotationFull(Number(id), body);
  if (!updated) return NextResponse.json({ error: "Quotation tidak ditemukan" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  await deleteQuotation(Number(id));
  return NextResponse.json({ ok: true });
}
