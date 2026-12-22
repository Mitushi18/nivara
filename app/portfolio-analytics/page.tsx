
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { createClient } from "@/lib/supabase/client";
import SubscriptionGate from "@/components/SubscriptionGate";
type Asset = {
  id: string;
  name: string;
  category: string;
  value: number;
};

type BankAccount = {
  id: string;
  bank_name: string;
  account_name: string;
  balance: number;
};

type Liability = {
  id: string;
  name: string;
  category: string;
  value: number;
};

type Share = {
  id: string;
  company_name: string;
  symbol: string | null;
  exchange: string | null;
  quantity: number;
  average_buy_price: number;
  current_price: number;
};

const COLORS = [
  "#315C43",
  "#6D9474",
  "#A5BFA5",
  "#D4A95D",
  "#8A9CA8",
  "#B58B76",
  "#82916C",
  "#A18BAF",
  "#C18C9C",
  "#789EAA",
  "#B6A27A",
];

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const percent = (value: number) => `${value.toFixed(1)}%`;

function PortfolioAnalyticsContent() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [assets, setAssets] = useState<Asset[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [liabilities, setLiabilities] = useState<Liability[]>([]);
  const [shares, setShares] = useState<Share[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      router.replace("/login");
      return;
    }

    const [assetResult, bankResult, liabilityResult, shareResult] =
      await Promise.all([
        supabase
          .from("assets")
          .select("*")
          .eq("user_id", user.id),

        supabase
          .from("bank_accounts")
          .select("*")
          .eq("user_id", user.id),

        supabase
          .from("liabilities")
          .select("*")
          .eq("user_id", user.id),

        supabase
          .from("share_holdings")
          .select("*")
          .eq("user_id", user.id),
      ]);

    const firstError =
      assetResult.error ||
      bankResult.error ||
      liabilityResult.error ||
      shareResult.error;

    if (firstError) {
      setError(firstError.message);
      setLoading(false);
      return;
    }

    setAssets((assetResult.data || []) as Asset[]);
    setBankAccounts((bankResult.data || []) as BankAccount[]);
    setLiabilities((liabilityResult.data || []) as Liability[]);
    setShares((shareResult.data || []) as Share[]);
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const analytics = useMemo(() => {
    // Stocks entered in Assets are excluded to prevent duplicate counting.
    const otherAssets = assets.filter(
      (asset) => asset.category?.toLowerCase() !== "stocks"
    );

    const assetGroups: Record<string, number> = {};

    otherAssets.forEach((asset) => {
      const category = asset.category || "Other";
      assetGroups[category] =
        (assetGroups[category] || 0) + Number(asset.value || 0);
    });

    const shareValue = shares.reduce(
      (sum, share) =>
        sum +
        Number(share.quantity || 0) *
          Number(share.current_price || 0),
      0
    );

    const shareInvestment = shares.reduce(
      (sum, share) =>
        sum +
        Number(share.quantity || 0) *
          Number(share.average_buy_price || 0),
      0
    );

    const sharesWithPurchasePrice = shares.filter(
      (share) => Number(share.average_buy_price || 0) > 0
    );

    const knownShareValue = sharesWithPurchasePrice.reduce(
      (sum, share) =>
        sum +
        Number(share.quantity || 0) *
          Number(share.current_price || 0),
      0
    );

    const knownShareInvestment = sharesWithPurchasePrice.reduce(
      (sum, share) =>
        sum +
        Number(share.quantity || 0) *
          Number(share.average_buy_price || 0),
      0
    );

    const shareProfitLoss = knownShareValue - knownShareInvestment;

    const bankTotal = bankAccounts.reduce(
      (sum, account) => sum + Number(account.balance || 0),
      0
    );

    const otherAssetTotal = otherAssets.reduce(
      (sum, asset) => sum + Number(asset.value || 0),
      0
    );

    const liabilityTotal = liabilities.reduce(
      (sum, liability) => sum + Number(liability.value || 0),
      0
    );

    const totalAssets = otherAssetTotal + shareValue + bankTotal;
    const netWorth = totalAssets - liabilityTotal;

    const allocation = [
      ...Object.entries(assetGroups).map(([name, value]) => ({
        name,
        value,
      })),
      ...(shareValue > 0
        ? [{ name: "Stocks", value: shareValue }]
        : []),
      ...(bankTotal > 0
        ? [{ name: "Bank Accounts", value: bankTotal }]
        : []),
    ].filter((item) => item.value > 0);

    const stockHoldings = shares
      .map((share) => {
        const currentValue =
          Number(share.quantity || 0) *
          Number(share.current_price || 0);

        return {
          name: share.company_name,
          symbol: share.symbol || "—",
          exchange: share.exchange || "—",
          quantity: Number(share.quantity || 0),
          currentValue,
          invested:
            Number(share.quantity || 0) *
            Number(share.average_buy_price || 0),
          profitLoss:
            Number(share.average_buy_price || 0) > 0
              ? currentValue -
                Number(share.quantity || 0) *
                  Number(share.average_buy_price || 0)
              : null,
          concentration:
            totalAssets > 0 ? (currentValue / totalAssets) * 100 : 0,
        };
      })
      .sort((a, b) => b.currentValue - a.currentValue);

    const topStock = stockHoldings[0];
    const stockConcentration =
      shareValue > 0 && topStock
        ? (topStock.currentValue / shareValue) * 100
        : 0;

    const knownProfitLoss = shareProfitLoss;
    const returnPercentage =
      knownShareInvestment > 0
        ? (knownProfitLoss / knownShareInvestment) * 100
        : 0;

    return {
      allocation,
      stockHoldings,
      totalAssets,
      liabilityTotal,
      netWorth,
      shareValue,
      shareInvestment,
      knownShareValue,
      knownShareInvestment,
      shareProfitLoss,
      returnPercentage,
      bankTotal,
      otherAssetTotal,
      stockConcentration,
      topStock,
    };
  }, [assets, bankAccounts, liabilities, shares]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f8f4] p-8">
        <p className="text-[#526454]">Loading portfolio analytics...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#f7f8f4] p-8">
        <Link href="/dashboard" className="text-[#315C43] underline">
          Back to Dashboard
        </Link>
        <p className="mt-6 text-red-600">{error}</p>
        <button
          onClick={loadData}
          className="mt-4 rounded-xl bg-[#315C43] px-5 py-3 text-white"
        >
          Try Again
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8f4] px-4 py-8 text-[#26372b] sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/dashboard"
              className="mb-3 inline-block text-sm text-[#66816a] hover:underline"
            >
              ← Back to Dashboard
            </Link>
            <h1 className="text-3xl font-semibold tracking-tight">
              Investment & Portfolio Analytics
            </h1>
            <p className="mt-2 text-sm text-[#718071]">
              Understand your investments, asset allocation and financial exposure.
            </p>
          </div>

          <button
            onClick={loadData}
            className="rounded-xl bg-[#315C43] px-5 py-3 text-sm font-medium text-white hover:bg-[#244832]"
          >
            Refresh Data
          </button>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Assets"
            value={money(analytics.totalAssets)}
            subtitle="Stocks, assets and bank accounts"
          />
          <SummaryCard
            title="Net Worth"
            value={money(analytics.netWorth)}
            subtitle="Total assets minus liabilities"
          />
          <SummaryCard
            title="Stock Portfolio"
            value={money(analytics.shareValue)}
            subtitle="Current estimated market value"
          />
          <SummaryCard
            title="Outstanding Debt"
            value={money(analytics.liabilityTotal)}
            subtitle="All recorded liabilities"
          />
        </div>

        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-[#e2e9df] bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Asset Allocation</h2>
            <p className="mt-1 text-sm text-[#7a887b]">
              Distribution across your recorded asset categories.
            </p>

            {analytics.allocation.length === 0 ? (
              <EmptyMessage />
            ) : (
              <>
                <div className="mt-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.allocation}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={105}
                        paddingAngle={3}
                      >
                        {analytics.allocation.map((item, index) => (
                          <Cell
                            key={item.name}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => money(Number(value))} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  {analytics.allocation
                    .slice()
                    .sort((a, b) => b.value - a.value)
                    .map((item) => (
                      <div key={item.name}>
                        <div className="mb-1 flex justify-between gap-3 text-sm">
                          <span>{item.name}</span>
                          <span className="font-medium">
                            {percent(
                              analytics.totalAssets > 0
                                ? (item.value / analytics.totalAssets) * 100
                                : 0
                            )}{" "}
                            · {money(item.value)}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[#edf1eb]">
                          <div
                            className="h-full rounded-full bg-[#63866a]"
                            style={{
                              width: `${
                                analytics.totalAssets > 0
                                  ? Math.min(
                                      100,
                                      (item.value / analytics.totalAssets) * 100
                                    )
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              </>
            )}
          </section>

          <section className="rounded-3xl border border-[#e2e9df] bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Investment Performance</h2>
            <p className="mt-1 text-sm text-[#7a887b]">
              Stock returns calculated from recorded purchase prices.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#f3f6f1] p-5">
                <p className="text-sm text-[#758475]">
                  Known Investment Cost
                </p>
                <p className="mt-2 text-xl font-semibold">
                  {money(analytics.knownShareInvestment)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#f3f6f1] p-5">
                <p className="text-sm text-[#758475]">
                  Current Value of Those Holdings
                </p>
                <p className="mt-2 text-xl font-semibold">
                  {money(analytics.knownShareValue)}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-[#e5ebe2] p-5">
              <p className="text-sm text-[#758475]">
                Unrealised Stock Profit / Loss
              </p>
              <p
                className={`mt-2 text-2xl font-semibold ${
                  analytics.shareProfitLoss >= 0
                    ? "text-[#39744a]"
                    : "text-red-600"
                }`}
              >
                {analytics.shareProfitLoss >= 0 ? "+" : ""}
                {money(analytics.shareProfitLoss)}
              </p>
              <p className="mt-1 text-sm text-[#829082]">
                {percent(analytics.returnPercentage)} return on known purchase cost
              </p>
            </div>

            <p className="mt-4 text-xs leading-5 text-[#829082]">
              Holdings without a recorded average purchase price are excluded
              from return calculations, but included in current portfolio value.
            </p>
          </section>
        </div>

        <section className="mb-6 rounded-3xl border border-[#e2e9df] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Stock Concentration</h2>
          <p className="mt-1 text-sm text-[#7a887b]">
            See how much of your total assets are held in each stock.
          </p>

          {analytics.stockHoldings.length === 0 ? (
            <EmptyMessage />
          ) : (
            <>
              {analytics.topStock && (
                <div className="mt-4 rounded-2xl bg-[#f3f6f1] p-4">
                  <p className="text-sm text-[#718071]">
                    Largest stock holding
                  </p>
                  <p className="mt-1 font-semibold">
                    {analytics.topStock.name}
                  </p>
                  <p className="mt-1 text-sm text-[#718071]">
                    {percent(analytics.stockConcentration)} of your stock portfolio
                  </p>
                </div>
              )}

              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#e8ede5] text-[#7a887b]">
                      <th className="pb-3 font-medium">Company</th>
                      <th className="pb-3 font-medium">Symbol</th>
                      <th className="pb-3 font-medium">Quantity</th>
                      <th className="pb-3 font-medium">Current Value</th>
                      <th className="pb-3 font-medium">Profit / Loss</th>
                      <th className="pb-3 font-medium">Asset Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.stockHoldings.map((share) => (
                      <tr
                        key={share.name + share.symbol}
                        className="border-b border-[#f0f2ed]"
                      >
                        <td className="py-4 font-medium">{share.name}</td>
                        <td className="py-4">{share.symbol}</td>
                        <td className="py-4">{share.quantity}</td>
                        <td className="py-4">{money(share.currentValue)}</td>
                        <td
                          className={`py-4 ${
                            share.profitLoss === null
                              ? "text-[#829082]"
                              : share.profitLoss >= 0
                                ? "text-[#39744a]"
                                : "text-red-600"
                          }`}
                        >
                          {share.profitLoss === null
                            ? "Purchase price missing"
                            : `${share.profitLoss >= 0 ? "+" : ""}${money(
                                share.profitLoss
                              )}`}
                        </td>
                        <td className="py-4">
                          {percent(share.concentration)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <section className="mb-6 rounded-3xl border border-[#e2e9df] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Portfolio Composition</h2>
          <p className="mt-1 text-sm text-[#7a887b]">
            Compare your main asset groups.
          </p>

          <div className="mt-5 h-72">
            {analytics.totalAssets > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { name: "Other Assets", value: analytics.otherAssetTotal },
                    { name: "Stocks", value: analytics.shareValue },
                    { name: "Bank Accounts", value: analytics.bankTotal },
                    { name: "Liabilities", value: analytics.liabilityTotal },
                  ]}
                  margin={{ top: 10, right: 20, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis tickFormatter={(value) => `₹${value / 1000}k`} />
                  <Tooltip formatter={(value) => money(Number(value))} />
                  <Bar
                    dataKey="value"
                    fill="#63866a"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyMessage />
            )}
          </div>
        </section>

        <section className="mb-6 rounded-3xl border border-[#e2e9df] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Portfolio Health Indicators</h2>
          <p className="mt-1 text-sm text-[#7a887b]">
            Informational indicators based on your recorded holdings, not
            personalised investment advice.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <HealthCard
              title="Largest Stock Exposure"
              value={percent(analytics.stockConcentration)}
              description={
                analytics.stockConcentration > 40
                  ? "A large share of your stock portfolio is in one holding."
                  : analytics.shareValue > 0
                    ? "Based on your largest individual stock holding."
                    : "Add stock holdings to calculate this indicator."
              }
            />
            <HealthCard
              title="Stock Allocation"
              value={percent(
                analytics.totalAssets > 0
                  ? (analytics.shareValue / analytics.totalAssets) * 100
                  : 0
              )}
              description="Stocks as a percentage of all recorded assets."
            />
            <HealthCard
              title="Debt to Assets"
              value={percent(
                analytics.totalAssets > 0
                  ? (analytics.liabilityTotal / analytics.totalAssets) * 100
                  : 0
              )}
              description="Outstanding liabilities divided by total assets."
            />
          </div>
        </section>

        <div className="flex flex-wrap gap-3 pb-8">
          <Link
            href="/assets"
            className="rounded-xl border border-[#dce6d9] bg-white px-5 py-3 text-sm font-medium text-[#315C43]"
          >
            Manage Assets
          </Link>
          <Link
            href="/shares"
            className="rounded-xl border border-[#dce6d9] bg-white px-5 py-3 text-sm font-medium text-[#315C43]"
          >
            Manage Shares
          </Link>
          <Link
            href="/bank-accounts"
            className="rounded-xl border border-[#dce6d9] bg-white px-5 py-3 text-sm font-medium text-[#315C43]"
          >
            Manage Bank Accounts
          </Link>
          <Link
            href="/liabilities"
            className="rounded-xl border border-[#dce6d9] bg-white px-5 py-3 text-sm font-medium text-[#315C43]"
          >
            Manage Liabilities
          </Link>
        </div>

        <p className="pb-6 text-xs leading-5 text-[#879187]">
          Data is based on your recorded Nivara entries. Stock prices may be
          delayed and are not guaranteed to be exchange-grade real-time quotes.
          Asset purchase costs and historical investment performance are not
          available for every asset category. This page is an informational
          overview, not investment advice.
        </p>
      </div>
    </main>
  );
}

function SummaryCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: string;
  subtitle: string;
}) {
  return (
    <div className="rounded-3xl border border-[#e2e9df] bg-white p-5 shadow-sm">
      <p className="text-sm text-[#788678]">{title}</p>
      <p className="mt-3 break-words text-2xl font-semibold text-[#315C43]">
        {value}
      </p>
      <p className="mt-2 text-xs text-[#899489]">{subtitle}</p>
    </div>
  );
}

function HealthCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl bg-[#f3f6f1] p-5">
      <p className="text-sm text-[#758475]">{title}</p>
      <p className="mt-2 text-2xl font-semibold text-[#315C43]">{value}</p>
      <p className="mt-2 text-xs leading-5 text-[#829082]">{description}</p>
    </div>
  );
}

function EmptyMessage() {
  return (
    <div className="flex min-h-48 items-center justify-center text-center text-sm text-[#829082]">
      No data available yet. Add your records to see analytics here.
    </div>
  );
}
export default function PortfolioAnalyticsPage() {
  return (
    <SubscriptionGate requiredPlan="plus">
      <PortfolioAnalyticsContent />
    </SubscriptionGate>
  );
}