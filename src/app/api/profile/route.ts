import { NextResponse } from "next/server";
import { getCompanyProfile, updateCompanyProfile } from "@/lib/db";

export async function GET() {
  return NextResponse.json(await getCompanyProfile());
}

export async function PUT(req: Request) {
  const body = await req.json();
  return NextResponse.json(await updateCompanyProfile(body));
}
