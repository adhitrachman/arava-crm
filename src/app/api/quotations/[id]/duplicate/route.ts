import { NextResponse } from "next/server";
import { duplicateQuotation } from "@/lib/db";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const copy = await duplicateQuotation(Number(id), body.city);
  if (!copy) return NextResponse.json({ error: "Quotation tidak ditemukan" }, { status: 404 });
  return NextResponse.json(copy, { status: 201 });
}
