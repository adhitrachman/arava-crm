import { NextResponse } from "next/server";
import { createTalent, listTalents } from "@/lib/db";

export async function GET() {
  return NextResponse.json(await listTalents());
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.name?.trim()) {
    return NextResponse.json({ error: "Nama talent/narsum wajib diisi" }, { status: 400 });
  }
  return NextResponse.json(await createTalent(body), { status: 201 });
}
