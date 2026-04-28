import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL = process.env.API_URL || "http://localhost:8001";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const endpoint = searchParams.get("endpoint") || "summary";

  const allowedEndpoints: Record<string, string> = {
    summary: "/api/stats/summary",
    visits: "/api/stats/visits",
    "top-ips": "/api/stats/top-ips",
    access: "/api/stats/access",
  };

  const backendPath = allowedEndpoints[endpoint];
  if (!backendPath) {
    return NextResponse.json({ error: "Invalid endpoint" }, { status: 400 });
  }

  // Forward remaining query params
  const forwardParams = new URLSearchParams(searchParams);
  forwardParams.delete("endpoint");
  const qs = forwardParams.toString();

  try {
    const res = await fetch(`${API_BASE_URL}${backendPath}${qs ? `?${qs}` : ""}`, {
      cache: "no-store",
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: "Failed to reach backend" }, { status: 502 });
  }
}
