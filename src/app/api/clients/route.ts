import { NextResponse } from "next/server";
import { createClient, listClients } from "@/lib/db";

export async function GET() {
  return NextResponse.json(await listClients());
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.name?.trim()) {
    return NextResponse.json({ error: "Nama client wajib diisi" }, { status: 400 });
  }
  const client = await createClient(body);
  return NextResponse.json(client, { status: 201 });
}
