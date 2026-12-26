import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { FALLBACK_RATES_USD } from "@/lib/converters";

const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

export async function GET() {
  const base = "USD";

  try {
    const cached = await prisma.rateCache.findUnique({ where: { base } });
    if (cached && Date.now() - cached.fetchedAt.getTime() < CACHE_TTL_MS) {
      return NextResponse.json({
        base,
        rates: JSON.parse(cached.ratesJson) as Record<string, number>,
        updatedAt: cached.fetchedAt.toISOString(),
        source: "cache",
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: controller.signal,
      cache: "no-store",
    }).finally(() => clearTimeout(timer));

    if (res.ok) {
      const data = (await res.json()) as {
        result?: string;
        rates?: Record<string, number>;
      };
      if (data.result === "success" && data.rates && typeof data.rates.IDR === "number") {
        const now = new Date();
        await prisma.rateCache.upsert({
          where: { base },
          create: {
            base,
            ratesJson: JSON.stringify(data.rates),
            fetchedAt: now,
          },
          update: {
            ratesJson: JSON.stringify(data.rates),
            fetchedAt: now,
          },
        });

        return NextResponse.json({
          base,
          rates: data.rates,
          updatedAt: now.toISOString(),
          source: "live",
        });
      }
    }

    if (cached) {
      return NextResponse.json({
        base,
        rates: JSON.parse(cached.ratesJson) as Record<string, number>,
        updatedAt: cached.fetchedAt.toISOString(),
        source: "stale-cache",
      });
    }
  } catch (err) {
    console.warn("Currency fetch fallback:", err instanceof Error ? err.message : err);
  }

  return NextResponse.json({
    base,
    rates: FALLBACK_RATES_USD,
    updatedAt: null,
    source: "fallback",
  });
}
