import { NextRequest, NextResponse } from "next/server";
import { openai } from "@/lib/openai";
import type { Sneaker } from "@/types/sneaker";

const SYSTEM_PROMPT = `You are a sneaker expert. The user describes what they are looking for.
Respond ONLY with valid JSON, no markdown, no explanation.
Format:
{
  "sneakers": [
    {
      "name": "Nike Air Max 90",
      "brand": "Nike",
      "price_range": "$90–$130",
      "reason": "Why this fits the user (2-3 sentences)",
      "tags": ["everyday", "cushioning", "iconic"]
    }
  ]
}
Return exactly 4 sneakers.`;

type RecommendPayload = {
  sneakers: Sneaker[];
};

function extractJsonText(content: string): string {
  const trimmed = content.trim();
  const fence = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fence) return fence[1].trim();
  return trimmed;
}

function isSneaker(value: unknown): value is Sneaker {
  if (!value || typeof value !== "object") return false;
  const s = value as Record<string, unknown>;
  return (
    typeof s.name === "string" &&
    typeof s.brand === "string" &&
    typeof s.price_range === "string" &&
    typeof s.reason === "string" &&
    Array.isArray(s.tags) &&
    s.tags.every((t) => typeof t === "string")
  );
}

function parseRecommendPayload(content: string): RecommendPayload {
  const jsonText = extractJsonText(content);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("Model response was not valid JSON");
  }
  if (!parsed || typeof parsed !== "object" || !("sneakers" in parsed)) {
    throw new Error('Model response must include a "sneakers" array');
  }
  const { sneakers } = parsed as { sneakers: unknown };
  if (!Array.isArray(sneakers) || !sneakers.every(isSneaker)) {
    throw new Error("Invalid sneakers array in model response");
  }
  return { sneakers };
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (
      !body ||
      typeof body !== "object" ||
      typeof (body as { query?: unknown }).query !== "string" ||
      !(body as { query: string }).query.trim()
    ) {
      return NextResponse.json(
        { error: "Expected JSON body: { query: string }" },
        { status: 400 }
      );
    }

    const query = (body as { query: string }).query.trim();

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: query },
      ],
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0]?.message?.content ?? "";
    if (!content) {
      return NextResponse.json(
        { error: "Empty response from model" },
        { status: 500 }
      );
    }

    const result = parseRecommendPayload(content);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "An unexpected error occurred";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
