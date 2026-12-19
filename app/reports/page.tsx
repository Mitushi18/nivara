
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Period = "monthly" | "yearly";

type Snapshot = {
  created_at: string;
  net_worth: number;
  total_assets: number;
  total_liabilities: number;
};

type Expense = {
  id: string;
  category: string;
  amount: number;
  expense_date: string;
};

type Income = {
  id: string;
  source_name: string;
  category: string;
  amount: number;
  frequency: string;
  received_date: string | null;
  is_active: boolean;
};

type EmiPayment = {
  id: string;
  liability_id: string;
  payment_date: string;
  emi_amount: number;
  principal_amount: number;
  interest_amount: number;
  outstanding_balance: number;
};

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
  emi_enabled: boolean;
  emi_amount: number | null;
};

type ShareHolding = {
  id: string;
  company_name: string;
  symbol: string | null;
  quantity: number;
  current_price: number;
  average_buy_price: number;
};

export default function ReportsPage() {
  const router = useRouter();

  const [period, setPeriod] = useState<Period>("monthly");
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, "0")}`;
  });
  const [selectedYear, setSelectedYear] = useState(
    String(new Date().getFullYear())
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [income, setIncome] = useState<Income[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [emiPayments, setEmiPayments] = useState<EmiPayment[]>([]);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [liabilities, setLiabilities] = useState<Liability[]>([]);
  const [shares, setShares] = useState<ShareHolding[]>([]);

  const getDateRange = () => {
    if (period === "monthly") {
      const [year, month] = selectedMonth.split("-").map(Number);

      const start = `${selectedMonth}-01`;
      const endDate = new Date(year, month, 0);
      const end = `${selectedMonth}-${String(
        endDate.getDate()
      ).padStart(2, "0")}`;

      return { start, end };
    }

    const year = Number(selectedYear);

    return {
      start: `${year}-01-01`,
      end: `${year}-12-31`,
    };
  };

  useEffect(() => {
    let cancelled = false;

    const loadReport = async () => {
      setLoading(true);
      setError("");

      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { start, end } = getDateRange();

      const results = await Promise.all([
        supabase
          .from("income_sources")
          .select("*")
          .eq("user_id", user.id),

        supabase
          .from("expenses")
          .select("id, category, amount, expense_date")
          .eq("user_id", user.id)
          .gte("expense_date", start)
          .lte("expense_date", end),

        supabase
          .from("emi_payment_history")
          .select("*")
          .eq("user_id", user.id)
          .gte("payment_date", start)
          .lte("payment_date", end),

        supabase
          .from("net_worth_snapshots")
          .select(
            "created_at, net_worth, total_assets, total_liabilities"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: true }),

        supabase
          .from("assets")
          .select("id, name, category, value")
          .eq("user_id", user.id),

        supabase
          .from("bank_accounts")
          .select("id, bank_name, account_name, balance")
          .eq("user_id", user.id),

        supabase
          .from("liabilities")
          .select("id, name, category, value, emi_enabled, emi_amount")
          .eq("user_id", user.id),

        supabase
          .from("share_holdings")
          .select(
            "id, company_name, symbol, quantity, current_price, average_buy_price"
          )
          .eq("user_id", user.id),
      ]);

      if (cancelled) return;

      const failed = results.find((result) => result.error);

      if (failed?.error) {
        setError(failed.error.message);
        setLoading(false);
        return;
      }

      setIncome((results[0].data || []) as Income[]);
      setExpenses((results[1].data || []) as Expense[]);
      setEmiPayments((results[2].data || []) as EmiPayment[]);
      setSnapshots((results[3].data || []) as Snapshot[]);
      setAssets((results[4].data || []) as Asset[]);
      setBankAccounts((results[5].data || []) as BankAccount[]);
      setLiabilities((results[6].data || []) as Liability[]);
      setShares((results[7].data || []) as ShareHolding[]);

      setLoading(false);
    };

    loadReport();

    return () => {
      cancelled = true;
    };
  }, [period, selectedMonth, selectedYear, router]);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));

  const formatDate = (value: string) =>
    new Date(value + "T00:00:00").toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const { start, end } = getDateRange();

  // Recurring income is an estimate based on saved active income sources.
  const recurringMonthlyIncome = income
    .filter(
      (item) =>
        item.is_active && item.frequency !== "one_time"
    )
    .reduce((total, item) => {
      const amount = Number(item.amount || 0);

      if (item.frequency === "monthly") return total + amount;
      if (item.frequency === "quarterly") return total + amount / 3;
      if (item.frequency === "weekly")
        return total + (amount * 52) / 12;
      if (item.frequency === "yearly") return total + amount / 12;

      return total;
    }, 0);

  const periodMonths =
    period === "monthly"
      ? 1
      : 12;

  const estimatedRecurringIncome =
    recurringMonthlyIncome * periodMonths;

  const oneTimeIncome = income
    .filter(
      (item) =>
        item.frequency === "one_time" &&
        item.received_date &&
        item.received_date >= start &&
        item.received_date <= end
    )
    .reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

  const totalIncome =
    estimatedRecurringIncome + oneTimeIncome;

  const totalExpenses = expenses.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );

  const savings = totalIncome - totalExpenses;

  const savingsRate =
    totalIncome > 0
      ? (savings / totalIncome) * 100
      : 0;

  const categoryTotals = expenses.reduce(
    (result: Record<string, number>, item) => {
      result[item.category] =
        (result[item.category] || 0) +
        Number(item.amount || 0);

      return result;
    },
    {}
  );

  const categoryBreakdown = Object.entries(categoryTotals).sort(
    (a, b) => b[1] - a[1]
  );

  // Historical net-worth values come only from actual saved snapshots.
  const openingSnapshot = snapshots
    .filter((item) => item.created_at.slice(0, 10) < start)
    .at(-1);

  const closingSnapshot = snapshots
    .filter((item) => {
      const date = item.created_at.slice(0, 10);
      return date >= start && date <= end;
    })
    .at(-1);

  const openingNetWorth = openingSnapshot
    ? Number(openingSnapshot.net_worth)
    : null;

  const closingNetWorth = closingSnapshot
    ? Number(closingSnapshot.net_worth)
    : null;

  const netWorthChange =
    openingNetWorth !== null && closingNetWorth !== null
      ? closingNetWorth - openingNetWorth
      : null;

  // Current portfolio values, not historical period-end values.
  const totalAssetValue = assets.reduce(
    (total, item) => total + Number(item.value || 0),
    0
  );

  const totalBankBalance = bankAccounts.reduce(
    (total, item) => total + Number(item.balance || 0),
    0
  );

  const totalShareValue = shares.reduce(
    (total, item) =>
      total +
      Number(item.quantity || 0) *
        Number(item.current_price || 0),
    0
  );

  const totalShareInvestment = shares.reduce(
    (total, item) =>
      total +
      Number(item.quantity || 0) *
        Number(item.average_buy_price || 0),
    0
  );

  const shareProfitLoss =
    totalShareValue - totalShareInvestment;

  const totalAssets =
    totalAssetValue + totalBankBalance + totalShareValue;

  const totalLiabilities = liabilities.reduce(
    (total, item) => total + Number(item.value || 0),
    0
  );

  const currentNetWorth = totalAssets - totalLiabilities;

  const totalEmiPaid = emiPayments.reduce(
    (total, item) => total + Number(item.emi_amount || 0),
    0
  );

  const totalPrincipalPaid = emiPayments.reduce(
    (total, item) =>
      total + Number(item.principal_amount || 0),
    0
  );

  const totalInterestPaid = emiPayments.reduce(
    (total, item) =>
      total + Number(item.interest_amount || 0),
    0
  );

  const currentMonthlyEmi = liabilities.reduce(
    (total, item) =>
      total +
      (item.emi_enabled
        ? Number(item.emi_amount || 0)
        : 0),
    0
  );

  const reportTitle =
    period === "monthly"
      ? new Date(start + "T00:00:00").toLocaleDateString(
          "en-IN",
          { month: "long", year: "numeric" }
        )
      : selectedYear;

  const handlePrint = () => {
    window.print();
  };

  return (
    <main className="min-h-screen bg-[#f6f8f6] px-4 py-8 text-[#26352b] md:px-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div>
            <Link
              href="/dashboard"
              className="mb-3 inline-block text-sm text-[#64836b] hover:underline"
            >
              ← Back to Dashboard
            </Link>

            <h1 className="text-3xl font-semibold">
              Financial Reports
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Understand your income, spending, savings and wealth.
            </p>
          </div>

          <button
            onClick={handlePrint}
            disabled={loading || !!error}
            className="rounded-xl bg-[#365c43] px-6 py-3 text-sm font-semibold text-white hover:bg-[#294a35] disabled:opacity-50"
          >
            Download PDF / Print
          </button>
        </div>

        <section className="mb-6 rounded-2xl border border-[#e2e9e3] bg-white p-5 print:hidden">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setPeriod("monthly")}
              className={`rounded-lg px-5 py-2 text-sm font-medium ${
                period === "monthly"
                  ? "bg-[#365c43] text-white"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              Monthly Report
            </button>

            <button
              onClick={() => setPeriod("yearly")}
              className={`rounded-lg px-5 py-2 text-sm font-medium ${
                period === "yearly"
                  ? "bg-[#365c43] text-white"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              Yearly Report
            </button>
          </div>

          {period === "monthly" ? (
            <div>
              <label className="mb-2 block text-sm font-medium">
                Select month
              </label>

              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-lg border border-gray-200 px-4 py-2"
              />
            </div>
          ) : (
            <div>
              <label className="mb-2 block text-sm font-medium">
                Select year
              </label>

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="rounded-lg border border-gray-200 px-4 py-2"
              >
                {Array.from(
                  { length: 10 },
                  (_, index) =>
                    new Date().getFullYear() - index
                ).map((year) => (
                  <option key={year} value={String(year)}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          )}
        </section>

        {loading ? (
          <div className="rounded-2xl bg-white p-12 text-center">
            Loading your financial report...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
            <p className="font-semibold">Unable to load report</p>
            <p className="mt-2 text-sm">{error}</p>
          </div>
        ) : (
          <div id="financial-report" className="space-y-6">

            <section className="rounded-2xl bg-[#365c43] p-7 text-white">
              <p className="text-sm text-white/70">
                NIVARA FINANCIAL STATEMENT
              </p>

              <h2 className="mt-3 text-3xl font-semibold">
                {reportTitle}
              </h2>

              <p className="mt-2 text-sm text-white/75">
                Reporting period: {formatDate(start)} – {formatDate(end)}
              </p>

              <div className="mt-7 grid gap-5 sm:grid-cols-3">
                <div>
                  <p className="text-sm text-white/70">
                    Total Income
                  </p>
                  <p className="mt-1 text-2xl font-semibold">
                    {formatCurrency(totalIncome)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-white/70">
                    Total Expenses
                  </p>
                  <p className="mt-1 text-2xl font-semibold">
                    {formatCurrency(totalExpenses)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-white/70">
                    Net Savings
                  </p>
                  <p className="mt-1 text-2xl font-semibold">
                    {formatCurrency(savings)}
                  </p>
                </div>
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Total Income",
                  value: totalIncome,
                  color: "text-green-700",
                },
                {
                  label: "Total Expenses",
                  value: totalExpenses,
                  color: "text-red-600",
                },
                {
                  label: "Net Savings",
                  value: savings,
                  color:
                    savings >= 0
                      ? "text-green-700"
                      : "text-red-600",
                },
                {
                  label: "Savings Rate",
                  value: savingsRate,
                  isPercent: true,
                  color: "text-[#365c43]",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-[#e2e9e3] bg-white p-5"
                >
                  <p className="text-sm text-gray-500">
                    {item.label}
                  </p>

                  <p className={`mt-3 text-2xl font-semibold ${item.color}`}>
                    {item.isPercent
                      ? `${item.value.toFixed(1)}%`
                      : formatCurrency(item.value)}
                  </p>
                </div>
              ))}
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#e2e9e3] bg-white p-6">
                <h3 className="text-lg font-semibold">
                  Income Summary
                </h3>

                <div className="mt-5 space-y-4 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-500">
                      Estimated recurring income
                    </span>
                    <strong>
                      {formatCurrency(estimatedRecurringIncome)}
                    </strong>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-gray-500">
                      Recorded one-time income
                    </span>
                    <strong>
                      {formatCurrency(oneTimeIncome)}
                    </strong>
                  </div>

                  <div className="border-t pt-4 flex justify-between gap-3">
                    <strong>Total Income</strong>
                    <strong className="text-green-700">
                      {formatCurrency(totalIncome)}
                    </strong>
                  </div>
                </div>

                <p className="mt-4 text-xs text-gray-400">
                  Recurring income is estimated from active income
                  sources. It is not a record of actual receipts.
                </p>
              </div>

              <div className="rounded-2xl border border-[#e2e9e3] bg-white p-6">
                <h3 className="text-lg font-semibold">
                  Expense Breakdown
                </h3>

                {categoryBreakdown.length === 0 ? (
                  <p className="mt-5 text-sm text-gray-400">
                    No expenses recorded during this period.
                  </p>
                ) : (
                  <div className="mt-5 space-y-4">
                    {categoryBreakdown.map(([category, amount]) => (
                      <div key={category}>
                        <div className="mb-2 flex justify-between gap-3 text-sm">
                          <span>{category}</span>
                          <strong>{formatCurrency(amount)}</strong>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                          <div
                            className="h-full rounded-full bg-[#71977a]"
                            style={{
                              width: `${
                                totalExpenses > 0
                                  ? (amount / totalExpenses) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-[#e2e9e3] bg-white p-6">
              <h3 className="text-lg font-semibold">
                Savings Analysis
              </h3>

              <div className="mt-5 grid gap-5 sm:grid-cols-3">
                <div>
                  <p className="text-sm text-gray-500">
                    Income
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {formatCurrency(totalIncome)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Expenses
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {formatCurrency(totalExpenses)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Savings Rate
                  </p>
                  <p className="mt-2 text-xl font-semibold text-[#365c43]">
                    {savingsRate.toFixed(1)}%
                  </p>
                </div>
              </div>

              <p className="mt-5 text-sm text-gray-500">
                {savings >= 0
                  ? "Your estimated income exceeds your recorded expenses for this period."
                  : "Your recorded expenses exceed your estimated income for this period."}
              </p>
            </section>

            <section className="rounded-2xl border border-[#e2e9e3] bg-white p-6">
              <h3 className="text-lg font-semibold">
                Investment & Portfolio Summary
              </h3>

              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-sm text-gray-500">
                    Other Assets
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {formatCurrency(totalAssetValue)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Bank Balances
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {formatCurrency(totalBankBalance)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Share Market Value
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {formatCurrency(totalShareValue)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Share Profit / Loss
                  </p>
                  <p
                    className={`mt-2 text-xl font-semibold ${
                      shareProfitLoss >= 0
                        ? "text-green-700"
                        : "text-red-600"
                    }`}
                  >
                    {formatCurrency(shareProfitLoss)}
                  </p>
                </div>
              </div>

              {shares.length > 0 && (
                <div className="mt-6 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b text-gray-500">
                      <tr>
                        <th className="py-3">Company</th>
                        <th className="py-3">Quantity</th>
                        <th className="py-3">Current Value</th>
                      </tr>
                    </thead>

                    <tbody>
                      {shares.map((share) => (
                        <tr key={share.id} className="border-b last:border-0">
                          <td className="py-3 font-medium">
                            {share.company_name}
                            {share.symbol && (
                              <span className="ml-2 text-xs text-gray-400">
                                {share.symbol}
                              </span>
                            )}
                          </td>

                          <td className="py-3">
                            {Number(share.quantity)}
                          </td>

                          <td className="py-3">
                            {formatCurrency(
                              Number(share.quantity) *
                                Number(share.current_price)
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="mt-4 text-xs text-gray-400">
                Portfolio figures represent current saved values,
                not historical values at the end of the selected period.
              </p>
            </section>

            <section className="rounded-2xl border border-[#e2e9e3] bg-white p-6">
              <h3 className="text-lg font-semibold">
                Debt & EMI Summary
              </h3>

              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-sm text-gray-500">
                    Current Outstanding Debt
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {formatCurrency(totalLiabilities)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Monthly EMI Commitments
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {formatCurrency(currentMonthlyEmi)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    EMI Paid During Period
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {formatCurrency(totalEmiPaid)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Interest Paid During Period
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {formatCurrency(totalInterestPaid)}
                  </p>
                </div>
              </div>

              <div className="mt-6 border-t pt-5">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-gray-500">
                    Principal repaid during period
                  </span>
                  <strong>
                    {formatCurrency(totalPrincipalPaid)}
                  </strong>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-[#e2e9e3] bg-white p-6">
              <h3 className="text-lg font-semibold">
                Net Worth History
              </h3>

              <div className="mt-5 grid gap-5 sm:grid-cols-3">
                <div>
                  <p className="text-sm text-gray-500">
                    Opening Net Worth
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {openingNetWorth === null
                      ? "Not available"
                      : formatCurrency(openingNetWorth)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Closing Net Worth
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {closingNetWorth === null
                      ? "Not available"
                      : formatCurrency(closingNetWorth)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Change During Period
                  </p>
                  <p
                    className={`mt-2 text-xl font-semibold ${
                      netWorthChange === null
                        ? ""
                        : netWorthChange >= 0
                        ? "text-green-700"
                        : "text-red-600"
                    }`}
                  >
                    {netWorthChange === null
                      ? "Not available"
                      : formatCurrency(netWorthChange)}
                  </p>
                </div>
              </div>

              <p className="mt-5 text-xs text-gray-400">
                Opening value uses the latest saved snapshot before
                the reporting period. Closing value uses the latest
                snapshot within the period. Missing snapshots are
                not estimated.
              </p>
            </section>

            <section className="rounded-2xl border border-[#e2e9e3] bg-white p-6">
              <h3 className="text-lg font-semibold">
                Current Financial Position
              </h3>

              <div className="mt-5 space-y-4">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-gray-500">
                    Total Current Assets
                  </span>
                  <strong>{formatCurrency(totalAssets)}</strong>
                </div>

                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-gray-500">
                    Total Current Liabilities
                  </span>
                  <strong>{formatCurrency(totalLiabilities)}</strong>
                </div>

                <div className="flex justify-between gap-3 border-t pt-4">
                  <strong>Current Net Worth</strong>
                  <strong className="text-xl text-[#365c43]">
                    {formatCurrency(currentNetWorth)}
                  </strong>
                </div>
              </div>

              <p className="mt-4 text-xs text-gray-400">
                Current position is based on today's saved balances,
                not the selected historical reporting period.
              </p>
            </section>

            <footer className="rounded-2xl bg-[#edf2ed] p-5 text-center">
              <p className="font-semibold text-[#365c43]">
                Nivara — Your Wealth, Clearly.
              </p>

              <p className="mt-2 text-xs text-gray-500">
                Generated on{" "}
                {new Date().toLocaleDateString("en-IN")}
              </p>

              <p className="mt-2 text-xs text-gray-400">
                This report is based on information recorded in Nivara.
                Estimated income and current portfolio values should not
                be treated as audited financial statements.
              </p>
            </footer>

          </div>
        )}
      </div>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          body * {
            visibility: hidden;
          }

          #financial-report,
          #financial-report * {
            visibility: visible;
          }

          #financial-report {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }

          #financial-report section {
            break-inside: avoid;
            box-shadow: none !important;
          }

          @page {
            size: A4;
            margin: 12mm;
          }
        }
      `}</style>
    </main>
  );
}
