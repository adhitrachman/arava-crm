import { NextResponse } from "next/server";
import { createBlankQuotation, listQuotations } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  return NextResponse.json(await listQuotations(projectId ? Number(projectId) : undefined));
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.project_id || !body.city?.trim()) {
    return NextResponse.json({ error: "Project dan kota wajib diisi" }, { status: 400 });
  }
  const q = await createBlankQuotation({
    project_id: Number(body.project_id),
    city: body.city,
    event_date: body.event_date || "",
    venue: body.venue || "TO BE UPDATE",
  });
  return NextResponse.json(q, { status: 201 });
}
