import { NextRequest, NextResponse } from "next/server";

const API_NINJAS_URL = "https://api.api-ninjas.com/v1/exercises";

// GET /api/exercises?muscle=biceps - server-side proxy to API Ninjas so the key never reaches the browser
export async function GET(req: NextRequest) {
  const apiKey = process.env.API_NINJAS_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "API_NINJAS_KEY is not configured" }, { status: 500 });
  }

  const url = new URL(API_NINJAS_URL);
  const muscle = req.nextUrl.searchParams.get("muscle");
  if (muscle) url.searchParams.set("muscle", muscle);

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "X-Api-Key": apiKey },
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Could not reach API Ninjas" }, { status: 502 });
  }

  if (!res.ok) {
    return NextResponse.json(
      { error: `API Ninjas returned ${res.status}` },
      { status: 502 }
    );
  }

  const exercises = await res.json();
  return NextResponse.json(exercises);
}
