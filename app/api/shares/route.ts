
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const company = searchParams.get("company")?.trim();

    if (!company || company.length > 100) {
      return NextResponse.json(
        { error: "Enter a valid company name." },
        { status: 400 }
      );
    }

    const searchUrl = new URL(
      "https://query1.finance.yahoo.com/v1/finance/search"
    );

    searchUrl.searchParams.set("q", company);
    searchUrl.searchParams.set("quotesCount", "20");
    searchUrl.searchParams.set("newsCount", "0");

    const searchResponse = await fetch(searchUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (!searchResponse.ok) {
      throw new Error("Stock search service is unavailable.");
    }

    const searchData = await searchResponse.json();

    const matches = (searchData.quotes || []).filter(
      (item: { symbol?: string; quoteType?: string }) =>
        item.quoteType === "EQUITY" &&
        (item.symbol?.endsWith(".NS") ||
          item.symbol?.endsWith(".BO"))
    );

    // Prefer NSE. Use BSE only when NSE is unavailable.
    const selected =
      matches.find((item: { symbol: string }) =>
        item.symbol.endsWith(".NS")
      ) ||
      matches.find((item: { symbol: string }) =>
        item.symbol.endsWith(".BO")
      );

    if (!selected) {
      return NextResponse.json(
        { error: "No matching Indian NSE/BSE stock found." },
        { status: 404 }
      );
    }

    const priceUrl = new URL(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        selected.symbol
      )}`
    );

    priceUrl.searchParams.set("range", "5d");
    priceUrl.searchParams.set("interval", "1d");

    const priceResponse = await fetch(priceUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (!priceResponse.ok) {
      throw new Error("Unable to fetch the share price.");
    }

    const priceData = await priceResponse.json();
    const result = priceData.chart?.result?.[0];

    if (!result) {
      throw new Error("No market price is available for this stock.");
    }

    const closes: (number | null)[] =
      result.indicators?.quote?.[0]?.close || [];

    const latestClose = [...closes]
      .reverse()
      .find(
        (value): value is number =>
          typeof value === "number" && value > 0
      );

    const price =
      result.meta?.regularMarketPrice || latestClose;

    if (!price || price <= 0) {
      throw new Error("A valid market price is not available.");
    }

    return NextResponse.json({
      company:
        selected.longname ||
        selected.shortname ||
        company,
      symbol: selected.symbol.replace(/\.(NS|BO)$/, ""),
      exchange: selected.symbol.endsWith(".NS") ? "NSE" : "BSE",
      current_price: price,
      currency: result.meta?.currency || "INR",
      price_updated_at: new Date(
      (result.meta?.regularMarketTime || Math.floor(Date.now() / 1000)) * 1000
      ).toISOString(),
      provider: "Yahoo Finance",
    });
  } catch (error) {
    console.error("Shares API error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to identify this stock.",
      },
      { status: 500 }
    );
  }
}
