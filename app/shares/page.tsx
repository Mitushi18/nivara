
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Share = {
  id: string;
  company_name: string;
  symbol: string | null;
  exchange: string | null;
  quantity: number;
  average_buy_price: number;
  current_price: number;
  price_updated_at: string | null;
};

type StockInfo = {
  company: string;
  symbol: string;
  exchange: string;
  current_price: number;
  currency: string;
  price_updated_at: string;
  provider: string;
};

export default function SharesPage() {
  const supabase = createClient();
  const router = useRouter();

  const [shares, setShares] = useState<Share[]>([]);
  const [company, setCompany] = useState("");
  const [quantity, setQuantity] = useState("");
  const [averageBuyPrice, setAverageBuyPrice] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const sharesRef = useRef<Share[]>([]);
  const refreshingRef = useRef(false);

  useEffect(() => {
    sharesRef.current = shares;
  }, [shares]);

  async function loadShares() {
    const { data: auth } = await supabase.auth.getUser();

    if (!auth.user) {
      router.push("/login");
      return;
    }

    const { data, error } = await supabase
      .from("share_holdings")
      .select("*")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setShares((data || []) as Share[]);
    }

    setLoading(false);
  }

  async function refreshPrices() {
    if (refreshingRef.current || sharesRef.current.length === 0) return;

    refreshingRef.current = true;

    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        router.push("/login");
        return;
      }

      const holdings = [...sharesRef.current];

      await Promise.all(
        holdings.map(async (share) => {
          try {
            const response = await fetch(
              `/api/shares?company=${encodeURIComponent(
                share.symbol || share.company_name
              )}`,
              { cache: "no-store" }
            );

            const stock = (await response.json()) as StockInfo & {
              error?: string;
            };

            if (!response.ok || !Number.isFinite(Number(stock.current_price))) {
              console.error(
                `Could not refresh ${share.company_name}:`,
                stock.error || "Invalid price response"
              );
              return;
            }

            const updatedAt = stock.price_updated_at || new Date().toISOString();

            const { error: updateError } = await supabase
              .from("share_holdings")
              .update({
                company_name: stock.company,
                symbol: stock.symbol,
                exchange: stock.exchange,
                current_price: Number(stock.current_price),
                price_updated_at: updatedAt,
                updated_at: new Date().toISOString(),
              })
              .eq("id", share.id)
              .eq("user_id", auth.user.id);

            if (updateError) {
              console.error(
                `Could not save price for ${share.company_name}:`,
                updateError.message
              );
              return;
            }

            // Update the visible page immediately; totals and P/L recalculate from state.
            setShares((current) =>
              current.map((item) =>
                item.id === share.id
                  ? {
                      ...item,
                      company_name: stock.company,
                      symbol: stock.symbol,
                      exchange: stock.exchange,
                      current_price: Number(stock.current_price),
                      price_updated_at: updatedAt,
                    }
                  : item
              )
            );
          } catch (error) {
            console.error(`Price refresh failed for ${share.company_name}:`, error);
          }
        })
      );
    } finally {
      refreshingRef.current = false;
    }
  }

  useEffect(() => {
    loadShares();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshPrices();
      }
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  function resetForm() {
    setCompany("");
    setQuantity("");
    setAverageBuyPrice("");
    setEditingId(null);
  }

  async function saveShare(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const qty = Number(quantity);
    const buyPrice = Number(averageBuyPrice);

    if (
      !company.trim() ||
      !Number.isFinite(qty) ||
      qty <= 0 ||
      !Number.isFinite(buyPrice) ||
      buyPrice <= 0
    ) {
      setError(
        "Enter a valid company name, quantity and purchase price."
      );
      return;
    }

    setSaving(true);

    try {
      const { data: auth } = await supabase.auth.getUser();

      if (!auth.user) {
        router.push("/login");
        return;
      }

      const response = await fetch(
        `/api/shares?company=${encodeURIComponent(company.trim())}`,
        { cache: "no-store" }
      );

      const stockResult = await response.json();

      if (!response.ok) {
        throw new Error(
          stockResult.error || "Unable to identify this stock."
        );
      }

      const stock = stockResult as StockInfo;

      const record = {
        company_name: stock.company,
        symbol: stock.symbol,
        exchange: stock.exchange,
        quantity: qty,
        average_buy_price: buyPrice,
        current_price: stock.current_price,
        price_updated_at: stock.price_updated_at,
        updated_at: new Date().toISOString(),
      };

      const result = editingId
        ? await supabase
            .from("share_holdings")
            .update(record)
            .eq("id", editingId)
            .eq("user_id", auth.user.id)
            .select("id")
        : await supabase
            .from("share_holdings")
            .insert({
              ...record,
              user_id: auth.user.id,
            })
            .select("id");

      if (result.error) {
        throw new Error(result.error.message);
      }

      if (!result.data?.length) {
        throw new Error("Unable to save this share. Please try again.");
      }

      setSuccess(
        `${stock.company} identified as ${stock.symbol} (${stock.exchange}).`
      );

      resetForm();
      await loadShares();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  function editShare(share: Share) {
    setEditingId(share.id);
    setCompany(share.company_name);
    setQuantity(String(share.quantity));
    setAverageBuyPrice(
      Number(share.average_buy_price) > 0
        ? String(share.average_buy_price)
        : ""
    );
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteShare(id: string) {
    if (!window.confirm("Delete this share holding?")) return;

    const { data: auth } = await supabase.auth.getUser();

    if (!auth.user) {
      router.push("/login");
      return;
    }

    const { error } = await supabase
      .from("share_holdings")
      .delete()
      .eq("id", id)
      .eq("user_id", auth.user.id);

    if (error) {
      setError(error.message);
    } else {
      await loadShares();
    }
  }

  const totalCurrentValue = shares.reduce(
    (sum, share) =>
      sum + Number(share.quantity) * Number(share.current_price || 0),
    0
  );

  const sharesWithPurchasePrice = shares.filter(
    (share) => Number(share.average_buy_price) > 0
  );

  const totalInvestmentCost = sharesWithPurchasePrice.reduce(
    (sum, share) =>
      sum +
      Number(share.quantity) * Number(share.average_buy_price),
    0
  );

  const totalKnownCurrentValue = sharesWithPurchasePrice.reduce(
    (sum, share) =>
      sum + Number(share.quantity) * Number(share.current_price || 0),
    0
  );

  const totalProfitLoss =
    totalKnownCurrentValue - totalInvestmentCost;

  const totalProfitLossPercentage =
    totalInvestmentCost > 0
      ? (totalProfitLoss / totalInvestmentCost) * 100
      : 0;

  const formatMoney = (value: number) =>
    value.toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-6">

        <div>
          <Link href="/dashboard" className="text-sm text-blue-600">
            ← Back to Dashboard
          </Link>

          <h1 className="mt-3 text-3xl font-bold text-slate-900">
            Shares Tracker
          </h1>

          <p className="mt-1 text-slate-500">
            Track your Indian stock portfolio and investment returns.
          </p>
        </div>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Current Portfolio Value
            </p>
            <h2 className="mt-2 text-2xl font-bold">
              {formatMoney(totalCurrentValue)}
            </h2>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Total Investment Cost
            </p>
            <h2 className="mt-2 text-2xl font-bold">
              {formatMoney(totalInvestmentCost)}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Includes holdings with purchase prices entered.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm sm:col-span-2">
            <p className="text-sm text-slate-500">
              Overall Profit / Loss
            </p>

            {totalInvestmentCost > 0 ? (
              <>
                <h2
                  className={`mt-2 text-3xl font-bold ${
                    totalProfitLoss >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {totalProfitLoss >= 0 ? "+" : ""}
                  {formatMoney(totalProfitLoss)}
                </h2>

                <p
                  className={`mt-1 text-sm font-medium ${
                    totalProfitLoss >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {totalProfitLossPercentage >= 0 ? "+" : ""}
                  {totalProfitLossPercentage.toFixed(2)}%
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                Enter purchase prices to calculate Profit / Loss.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-semibold">
            {editingId ? "Edit Share" : "Add New Share"}
          </h2>

          <form onSubmit={saveShare} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Company Name
              </label>

              <input
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Reliance Industries"
                className="w-full rounded-xl border p-3"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Number of Shares
              </label>

              <input
                required
                type="number"
                min="0.0001"
                step="0.0001"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 10"
                className="w-full rounded-xl border p-3"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Average Purchase Price per Share (₹)
              </label>

              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={averageBuyPrice}
                onChange={(e) => setAverageBuyPrice(e.target.value)}
                placeholder="e.g. 1250"
                className="w-full rounded-xl border p-3"
              />

              <p className="mt-1 text-xs text-slate-400">
                Enter the average price you paid for each share.
              </p>
            </div>

            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}

            {success && (
              <p className="text-sm text-green-600">{success}</p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-6 py-3 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving
                  ? "Finding Stock and Saving..."
                  : editingId
                    ? "Update Share"
                    : "Add Share"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border px-6 py-3"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-semibold">
            My Share Holdings
          </h2>

          {loading ? (
            <p className="text-slate-500">Loading shares...</p>
          ) : shares.length === 0 ? (
            <p className="text-slate-500">
              No shares added yet. Add your first holding above.
            </p>
          ) : (
            <div className="space-y-4">
              {shares.map((share) => {
                const qty = Number(share.quantity);
                const currentPrice = Number(share.current_price || 0);
                const buyPrice = Number(share.average_buy_price || 0);

                const currentValue = qty * currentPrice;
                const investmentCost = qty * buyPrice;
                const profitLoss = currentValue - investmentCost;

                const profitLossPercentage =
                  investmentCost > 0
                    ? (profitLoss / investmentCost) * 100
                    : 0;

                const hasBuyPrice = buyPrice > 0;

                return (
                  <div
                    key={share.id}
                    className="rounded-xl border p-4"
                  >
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold">
                          {share.company_name}
                        </h3>

                        <p className="text-sm text-slate-500">
                          {share.symbol || "Symbol unavailable"} ·{" "}
                          {share.exchange || "Exchange unavailable"}
                        </p>
                      </div>

                      <p className="text-lg font-semibold">
                        {formatMoney(currentValue)}
                      </p>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                      <div>
                        <p className="text-sm text-slate-500">
                          Quantity
                        </p>
                        <p className="mt-1 font-medium">{qty}</p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Purchase Price
                        </p>
                        <p className="mt-1 font-medium">
                          {hasBuyPrice
                            ? formatMoney(buyPrice)
                            : "Not entered"}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Latest Share Price
                        </p>
                        <p className="mt-1 font-medium">
                          {formatMoney(currentPrice)}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Investment Cost
                        </p>
                        <p className="mt-1 font-medium">
                          {hasBuyPrice
                            ? formatMoney(investmentCost)
                            : "Not available"}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Current Value
                        </p>
                        <p className="mt-1 font-medium">
                          {formatMoney(currentValue)}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Profit / Loss
                        </p>

                        {hasBuyPrice ? (
                          <div
                            className={`mt-1 font-semibold ${
                              profitLoss >= 0
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >
                            <p>
                              {profitLoss >= 0 ? "+" : ""}
                              {formatMoney(profitLoss)}
                            </p>
                            <p className="text-xs">
                              {profitLossPercentage >= 0 ? "+" : ""}
                              {profitLossPercentage.toFixed(2)}%
                            </p>
                          </div>
                        ) : (
                          <p className="mt-1 text-sm text-amber-600">
                            Edit to enter price
                          </p>
                        )}
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-slate-400">
                      Price fetched:{" "}
                      {share.price_updated_at
                        ? new Date(share.price_updated_at).toLocaleString(
                            "en-IN"
                          )
                        : "Not available"}
                    </p>

                    <div className="mt-4 flex gap-3">
                      <button
                        type="button"
                        onClick={() => editShare(share)}
                        className="rounded-lg border px-4 py-2 text-sm"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteShare(share.id)}
                        className="rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <p className="text-xs text-slate-400">
          Prices are checked every 15 seconds while this page is open and visible.
          Market data comes from an unofficial source and may be delayed; this is
          not guaranteed real-time exchange data. Background refresh while the
          page is closed is not configured.
        </p>
      </div>
    </main>
  );
}
