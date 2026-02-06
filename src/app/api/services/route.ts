import { NextResponse } from "next/server";
import { getServiceTypes } from "@/lib/pricing";

export async function GET() {
  return NextResponse.json(getServiceTypes());
}
