import { NextRequest, NextResponse } from "next/server";
import { parseExerciseResults } from "@/lib/exercises";

const API_NINJAS_URL = "https://api.api-ninjas.com/v1/exercises";

// GET /api/exercises?name=squat - exercise name suggestions for the upload form.
// Runs on the server so the API Ninjas key never reaches the browser.
export async function GET(req: NextRequest) {
  const apiKey = process.env.API_NINJAS_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "API_NINJAS_KEY is not configured" }, { status: 500 });
  }

  const name = (req.nextUrl.searchParams.get("name") ?? "").trim();
  // Only plain words: keeps junk out of the request we forward
  if (name.length > 40 || !/^[a-zA-Z\s-]*$/.test(name)) {
    return NextResponse.json({ error: "name must be letters only, up to 40 characters" }, { status: 400 });
  }

  const url = new URL(API_NINJAS_URL);
  if (name) url.searchParams.set("name", name);

  let res: Response;
  try {
    res = await fetch(url, { headers: { "X-Api-Key": apiKey }, cache: "no-store" });
  } catch {
    return NextResponse.json({ error: "Could not reach API Ninjas" }, { status: 502 });
  }

  if (!res.ok) {
    return NextResponse.json({ error: `API Ninjas returned ${res.status}` }, { status: 502 });
  }

  const data = await res.json().catch(() => null);
  return NextResponse.json(parseExerciseResults(data));
}
