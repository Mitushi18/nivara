
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { createClient } from "@/lib/supabase/client";
import SubscriptionGate from "@/components/SubscriptionGate";
type Income = {
  id: string;
  source_name: string;
  category: string;
  amount: number;
  frequency: string;
  received_date: string | null;
  is_active: boolean;
};

type Expense = {
  id: string;
  description: string;
  category: string;
  amount: number;
  expense_date: string;
};

type Budget = {
  id: string;
  category: string;
  month_start: string;
  budget_amount: number;
};

type Liability = {
  id: string;
  name: string;
  value: number;
  emi_enabled?: boolean;
  emi_amount?: number | null;
};

type BankAccount = {
  id: string;
  balance: number;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const percentage = (value: number) => `${value.toFixed(1)}%`;

function getMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getMonthlyIncome(income: Income[], monthKey: string) {
  return income.reduce((total, item) => {
    if (!item.is_active) {
      return total;
    }

    const amount = Number(item.amount || 0);

    switch (item.frequency) {
      case "monthly":
        return total + amount;
      case "quarterly":
        return total + amount / 3;
      case "weekly":
        return total + (amount * 52) / 12;
      case "yearly":
        return total + amount / 12;
      case "one_time":
        return item.received_date?.slice(0, 7) === monthKey
          ? total + amount
          : total;
      default:
        return total;
    }
  }, 0);
}

function FinancialInsightsContent() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [income, setIncome] = useState<Income[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [liabilities, setLiabilities] = useState<Liability[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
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

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);

    const fromDate = `${getMonthKey(sixMonthsAgo)}-01`;

    const [
      incomeResult,
      expenseResult,
      budgetResult,
      liabilityResult,
      bankResult,
    ] = await Promise.all([
      supabase
        .from("income_sources")
        .select("*")
        .eq("user_id", user.id),

      supabase
        .from("expenses")
        .select("*")
        .eq("user_id", user.id)
        .gte("expense_date", fromDate)
        .order("expense_date", { ascending: true }),

      supabase
        .from("monthly_budgets")
        .select("*")
        .eq("user_id", user.id),

      supabase
        .from("liabilities")
        .select("*")
        .eq("user_id", user.id),

      supabase
        .from("bank_accounts")
        .select("id, balance")
        .eq("user_id", user.id),
    ]);

    const firstError =
      incomeResult.error ||
      expenseResult.error ||
      budgetResult.error ||
      liabilityResult.error ||
      bankResult.error;

    if (firstError) {
      setError(firstError.message);
      setLoading(false);
      return;
    }

    setIncome((incomeResult.data || []) as Income[]);
    setExpenses((expenseResult.data || []) as Expense[]);
    setBudgets((budgetResult.data || []) as Budget[]);
    setLiabilities((liabilityResult.data || []) as Liability[]);
    setBankAccounts((bankResult.data || []) as BankAccount[]);
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const analysis = useMemo(() => {
    const now = new Date();
    const currentMonthKey = getMonthKey(now);

    const currentMonthExpenses = expenses.filter(
      (expense) => expense.expense_date.slice(0, 7) === currentMonthKey
    );

    const monthlyIncome = getMonthlyIncome(income, currentMonthKey);

    const monthlyExpense = currentMonthExpenses.reduce(
      (sum, expense) => sum + Number(expense.amount || 0),
      0
    );

    const monthlySavings = monthlyIncome - monthlyExpense;

    const savingsRate =
      monthlyIncome > 0
        ? (monthlySavings / monthlyIncome) * 100
        : 0;

    const monthlyEmi = liabilities.reduce(
      (sum, liability) =>
        sum +
        (liability.emi_enabled
          ? Number(liability.emi_amount || 0)
          : 0),
      0
    );

    const debtTotal = liabilities.reduce(
      (sum, liability) => sum + Number(liability.value || 0),
      0
    );

    const bankTotal = bankAccounts.reduce(
      (sum, account) => sum + Number(account.balance || 0),
      0
    );

    const debtToIncome =
      monthlyIncome > 0
        ? (monthlyEmi / monthlyIncome) * 100
        : 0;

    const emergencyMonths =
      monthlyExpense > 0 ? bankTotal / monthlyExpense : 0;

    const categoryTotals: Record<string, number> = {};

    currentMonthExpenses.forEach((expense) => {
      const category = expense.category || "Other";

      categoryTotals[category] =
        (categoryTotals[category] || 0) +
        Number(expense.amount || 0);
    });

    const categories = Object.entries(categoryTotals)
      .map(([name, value]) => ({
        name,
        value,
        share: monthlyExpense > 0
          ? (value / monthlyExpense) * 100
          : 0,
      }))
      .sort((a, b) => b.value - a.value);

    const monthlyTrend = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      const key = getMonthKey(date);

      const monthExpenses = expenses
        .filter((expense) => expense.expense_date.slice(0, 7) === key)
        .reduce(
          (sum, expense) => sum + Number(expense.amount || 0),
          0
        );

      const monthIncome = getMonthlyIncome(income, key);

      return {
        month: date.toLocaleDateString("en-IN", {
          month: "short",
          year: "2-digit",
        }),
        income: Math.round(monthIncome),
        expenses: Math.round(monthExpenses),
        savings: Math.round(monthIncome - monthExpenses),
      };
    });

    const currentBudgets = budgets.filter(
      (budget) => budget.month_start.slice(0, 7) === currentMonthKey
    );

    const budgetTotal = currentBudgets.reduce(
      (sum, budget) => sum + Number(budget.budget_amount || 0),
      0
    );

    const overBudgetCategories = currentBudgets
      .map((budget) => {
        const spent = currentMonthExpenses
          .filter(
            (expense) =>
              expense.category.toLowerCase() === budget.category.toLowerCase()
          )
          .reduce(
            (sum, expense) => sum + Number(expense.amount || 0),
            0
          );

        return {
          category: budget.category,
          budget: Number(budget.budget_amount),
          spent,
          excess: spent - Number(budget.budget_amount),
        };
      })
      .filter((item) => item.excess > 0);

    const insights: {
      title: string;
      description: string;
      type: "positive" | "warning" | "info";
    }[] = [];

    if (monthlyIncome === 0) {
      insights.push({
        title: "Add your income details",
        description:
          "Your savings rate cannot be calculated until you record your income sources.",
        type: "info",
      });
    } else if (savingsRate < 0) {
      insights.push({
        title: "Expenses exceed income",
        description:
          "Your recorded monthly expenses are higher than your estimated monthly income. Review discretionary spending and upcoming payments.",
        type: "warning",
      });
    } else if (savingsRate < 20) {
      insights.push({
        title: "Build your savings rate",
        description:
          "Your current estimated savings rate is below 20%. Look for recurring expenses that can be reduced.",
        type: "info",
      });
    } else {
      insights.push({
        title: "Positive savings progress",
        description:
          "Your estimated savings rate is at least 20%. Continue reviewing your spending and maintaining consistent savings.",
        type: "positive",
      });
    }

    if (monthlyIncome > 0 && debtToIncome > 40) {
      insights.push({
        title: "High EMI commitment",
        description:
          "Your recorded monthly EMIs exceed 40% of estimated monthly income. Review your repayment commitments before taking on additional debt.",
        type: "warning",
      });
    } else if (monthlyIncome > 0 && monthlyEmi > 0) {
      insights.push({
        title: "Monitor your EMI commitments",
        description:
          "Keep your EMI payments within a manageable portion of your monthly income.",
        type: "positive",
      });
    }

    if (monthlyExpense > 0 && emergencyMonths < 3) {
      insights.push({
        title: "Build your emergency reserve",
        description:
          "Your recorded bank balances cover less than three months of current monthly expenses. Consider gradually building a cash reserve.",
        type: "warning",
      });
    } else if (monthlyExpense > 0) {
      insights.push({
        title: "Emergency reserve coverage",
        description:
          "Your recorded bank balances cover at least three months of current monthly expenses. Check that the money is readily accessible.",
        type: "positive",
      });
    }

    if (overBudgetCategories.length > 0) {
      insights.push({
        title: "Some categories are over budget",
        description:
          `${overBudgetCategories.map((item) => item.category).join(", ")} currently exceed their recorded monthly budgets.`,
        type: "warning",
      });
    }

    if (categories[0]?.share >= 40) {
      insights.push({
        title: "Concentrated spending",
        description:
          `${categories[0].name} accounts for ${percentage(categories[0].share)} of recorded expenses this month. Review whether this spending is necessary or flexible.`,
        type: "info",
      });
    }

    if (insights.length === 0) {
      insights.push({
        title: "Keep tracking your finances",
        description:
          "Add more income, expense and budget records to unlock additional financial insights.",
        type: "info",
      });
    }

    return {
      monthlyIncome,
      monthlyExpense,
      monthlySavings,
      savingsRate,
      monthlyEmi,
      debtTotal,
      bankTotal,
      debtToIncome,
      emergencyMonths,
      categories,
      monthlyTrend,
      budgetTotal,
      overBudgetCategories,
      insights,
    };
  }, [income, expenses, budgets, liabilities, bankAccounts]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f8f4] p-8">
        <p className="text-[#526454]">Loading financial insights...</p>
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
              Advanced Financial Insights
            </h1>
            <p className="mt-2 text-sm text-[#718071]">
              Understand your cash flow, savings, debt and spending patterns.
            </p>
          </div>

          <button
            onClick={loadData}
            className="rounded-xl bg-[#315C43] px-5 py-3 text-sm font-medium text-white hover:bg-[#244832]"
          >
            Refresh Insights
          </button>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Estimated Monthly Income"
            value={money(analysis.monthlyIncome)}
            subtitle="Recurring income plus recorded one-time receipts"
          />
          <SummaryCard
            title="Current Month Expenses"
            value={money(analysis.monthlyExpense)}
            subtitle="Expenses recorded this calendar month"
          />
          <SummaryCard
            title="Estimated Monthly Savings"
            value={money(analysis.monthlySavings)}
            subtitle="Income minus recorded expenses"
          />
          <SummaryCard
            title="Savings Rate"
            value={percentage(analysis.savingsRate)}
            subtitle="Estimated savings as a share of income"
          />
        </div>

        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-[#e2e9df] bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Income vs Expenses</h2>
            <p className="mt-1 text-sm text-[#7a887b]">
              Six-month financial trend.
            </p>

            <div className="mt-5 h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analysis.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis tickFormatter={(value) => `₹${value / 1000}k`} />
                  <Tooltip formatter={(value) => money(Number(value))} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="income"
                    name="Income"
                    stroke="#315C43"
                    strokeWidth={3}
                  />
                  <Line
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="#D4A95D"
                    strokeWidth={3}
                  />
                  <Line
                    type="monotone"
                    dataKey="savings"
                    name="Savings"
                    stroke="#789EAA"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-3xl border border-[#e2e9df] bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Expense Category Breakdown</h2>
            <p className="mt-1 text-sm text-[#7a887b]">
              Where your money is going this month.
            </p>

            {analysis.categories.length === 0 ? (
              <EmptyMessage />
            ) : (
              <>
                <div className="mt-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analysis.categories.slice(0, 8)}
                      layout="vertical"
                      margin={{ left: 15, right: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" tickFormatter={(v) => `₹${v / 1000}k`} />
                      <YAxis type="category" dataKey="name" width={100} />
                      <Tooltip formatter={(value) => money(Number(value))} />
                      <Bar
                        dataKey="value"
                        name="Expenses"
                        fill="#63866a"
                        radius={[0, 7, 7, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  {analysis.categories.map((category) => (
                    <div key={category.name}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>{category.name}</span>
                        <span className="font-medium">
                          {money(category.value)} · {percentage(category.share)}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#edf1eb]">
                        <div
                          className="h-full rounded-full bg-[#63866a]"
                          style={{ width: `${category.share}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>

        <section className="mb-6 rounded-3xl border border-[#e2e9df] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Savings & Debt Indicators</h2>
          <p className="mt-1 text-sm text-[#7a887b]">
            Based on current month records and recorded balances.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <IndicatorCard
              title="Monthly EMI"
              value={money(analysis.monthlyEmi)}
              description="Total recorded EMI commitments"
            />
            <IndicatorCard
              title="Debt to Income"
              value={percentage(analysis.debtToIncome)}
              description="Monthly EMI divided by estimated income"
            />
            <IndicatorCard
              title="Emergency Fund"
              value={`${analysis.emergencyMonths.toFixed(1)} months`}
              description="Bank balances divided by current expenses"
            />
            <IndicatorCard
              title="Outstanding Debt"
              value={money(analysis.debtTotal)}
              description="Total recorded outstanding liabilities"
            />
          </div>
        </section>

        <section className="mb-6 rounded-3xl border border-[#e2e9df] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Monthly Budget Monitoring</h2>
          <p className="mt-1 text-sm text-[#7a887b]">
            Current month budget performance.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <IndicatorCard
              title="Total Monthly Budget"
              value={money(analysis.budgetTotal)}
              description="Sum of budgets for this calendar month"
            />
            <IndicatorCard
              title="Over-budget Categories"
              value={String(analysis.overBudgetCategories.length)}
              description="Categories where recorded spending exceeds budget"
            />
          </div>

          {analysis.overBudgetCategories.length > 0 && (
            <div className="mt-5 space-y-3">
              {analysis.overBudgetCategories.map((item) => (
                <div
                  key={item.category}
                  className="flex flex-wrap justify-between gap-2 rounded-xl bg-red-50 p-4 text-sm"
                >
                  <span className="font-medium text-red-800">
                    {item.category}
                  </span>
                  <span className="text-red-700">
                    Over by {money(item.excess)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mb-6 rounded-3xl border border-[#e2e9df] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Your Financial Insights</h2>
          <p className="mt-1 text-sm text-[#7a887b]">
            Rule-based observations generated from your recorded financial data.
          </p>

          <div className="mt-5 space-y-4">
            {analysis.insights.map((insight, index) => (
              <div
                key={`${insight.title}-${index}`}
                className={`rounded-2xl border p-5 ${
                  insight.type === "positive"
                    ? "border-[#d5e7d5] bg-[#f1f7f0]"
                    : insight.type === "warning"
                      ? "border-[#f0dfc7] bg-[#fff8ed]"
                      : "border-[#dce5e8] bg-[#f3f7f8]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-1 text-lg">
                    {insight.type === "positive"
                      ? "✓"
                      : insight.type === "warning"
                        ? "!"
                        : "i"}
                  </span>
                  <div>
                    <h3 className="font-semibold">{insight.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-[#718071]">
                      {insight.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap gap-3 pb-8">
          <Link
            href="/income"
            className="rounded-xl border border-[#dce6d9] bg-white px-5 py-3 text-sm font-medium text-[#315C43]"
          >
            Manage Income
          </Link>
          <Link
            href="/expenses"
            className="rounded-xl border border-[#dce6d9] bg-white px-5 py-3 text-sm font-medium text-[#315C43]"
          >
            Manage Expenses
          </Link>
          <Link
            href="/budgets"
            className="rounded-xl border border-[#dce6d9] bg-white px-5 py-3 text-sm font-medium text-[#315C43]"
          >
            Manage Budgets
          </Link>
          <Link
            href="/liabilities"
            className="rounded-xl border border-[#dce6d9] bg-white px-5 py-3 text-sm font-medium text-[#315C43]"
          >
            Manage Liabilities
          </Link>
        </div>

        <p className="pb-6 text-xs leading-5 text-[#879187]">
          These insights are estimates based on your recorded information.
          Recurring income is normalised to monthly amounts; historical
          recurring income may not represent what was actually received in
          each past month. Emergency fund coverage uses bank balances and
          current-month expenses. This page is informational and not
          personalised financial advice.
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

function IndicatorCard({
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
      <p className="mt-2 break-words text-2xl font-semibold text-[#315C43]">
        {value}
      </p>
      <p className="mt-2 text-xs leading-5 text-[#829082]">{description}</p>
    </div>
  );
}

function EmptyMessage() {
  return (
    <div className="flex min-h-48 items-center justify-center text-center text-sm text-[#829082]">
      No data available yet. Add your records to see insights here.
    </div>
  );
}

export default function FinancialInsightsPage() {
  return (
    <SubscriptionGate requiredPlan="plus">
      <FinancialInsightsContent />
    </SubscriptionGate>
  );
}