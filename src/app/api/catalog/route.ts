import { NextResponse } from "next/server";
import { createCatalogItem, listCatalog } from "@/lib/db";

export async function GET() {
  return NextResponse.json(await listCatalog());
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.name?.trim() || !body.category_name?.trim()) {
    return NextResponse.json({ error: "Kategori dan nama item wajib diisi" }, { status: 400 });
  }
  return NextResponse.json(await createCatalogItem(body), { status: 201 });
}
