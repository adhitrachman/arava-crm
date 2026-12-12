import { NextResponse } from "next/server";
import { createProject, listProjects } from "@/lib/db";

export async function GET() {
  return NextResponse.json(await listProjects());
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.client_id || !body.name?.trim()) {
    return NextResponse.json({ error: "Client dan nama project wajib diisi" }, { status: 400 });
  }
  const project = await createProject(body);
  return NextResponse.json(project, { status: 201 });
}
