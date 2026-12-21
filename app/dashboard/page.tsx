
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { createClient } from "@/lib/supabase/client";

type Asset = {
  id: string;
  name: string;
  category: string;
  value: number;
  currency: string;
};

type BankAccount = {
  id: string;
  bank_name: string;
  account_name: string;
  account_type: string;
  balance: number;
  currency: string;
};

type Liability = {
  id: string;
  name: string;
  category: string;
  value: number;
  currency: string;
  emi_enabled: boolean;
  emi_amount: number | null;
  annual_interest_rate: number | null;
  total_emi_count: number | null;
  paid_emi_count: number;
  next_emi_date: string | null;
};
type Snapshot = {
  created_at: string;
  net_worth: number;
  total_assets: number;
  total_liabilities: number;
};

type IncomeRecord = {
  id: string;
  source_name: string;
  amount: number;
  frequency: string;
  is_active: boolean;
};

type ShareHolding = {
  id: string;
  company_name: string;
  symbol: string | null;
  quantity: number;
  current_price: number;
  average_buy_price: number;
};
export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [assets, setAssets] = useState<Asset[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [liabilities, setLiabilities] = useState<Liability[]>([]);
  const [emiHistory, setEmiHistory] = useState<any[]>([]);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [incomeRecords, setIncomeRecords] = useState<IncomeRecord[]>([]);
  const [shareHoldings, setShareHoldings] = useState<ShareHolding[]>([]);
  const [financialGoals, setFinancialGoals] = useState<any[]>([]);
  const [monthlyExpenses, setMonthlyExpenses] = useState<any[]>([]);
  const [monthlyBudgets, setMonthlyBudgets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const loadDashboard = async (backgroundRefresh = false) => {
    if (!backgroundRefresh) setLoading(true);
    setErrorMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }
  const now = new Date();

const dashboardMonthStart =
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;

const lastDayOfMonth = new Date(
  now.getFullYear(),
  now.getMonth() + 1,
  0
).getDate();

const dashboardMonthEnd =
  `${dashboardMonthStart.slice(0, 7)}-${String(lastDayOfMonth).padStart(2, "0")}`;
    const [
  assetsResult,
  bankAccountsResult,
  liabilitiesResult,
  incomeResult,
  sharesResult,
  goalsResult,
  expensesResult,
  budgetsResult,
] = await Promise.all([
      supabase
        .from("assets")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),

      supabase
        .from("bank_accounts")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),

      supabase
        .from("liabilities")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),

      supabase
        .from("income_sources")
        .select("id, source_name, amount, frequency, is_active")
        .eq("user_id", user.id),

      supabase
        .from("share_holdings")
        .select("id, company_name, symbol, quantity, current_price, average_buy_price")
        .eq("user_id", user.id),
      supabase
        .from("financial_goals")
        .select("id, goal_name, target_amount, saved_amount")
        .eq("user_id", user.id),
      supabase
  .from("expenses")
.select("id, category, amount, expense_date")
.eq("user_id", user.id)
.gte(
  "expense_date",
  `${new Date(
    new Date().getFullYear(),
    new Date().getMonth() - 5,
    1
  ).getFullYear()}-${String(
    new Date(
      new Date().getFullYear(),
      new Date().getMonth() - 5,
      1
    ).getMonth() + 1
  ).padStart(2, "0")}-01`
)
.lte("expense_date", dashboardMonthEnd),

supabase
  .from("monthly_budgets")
  .select("id, category, budget_amount, month_start")
  .eq("user_id", user.id)
  .eq("month_start", dashboardMonthStart),
    ]);

    if (assetsResult.error) {
      setErrorMessage(assetsResult.error.message);
      setLoading(false);
      return;
    }

    if (bankAccountsResult.error) {
      setErrorMessage(bankAccountsResult.error.message);
      setLoading(false);
      return;
    }

    if (liabilitiesResult.error) {
      setErrorMessage(liabilitiesResult.error.message);
      setLoading(false);
      return;
    }

    if (incomeResult.error) {
      setErrorMessage(incomeResult.error.message);
      setLoading(false);
      return;
    }

    if (sharesResult.error) {
      setErrorMessage(sharesResult.error.message);
      setLoading(false);
      return;
    }
    if (goalsResult.error) {
  setErrorMessage(goalsResult.error.message);
  setLoading(false);
  return;
}
    if (expensesResult.error) {
  setErrorMessage(expensesResult.error.message);
  setLoading(false);
  return;
}

if (budgetsResult.error) {
  setErrorMessage(budgetsResult.error.message);
  setLoading(false);
  return;
}
    const loadedAssets = (assetsResult.data || []) as Asset[];
    const loadedBankAccounts = (bankAccountsResult.data || []) as BankAccount[];
    const loadedLiabilities = (liabilitiesResult.data || []) as Liability[];
    const loadedIncome = (incomeResult.data || []) as IncomeRecord[];
    const savedShares = (sharesResult.data || []) as ShareHolding[];
    const loadedGoals = goalsResult.data || [];
	setFinancialGoals(loadedGoals);
    setMonthlyExpenses(expensesResult.data || []);
setMonthlyBudgets(budgetsResult.data || []);
    // Fetch the latest available price for each saved Indian stock.
    // If a price lookup fails, keep the last successfully saved price.
    const loadedShares = await Promise.all(
      savedShares.map(async (share) => {
        try {
          const response = await fetch(
            `/api/shares?company=${encodeURIComponent(share.company_name)}`,
            { cache: "no-store" }
          );

          if (!response.ok) return share;

          const priceData = await response.json();
          const newPrice = Number(priceData.current_price);

          if (!Number.isFinite(newPrice) || newPrice <= 0) {
            return share;
          }

          const { error: priceSaveError } = await supabase
            .from("share_holdings")
            .update({
              current_price: newPrice,
              price_updated_at: priceData.price_updated_at,
            })
            .eq("id", share.id)
            .eq("user_id", user.id);

          if (priceSaveError) {
            console.error(
              `Could not save refreshed price for ${share.company_name}:`,
              priceSaveError
            );
            return share;
          }

          return {
            ...share,
            current_price: newPrice,
          };
        } catch (priceError) {
          console.error(
            `Could not refresh price for ${share.company_name}:`,
            priceError
          );
          return share;
        }
      })
    );

    setAssets(loadedAssets);
    setBankAccounts(loadedBankAccounts);
    setLiabilities(loadedLiabilities);
    const { data: emiHistoryData, error: emiHistoryError } =
  await supabase
    .from("emi_payment_history")
    .select("*")
    .eq("user_id", user.id);

if (emiHistoryError) {
  setErrorMessage(emiHistoryError.message);
  setLoading(false);
  return;
}

setEmiHistory(emiHistoryData || []);
    setIncomeRecords(loadedIncome);
    setShareHoldings(loadedShares);

    const totalSharesValue = loadedShares.reduce(
      (total, share) =>
        total +
        Number(share.quantity || 0) *
          Number(share.current_price || 0),
      0
    );

    const totalAssets =
      loadedAssets.reduce(
        (total, asset) => total + Number(asset.value || 0),
        0
      ) +
      loadedBankAccounts.reduce(
        (total, account) => total + Number(account.balance || 0),
        0
      ) +
      totalSharesValue;

    const totalLiabilities = loadedLiabilities.reduce(
      (total, liability) =>
        total + Number(liability.value || 0),
      0
    );
    const netWorth = totalAssets - totalLiabilities;

  const totalGoalTarget = financialGoals.reduce(
    (total, goal) =>
      total + Number(goal.target_amount || 0),
    0
  );

  const totalGoalSaved = financialGoals.reduce(
    (total, goal) =>
      total + Number(goal.saved_amount || 0),
    0
  );

  const goalCompletionPercentage =
    totalGoalTarget > 0
      ? Math.min(100, (totalGoalSaved / totalGoalTarget) * 100)
      : 0;

    const today = new Date();

    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const { data: existingSnapshot, error: existingError } =
      await supabase
        .from("net_worth_snapshots")
        .select("id")
        .eq("user_id", user.id)
        .gte("created_at", startOfDay.toISOString())
        .lte("created_at", endOfDay.toISOString())
        .limit(1);

    if (existingError) {
      setErrorMessage(existingError.message);
      setLoading(false);
      return;
    }

    if (!existingSnapshot || existingSnapshot.length === 0) {
      const { error: insertError } = await supabase
        .from("net_worth_snapshots")
        .insert({
          user_id: user.id,
          net_worth: netWorth,
          total_assets: totalAssets,
          total_liabilities: totalLiabilities,
        });

      if (insertError) {
        setErrorMessage(insertError.message);
        setLoading(false);
        return;
      }
    }

    const { data: snapshotData, error: snapshotError } = await supabase
      .from("net_worth_snapshots")
      .select("created_at, net_worth, total_assets, total_liabilities")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (snapshotError) {
      setErrorMessage(snapshotError.message);
      setLoading(false);
      return;
    }

    setSnapshots((snapshotData || []) as Snapshot[]);
    setLoading(false);
  };

  useEffect(() => {
    loadDashboard();

    const interval = setInterval(() => {
      loadDashboard(true);
    }, 15000);

    return () => clearInterval(interval);
  }, []);
  const handleDeleteAsset = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this asset?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("assets")
      .delete()
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    loadDashboard();
  };

  const handleDeleteBankAccount = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this bank account?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("bank_accounts")
      .delete()
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    loadDashboard();
  };

  const handleDeleteLiability = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this liability?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("liabilities")
      .delete()
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    loadDashboard();
  };

const handleMarkEmiPaid = async (liability: Liability) => {
  if (!liability.emi_enabled || !liability.emi_amount) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    router.push("/login");
    return;
  }

  const remainingEmis =
    Number(liability.total_emi_count || 0) -
    Number(liability.paid_emi_count || 0);

  if (remainingEmis <= 0) {
    alert("All EMIs have already been paid.");
    return;
  }

  const confirmed = window.confirm(
    `Confirm that you have paid the EMI of ${formatCurrency(
      Number(liability.emi_amount)
    )} for ${liability.name}?`
  );

  if (!confirmed) return;

  const balance = Number(liability.value);
  const monthlyRate =
    Number(liability.annual_interest_rate || 0) / 1200;

  const interestAmount = balance * monthlyRate;

  const principalAmount = Math.min(
    balance,
    Math.max(0, Number(liability.emi_amount) - interestAmount)
  );

  if (principalAmount <= 0 && balance > 0) {
    alert(
      "This EMI does not cover the monthly interest. Please review the EMI amount and interest rate."
    );
    return;
  }

  const newBalance = Number(
    Math.max(0, balance - principalAmount).toFixed(2)
  );

  const newPaidCount =
    Number(liability.paid_emi_count || 0) + 1;

  const allPaid =
    newPaidCount >= Number(liability.total_emi_count);

  let newNextDate: string | null = null;

  if (!allPaid && liability.next_emi_date) {
    const date = new Date(
      `${liability.next_emi_date}T12:00:00`
    );

    date.setMonth(date.getMonth() + 1);

    newNextDate = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  }

  // Use the user's local calendar date.
  const today = new Date();

  const paymentDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const roundedInterest = Number(interestAmount.toFixed(2));
  const roundedPrincipal = Number(principalAmount.toFixed(2));

  // First save the payment history.
  const { data: historyEntry, error: historyError } =
    await supabase
      .from("emi_payment_history")
      .insert({
        user_id: user.id,
        liability_id: liability.id,
        emi_number: newPaidCount,
        payment_date: paymentDate,
        emi_amount: Number(liability.emi_amount),
        principal_amount: roundedPrincipal,
        interest_amount: roundedInterest,
        outstanding_balance: newBalance,
      })
      .select("id")
      .single();

  if (historyError) {
    alert("Could not save EMI payment history: " + historyError.message);
    return;
  }

  // Update the outstanding loan balance.
  const { error: updateError } = await supabase
    .from("liabilities")
    .update({
      value: newBalance,
      paid_emi_count: newPaidCount,
      next_emi_date: newNextDate,
    })
    .eq("id", liability.id)
    .eq("user_id", user.id);

  if (updateError) {
    // Remove the history entry if the balance update fails.
    await supabase
      .from("emi_payment_history")
      .delete()
      .eq("id", historyEntry.id)
      .eq("user_id", user.id);

    alert("Could not update loan balance: " + updateError.message);
    return;
  }

  alert(
    `EMI recorded successfully!\n\n` +
    `EMI Number: ${newPaidCount}\n` +
    `Payment Date: ${paymentDate}\n` +
    `Principal Paid: ${formatCurrency(roundedPrincipal)}\n` +
    `Interest Paid: ${formatCurrency(roundedInterest)}\n` +
    `New Outstanding Balance: ${formatCurrency(newBalance)}`
  );

  await loadDashboard();
};

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f8f5] px-5 py-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-gray-600">
            Loading your wealth dashboard...
          </p>
        </div>
      </main>
    );
  }

  const sharesWithPurchasePrice = shareHoldings.filter(
    (share) => Number(share.average_buy_price) > 0
  );

  const totalShareInvestmentCost = sharesWithPurchasePrice.reduce(
    (total, share) =>
      total +
      Number(share.quantity) * Number(share.average_buy_price),
    0
  );

  const knownSharesCurrentValue = sharesWithPurchasePrice.reduce(
    (total, share) =>
      total +
      Number(share.quantity) * Number(share.current_price || 0),
    0
  );

  const totalShareProfitLoss =
    knownSharesCurrentValue - totalShareInvestmentCost;

  const shareProfitLossPercentage =
    totalShareInvestmentCost > 0
      ? (totalShareProfitLoss / totalShareInvestmentCost) * 100
      : 0;

  const totalSharesValue = shareHoldings.reduce(
    (total, share) =>
      total +
      Number(share.quantity || 0) *
        Number(share.current_price || 0),
    0
  );

  const totalAssets =
    assets.reduce(
      (total, asset) => total + Number(asset.value || 0),
      0
    ) +
    bankAccounts.reduce(
      (total, account) => total + Number(account.balance || 0),
      0
    ) +
    totalSharesValue;

  const totalLiabilities = liabilities.reduce(
    (total, liability) =>
      total + Number(liability.value || 0),
    0
  );
  const totalPrincipalRepaid = emiHistory.reduce(
  (total, payment) =>
    total + Number(payment.principal_amount || 0),
  0
);

const totalInterestPaid = emiHistory.reduce(
  (total, payment) =>
    total + Number(payment.interest_amount || 0),
  0
);

const totalEmiPaid = emiHistory.reduce(
  (total, payment) =>
    total + Number(payment.emi_amount || 0),
  0
);

const totalOutstandingLoans = liabilities
  .filter((liability) => liability.emi_enabled)
  .reduce(
    (total, liability) =>
      total + Number(liability.value || 0),
    0
  );
  const loanForecasts = liabilities
  .filter(
    (liability) =>
      liability.emi_enabled &&
      Number(liability.emi_amount || 0) > 0
  )
  .map((liability) => {
    const balance = Number(liability.value || 0);
    const emi = Number(liability.emi_amount || 0);
    const annualRate = Number(
      liability.annual_interest_rate || 0
    );
    const monthlyRate = annualRate / 12 / 100;

    let remainingBalance = balance;
    let remainingEmis = 0;
    let futureInterest = 0;

    while (
      remainingBalance > 0.01 &&
      remainingEmis < 1200
    ) {
      const interest = remainingBalance * monthlyRate;
      const principal = emi - interest;

      if (principal <= 0) {
        remainingEmis = -1;
        break;
      }

      const actualPrincipal = Math.min(
        principal,
        remainingBalance
      );

      futureInterest += interest;
      remainingBalance -= actualPrincipal;
      remainingEmis += 1;
    }

    const closureDate = new Date();
    if (remainingEmis > 0) {
      closureDate.setMonth(
        closureDate.getMonth() + remainingEmis
      );
    }

    return {
      id: liability.id,
      name: liability.name,
      remainingEmis,
      futureInterest,
      closureDate:
        remainingEmis > 0 ? closureDate : null,
    };
  });
  // Reminders include overdue EMIs and EMIs due within the next 7 days.
  const todayForEmi = new Date();
  todayForEmi.setHours(0, 0, 0, 0);

  const upcomingEmiReminders = liabilities
    .filter((liability) => {
      if (
        !liability.emi_enabled ||
        !liability.next_emi_date ||
        Number(liability.value) <= 0 ||
        Number(liability.emi_amount || 0) <= 0
      ) {
        return false;
      }

      const emiDate = new Date(`${liability.next_emi_date}T00:00:00`);
      const daysUntilEmi = Math.ceil(
        (emiDate.getTime() - todayForEmi.getTime()) / (1000 * 60 * 60 * 24)
      );

      return daysUntilEmi <= 7;
    })
    .sort(
      (a, b) =>
        new Date(a.next_emi_date || "").getTime() -
        new Date(b.next_emi_date || "").getTime()
    );

  const netWorth = totalAssets - totalLiabilities;

  const totalGoalTarget = financialGoals.reduce(
    (total, goal) =>
      total + Number(goal.target_amount || 0),
    0
  );

  const totalGoalSaved = financialGoals.reduce(
    (total, goal) =>
      total + Number(goal.saved_amount || 0),
    0
  );

  const goalCompletionPercentage =
    totalGoalTarget > 0
      ? Math.min(100, (totalGoalSaved / totalGoalTarget) * 100)
      : 0;
  const monthlyIncome = incomeRecords
    .filter((income) => income.is_active)
    .reduce((total, income) => {
      const amount = Number(income.amount || 0);

      if (income.frequency === "monthly") return total + amount;
      if (income.frequency === "quarterly") return total + amount / 3;
      if (income.frequency === "yearly") return total + amount / 12;
      if (income.frequency === "weekly") return total + (amount * 52) / 12;

      return total;
    }, 0);

  const annualIncome = monthlyIncome * 12;
  const currentMonthKey = `${new Date().getFullYear()}-${String(
  new Date().getMonth() + 1
).padStart(2, "0")}`;

const currentMonthExpenses = monthlyExpenses.filter(
  (expense) =>
    String(expense.expense_date).slice(0, 7) === currentMonthKey
);

const monthlyExpenseTotal = currentMonthExpenses.reduce(
  (total, expense) =>
    total + Number(expense.amount || 0),
  0
);
const monthlySavings = monthlyIncome - monthlyExpenseTotal;

const savingsRate =
  monthlyIncome > 0
    ? (monthlySavings / monthlyIncome) * 100
    : 0;

const totalMonthlyBudget = monthlyBudgets.reduce(
  (total, budget) =>
    total + Number(budget.budget_amount || 0),
  0
);

const budgetUtilisation =
  totalMonthlyBudget > 0
    ? (monthlyExpenseTotal / totalMonthlyBudget) * 100
    : 0;

const overBudgetCategories = monthlyBudgets.filter((budget) => {
  const categorySpent = currentMonthExpenses
    .filter((expense) => expense.category === budget.category)
    .reduce(
      (total, expense) =>
        total + Number(expense.amount || 0),
      0
    );

  return categorySpent > Number(budget.budget_amount || 0);
}).length;
const spendingTrendData = Array.from({ length: 6 }, (_, index) => {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - (5 - index));

  const monthKey = `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;

  const monthLabel = date.toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
  });

  const total = monthlyExpenses
    .filter(
      (expense) =>
        String(expense.expense_date).slice(0, 7) === monthKey
    )
    .reduce(
      (sum, expense) => sum + Number(expense.amount || 0),
      0
    );

  return {
    month: monthLabel,
    expenses: total,
  };
});
    // FINANCIAL HEALTH SCORE

  const totalBankBalance = bankAccounts.reduce(
    (total, account) =>
      total + Number(account.balance || 0),
    0
  );

  const debtRatio =
    totalAssets > 0
      ? totalLiabilities / totalAssets
      : totalLiabilities > 0
        ? 1
        : 0;

  const debtScore = Math.max(
    0,
    30 * (1 - Math.min(debtRatio, 1))
  );

 const emergencyFundMonths =
  monthlyExpenseTotal > 0
    ? totalBankBalance / monthlyExpenseTotal
    : monthlyIncome > 0
      ? totalBankBalance / monthlyIncome
      : 0;

  const emergencyFundScore = Math.min(
    30,
    (emergencyFundMonths / 6) * 30
  );

  const netWorthScore =
    totalAssets > 0 && netWorth > 0
      ? (netWorth / totalAssets) * 20
      : 0;

  const goalProgressScore =
    totalGoalTarget > 0
      ? Math.min(
          20,
          (totalGoalSaved / totalGoalTarget) * 20
        )
      : 0;

  const financialHealthScore = Math.round(
    debtScore +
      emergencyFundScore +
      netWorthScore +
      goalProgressScore
  );

  const healthScoreLabel =
    financialHealthScore >= 80
      ? "Excellent"
      : financialHealthScore >= 60
        ? "Good"
        : financialHealthScore >= 40
          ? "Fair"
          : "Needs Improvement";
  const chartData = snapshots.map((snapshot) => ({
    date: new Date(snapshot.created_at).toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
      }
    ),
    netWorth: Number(snapshot.net_worth || 0),
  }));

  return (
    <main className="min-h-screen bg-[#f7f8f5]">
      {/* NAVIGATION */}

      <nav className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <Link
            href="/dashboard"
            className="text-2xl font-bold tracking-tight text-[#26352b]"
          >
            Nivara
          </Link>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/dashboard"
              className="text-sm font-semibold text-[#5d8a68]"
            >
              Dashboard
            </Link>

            <Link
              href="/assets"
              className="text-sm text-gray-600 hover:text-[#26352b]"
            >
              Assets
            </Link>

            <Link
              href="/bank-accounts"
              className="text-sm text-gray-600 hover:text-[#26352b]"
            >
              Bank Accounts
            </Link>

            <Link
              href="/shares"
              className="text-sm text-gray-600 hover:text-[#26352b]"
            >
              Shares
            </Link>

            <Link
              href="/liabilities"
              className="text-sm text-gray-600 hover:text-[#26352b]"
            >
              Liabilities
            </Link>

            <Link
              href="/income"
              className="text-sm font-semibold text-[#5d8a68] hover:text-[#26352b]"
            >
              Income
            </Link>

            <Link
              href="/insights"
              className="text-sm text-gray-600 hover:text-[#26352b]"
            >
              Insights
            </Link>

            <Link
              href="/settings"
              className="text-sm text-gray-600 hover:text-[#26352b]"
            >
              Settings
            </Link>

            <button
              onClick={handleLogout}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-5 py-8">
        {/* HEADER */}

        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-medium text-[#5d8a68]">
              Your financial overview
            </p>

            <h1 className="mt-1 text-3xl font-bold text-[#26352b]">
              Wealth Dashboard
            </h1>

            <p className="mt-2 text-gray-600">
              Track everything you own, owe and build.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/income"
              className="rounded-xl bg-[#315c3b] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#264b30]"
            >
              + Add Income
            </Link>

            <Link
              href="/insights"
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-[#26352b] shadow-sm hover:bg-gray-50"
            >
              View Insights â†’
            </Link>
          </div>
        </div>

        {errorMessage && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {errorMessage}
          </div>
        )}
	{/* UPCOMING EMI REMINDERS */}
{upcomingEmiReminders.length > 0 && (
  <section className="mt-8 rounded-2xl border border-orange-200 bg-orange-50 p-6">
    <div className="flex items-center gap-2">
      <span className="text-2xl">ðŸ””</span>
      <h2 className="text-xl font-bold text-[#26352b]">
        Upcoming EMI Reminders
      </h2>
    </div>

    <p className="mt-1 text-sm text-gray-600">
      EMIs overdue or due within the next 7 days.
    </p>

    <div className="mt-4 space-y-3">
      {upcomingEmiReminders.map((liability) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const emiDate = new Date(
          `${liability.next_emi_date}T00:00:00`
        );

        const daysUntilEmi = Math.ceil(
          (emiDate.getTime() - today.getTime()) /
            (1000 * 60 * 60 * 24)
        );

        return (
          <div
            key={liability.id}
            className="flex flex-col justify-between gap-3 rounded-xl border border-orange-100 bg-white p-4 sm:flex-row sm:items-center"
          >
            <div>
              <p className="font-semibold text-[#26352b]">
                {liability.name}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Monthly EMI:{" "}
                {formatCurrency(Number(liability.emi_amount || 0))}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Due date:{" "}
                {emiDate.toLocaleDateString("en-IN")}
              </p>
            </div>

            <span className="text-sm font-bold text-orange-700">
              {daysUntilEmi < 0
                ? `${Math.abs(daysUntilEmi)} days overdue`
                : daysUntilEmi === 0
                ? "Due today"
                : `Due in ${daysUntilEmi} days`}
            </span>
          </div>
        );
      })}
    </div>
  </section>
)}
        {/* NET WORTH */}

        <section className="mt-8 rounded-3xl bg-[#315c3b] p-7 text-white shadow-sm">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-sm text-white/70">
                Current Net Worth
              </p>

              <h2 className="mt-2 text-4xl font-bold tracking-tight">
                {formatCurrency(netWorth)}
              </h2>

              <p className="mt-3 text-sm text-white/70">
                Includes your recorded assets, shares and liabilities
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:flex">
              <Link
                href="/assets"
                className="rounded-xl bg-white/10 px-4 py-3 text-center text-sm font-semibold hover:bg-white/20"
              >
                + Add Asset
              </Link>

              <Link
                href="/bank-accounts"
                className="rounded-xl bg-white/10 px-4 py-3 text-center text-sm font-semibold hover:bg-white/20"
              >
                + Bank Account
              </Link>

              <Link
                href="/shares"
                className="rounded-xl bg-white/10 px-4 py-3 text-center text-sm font-semibold hover:bg-white/20"
              >
                + Add Shares
              </Link>

              <Link
                href="/liabilities"
                className="rounded-xl bg-white/10 px-4 py-3 text-center text-sm font-semibold hover:bg-white/20"
              >
                + Liability
              </Link>

              <Link
                href="/income"
                className="rounded-xl bg-white/10 px-4 py-3 text-center text-sm font-semibold hover:bg-white/20"
              >
                + Add Income
              </Link>
            </div>
          </div>
        </section>

        {/* SUMMARY CARDS */}

        <section className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">
              Total Assets
            </p>

            <p className="mt-2 text-2xl font-bold text-[#26352b]">
              {formatCurrency(totalAssets)}
            </p>

            <p className="mt-2 text-xs text-gray-500">
              {assets.length + bankAccounts.length + shareHoldings.length} recorded items
            </p>
          </div>



          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">
              Total Liabilities
            </p>

            <p className="mt-2 text-2xl font-bold text-[#26352b]">
              {formatCurrency(totalLiabilities)}
            </p>

            <p className="mt-2 text-xs text-gray-500">
              {liabilities.length} recorded liabilities
            </p>
          </div>

          <div className="rounded-2xl border border-[#dce8de] bg-[#eef5ef] p-6 shadow-sm">
  <p className="text-sm text-gray-600">
    Shares Portfolio
  </p>

  <p className="mt-2 text-2xl font-bold text-[#315c3b]">
    {formatCurrency(totalSharesValue)}
  </p>

  <p className="mt-2 text-xs text-gray-600">
    Investment Cost: {formatCurrency(totalShareInvestmentCost)}
  </p>

  <p className="mt-3 text-sm font-semibold text-gray-700">
    Profit / Loss
  </p>

  {totalShareInvestmentCost > 0 ? (
    <>
      <p className={`mt-1 text-lg font-bold ${
        totalShareProfitLoss >= 0
          ? "text-green-700"
          : "text-red-600"
      }`}>
        {totalShareProfitLoss >= 0 ? "+" : ""}
        {formatCurrency(totalShareProfitLoss)}
      </p>

      <p className={`text-sm font-semibold ${
        totalShareProfitLoss >= 0
          ? "text-green-700"
          : "text-red-600"
      }`}>
        {shareProfitLossPercentage >= 0 ? "+" : ""}
        {shareProfitLossPercentage.toFixed(2)}%
      </p>
    </>
  ) : (
    <p className="mt-1 text-xs text-gray-500">
      Enter purchase prices in Shares Tracker.
    </p>
  )}

  <p className="mt-2 text-xs text-gray-600">
    {shareHoldings.length} stock holdings
  </p>

  <Link
    href="/shares"
    className="mt-3 inline-block text-sm font-semibold text-[#5d8a68] hover:underline"
  >
    Manage Shares â†’
  </Link>
</div>

          <div className="rounded-2xl border border-[#dce8de] bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">
              Monthly Income
            </p>

            <p className="mt-2 text-2xl font-bold text-[#315c3b]">
              {formatCurrency(monthlyIncome)}
            </p>

            <p className="mt-2 text-xs text-gray-500">
              From active recurring income sources
            </p>

            <p className="mt-3 text-sm text-gray-600">
              Annual estimate: {formatCurrency(annualIncome)}
            </p>

            <Link
              href="/income"
              className="mt-3 inline-block text-sm font-semibold text-[#5d8a68] hover:underline"
            >
              Manage Income â†’
            </Link>
          
          </div>
        </section>

        {/* MONTHLY FINANCIAL OVERVIEW */}

        <section className="mt-8">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-[#26352b]">
              Monthly Financial Overview
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Your income, spending, savings and budget performance this month.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Monthly Expenses</p>
              <p className="mt-2 text-2xl font-bold text-red-600">
                {formatCurrency(monthlyExpenseTotal)}
              </p>
              <Link href="/expenses" className="mt-3 inline-block text-sm font-semibold text-[#5d8a68] hover:underline">
                View Expenses →
              </Link>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Monthly Savings</p>
              <p className={`mt-2 text-2xl font-bold ${monthlySavings >= 0 ? "text-green-700" : "text-red-600"}`}>
                {formatCurrency(monthlySavings)}
              </p>
              <p className="mt-2 text-xs text-gray-500">
                Income minus expenses
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Savings Rate</p>
              <p className={`mt-2 text-2xl font-bold ${savingsRate >= 20 ? "text-green-700" : "text-[#26352b]"}`}>
                {savingsRate.toFixed(1)}%
              </p>
              <p className="mt-2 text-xs text-gray-500">
                Percentage of monthly income saved
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Budget Utilisation</p>
              <p className={`mt-2 text-2xl font-bold ${budgetUtilisation > 100 ? "text-red-600" : "text-[#315c3b]"}`}>
                {budgetUtilisation.toFixed(1)}%
              </p>
              <p className="mt-2 text-xs text-gray-500">
                {formatCurrency(monthlyExpenseTotal)} spent of {formatCurrency(totalMonthlyBudget)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {overBudgetCategories} categories over budget
              </p>
              <Link href="/budgets" className="mt-3 inline-block text-sm font-semibold text-[#5d8a68] hover:underline">
                Manage Budgets →
              </Link>
            </div>

          </div>
        </section>
	{/* MONTHLY SPENDING TRENDS */}
<section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
  <div className="mb-5">
    <h2 className="text-xl font-bold text-gray-900">
      Monthly Spending Trends
    </h2>
    <p className="mt-1 text-sm text-gray-500">
      Compare your expenses over the last six months.
    </p>
  </div>

  <div className="h-72 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={spendingTrendData}>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="#e5e7eb"
        />

        <XAxis
          dataKey="month"
          stroke="#6b7280"
        />

        <YAxis
          stroke="#6b7280"
          tickFormatter={(value) =>
            `₹${Number(value).toLocaleString("en-IN")}`
          }
        />

        <Tooltip
          formatter={(value) =>
            `₹${Number(value).toLocaleString("en-IN")}`
          }
        />

        <Line
          type="monotone"
          dataKey="expenses"
          name="Expenses"
          stroke="#5d8a68"
          strokeWidth={3}
          dot={{ r: 4 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
</section>
        {/* LOAN REPAYMENT ANALYTICS */}

        {/* LOAN REPAYMENT ANALYTICS */}

<section className="mt-8">
  <div className="mb-5">
    <h2 className="text-xl font-bold text-[#26352b]">
      Loan Repayment Analytics
    </h2>
    <p className="mt-1 text-sm text-gray-500">
      Track your loan repayments, interest and outstanding debt.
    </p>
  </div>

  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-gray-500">Principal Repaid</p>
      <p className="mt-2 text-2xl font-bold text-[#315c3b]">
        {formatCurrency(totalPrincipalRepaid)}
      </p>
    </div>

    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-gray-500">Total Interest Paid</p>
      <p className="mt-2 text-2xl font-bold text-orange-600">
        {formatCurrency(totalInterestPaid)}
      </p>
    </div>

    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-gray-500">Total EMI Paid</p>
      <p className="mt-2 text-2xl font-bold text-[#26352b]">
        {formatCurrency(totalEmiPaid)}
      </p>
    </div>

    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-gray-500">Outstanding Loans</p>
      <p className="mt-2 text-2xl font-bold text-red-600">
        {formatCurrency(totalOutstandingLoans)}
      </p>
    </div>
  </div>

  <div className="mt-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
    <h3 className="font-bold text-[#26352b]">
      Loan-wise Repayment Progress
    </h3>

    <div className="mt-4 space-y-5">
      {liabilities.filter((liability) => liability.emi_enabled).length === 0 ? (
        <p className="text-sm text-gray-500">
          No EMI-enabled loans available.
        </p>
      ) : (
        liabilities
          .filter((liability) => liability.emi_enabled)
          .map((liability) => {
            const payments = emiHistory.filter(
              (payment) => payment.liability_id === liability.id
            );

            const principalPaid = payments.reduce(
              (total, payment) =>
                total + Number(payment.principal_amount || 0),
              0
            );

            const originalLoan =
              Number(liability.value || 0) + principalPaid;

            const progress =
              originalLoan > 0
                ? Math.min(100, (principalPaid / originalLoan) * 100)
                : 0;

            return (
              <div key={liability.id}>
                <div className="flex flex-wrap justify-between gap-2">
                  <p className="font-semibold text-[#26352b]">
                    {liability.name}
                  </p>
                  <p className="text-sm font-semibold text-[#315c3b]">
                    {progress.toFixed(1)}% repaid
                  </p>
                </div>

                <div className="mt-2 h-3 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-[#5d8a68] transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="mt-2 flex justify-between text-xs text-gray-500">
                  <span>
                    Principal paid: {formatCurrency(principalPaid)}
                  </span>
                  <span>
                    Remaining: {formatCurrency(Number(liability.value || 0))}
                  </span>
                </div>
              </div>
            );
          })
      )}
    </div>
  </div>
</section>
        {/* LOAN REPAYMENT FORECAST */}

<section className="mt-8">
  <div className="mb-5">
    <h2 className="text-xl font-bold text-[#26352b]">
      Loan Repayment Forecast
    </h2>
    <p className="mt-1 text-sm text-gray-500">
      Estimate when your loans will be fully repaid.
    </p>
  </div>

  <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
    {loanForecasts.length === 0 ? (
      <p className="text-sm text-gray-500">
        No active EMI loans available for forecasting.
      </p>
    ) : (
      <div className="space-y-5">
        {loanForecasts.map((loan) => (
          <div
            key={loan.id}
            className="rounded-xl border border-gray-100 p-4"
          >
            <h3 className="font-semibold text-[#26352b]">
              {loan.name}
            </h3>

            {loan.remainingEmis === -1 ? (
              <p className="mt-2 text-sm text-red-600">
                EMI is insufficient to cover monthly interest.
                Consider reviewing the EMI amount.
              </p>
            ) : loan.remainingEmis === 0 ? (
              <p className="mt-2 text-sm font-semibold text-green-700">
                Loan Fully Repaid!
              </p>
            ) : (
              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-gray-500">
                    Remaining EMIs
                  </p>
                  <p className="mt-1 font-bold text-[#315c3b]">
                    {loan.remainingEmis}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    Estimated Future Interest
                  </p>
                  <p className="mt-1 font-bold text-orange-600">
                    {formatCurrency(loan.futureInterest)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    Expected Closure
                  </p>
                  <p className="mt-1 font-bold text-[#26352b]">
                    {loan.closureDate
                      ? loan.closureDate.toLocaleDateString(
                          "en-IN",
                          {
                            month: "short",
                            year: "numeric",
                          }
                        )
                      : "Not available"}
                  </p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    )}

    <p className="mt-5 text-xs text-gray-400">
      Estimates assume the EMI and interest rate remain unchanged.
      Actual lender schedules and charges may differ.
    </p>
  </div>
</section>

        {/* FINANCIAL HEALTH SCORE */}

        <section className="mt-8 rounded-2xl border border-[#dce8de] bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-[#5d8a68]">
                Financial Health
              </p>

              <h2 className="mt-2 text-2xl font-bold text-[#26352b]">
                Your Financial Health Score
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                An indicative score based on your recorded financial data.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full border-8 border-[#dce8de]">
                <span className="text-3xl font-bold text-[#315c3b]">
                  {financialHealthScore}
                </span>
                <span className="text-xs text-gray-500">out of 100</span>
              </div>

              <div>
                <p className="text-lg font-bold text-[#315c3b]">
                  {healthScoreLabel}
                </p>
                <p className="text-xs text-gray-500">
                  Financial health rating
                </p>
              </div>
            </div>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-[#f7f8f5] p-4">
              <p className="text-sm text-gray-500">Debt management</p>
              <p className="mt-2 text-xl font-bold text-[#26352b]">
                {Math.round(debtScore)} / 30
              </p>
            </div>

            <div className="rounded-xl bg-[#f7f8f5] p-4">
              <p className="text-sm text-gray-500">Emergency fund</p>
              <p className="mt-2 text-xl font-bold text-[#26352b]">
                {Math.round(emergencyFundScore)} / 30
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {emergencyFundMonths.toFixed(1)} months covered
              </p>
            </div>

            <div className="rounded-xl bg-[#f7f8f5] p-4">
              <p className="text-sm text-gray-500">Net worth</p>
              <p className="mt-2 text-xl font-bold text-[#26352b]">
                {Math.round(netWorthScore)} / 20
              </p>
            </div>

            <div className="rounded-xl bg-[#f7f8f5] p-4">
              <p className="text-sm text-gray-500">Goal progress</p>
              <p className="mt-2 text-xl font-bold text-[#26352b]">
                {Math.round(goalProgressScore)} / 20
              </p>
            </div>
          </div>

          <p className="mt-5 text-xs text-gray-400">
            This is an indicative tracking score, not professional financial advice.
            Keep your income, assets, liabilities and goals updated for a more useful result.
          </p>
        </section>

        {/* WEALTH HISTORY */}

        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#26352b]">
                Wealth History
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Your recorded net-worth progress over time.
              </p>
            </div>

            <Link
              href="/insights"
              className="text-sm font-medium text-[#5d8a68] hover:underline"
            >
              Full insights
            </Link>
          </div>

          <div className="mt-6 h-72">
            {chartData.length < 2 ? (
              <div className="flex h-full items-center justify-center rounded-xl bg-[#f7f8f5] text-center">
                <div>
                  <p className="font-medium text-gray-700">
                    Your wealth history will appear here
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    Keep using Nivara to build your financial history.
                  </p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />

                  <Tooltip
                    formatter={(value) =>
                      formatCurrency(Number(value))
                    }
                  />

                  <Line
                    type="monotone"
                    dataKey="netWorth"
                    stroke="#5d8a68"
                    strokeWidth={3}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* QUICK ACTIONS */}

        <section className="mt-6">
          <h2 className="text-xl font-bold text-[#26352b]">
            Quick Actions
          </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link
              href="/assets"
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <p className="text-lg font-bold text-[#26352b]">
                Add Asset
              </p>

              <p className="mt-2 text-sm text-gray-500">
                Add investments, property, gold or other assets.
              </p>
            </Link>

            <Link
              href="/bank-accounts"
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <p className="text-lg font-bold text-[#26352b]">
                Add Bank Account
              </p>

              <p className="mt-2 text-sm text-gray-500">
                Record your bank balances securely.
              </p>
            </Link>

            <Link
              href="/shares"
              className="rounded-2xl border border-[#dce8de] bg-[#eef5ef] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <p className="text-lg font-bold text-[#315c3b]">
                Shares Tracker
              </p>

              <p className="mt-2 text-sm text-gray-600">
                Track Indian stocks and their latest available values.
              </p>
            </Link>

            <Link
              href="/liabilities"
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <p className="text-lg font-bold text-[#26352b]">
                Add Liability
              </p>

              <p className="mt-2 text-sm text-gray-500">
                Track loans, credit cards and other debt.
              </p>
            </Link>

            <Link
              href="/income"
              className="rounded-2xl border border-[#dce8de] bg-[#eef5ef] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <p className="text-lg font-bold text-[#315c3b]">
                Add Income
              </p>

              <p className="mt-2 text-sm text-gray-600">
                Record salary, business income and other earnings.
              </p>
            </Link>
                                    <Link
              href="/goals"
              className="rounded-2xl border border-[#dce8de] bg-[#eef5ef] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <p className="text-lg font-bold text-[#315c3b]">
                Financial Goals
              </p>

              <div className="mt-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Total Target</span>
                  <span className="font-semibold text-[#26352b]">
                    {formatCurrency(totalGoalTarget)}
                  </span>
                </div>

                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Amount Saved</span>
                  <span className="font-semibold text-[#315c3b]">
                    {formatCurrency(totalGoalSaved)}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-[#5d8a68]"
                    style={{
                      width: `${goalCompletionPercentage}%`,
                    }}
                  />
                </div>

                <p className="text-sm font-semibold text-[#315c3b]">
                  {goalCompletionPercentage.toFixed(1)}% Completed
                </p>
              </div>

              <p className="mt-3 text-xs text-gray-500">
                View and manage your savings goals.
              </p>
            
              </Link>

              <Link
                href="/expenses"
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <p className="text-lg font-bold text-[#26352b]">
                  Expense Tracker
                </p>
                <p className="mt-2 text-sm text-gray-500">
                  Record, review and manage your monthly expenses.
                </p>
              </Link>

              <Link
                href="/budgets"
                className="rounded-2xl border border-[#dce8de] bg-[#eef5ef] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <p className="text-lg font-bold text-[#315c3b]">
                  Monthly Budgets
                </p>
                <p className="mt-2 text-sm text-gray-600">
                  Set category-wise budgets and monitor your spending.
                </p>
              </Link>
                            <Link
                href="/reports"
                className="rounded-2xl border border-[#cbdccb] bg-[#e8f1e9] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <p className="text-lg font-bold text-[#315c3b]">
                  Financial Reports
                </p>
                <p className="mt-2 text-sm text-gray-600">
                  View monthly and yearly financial reports and download PDF statements.
                </p>
              </Link>

              <Link
                href="/fire"
                className="rounded-2xl border border-[#cbdccb] bg-[#e8f1e9] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <p className="text-lg font-bold text-[#315c3b]">
                  Retirement & FIRE Calculator
                </p>
                <p className="mt-2 text-sm text-gray-600">
                  Estimate your retirement corpus, required SIP and financial independence age.
                </p>
              </Link>

              <Link
                href="/portfolio-analytics"
                className="rounded-2xl border border-[#cbdccb] bg-[#e8f1e9] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <p className="text-lg font-bold text-[#315c3b]">
                  Portfolio Analytics
                </p>
                <p className="mt-2 text-sm text-gray-600">
                  Analyse asset allocation, stock concentration, investment returns and portfolio diversification.
                </p>
              </Link>
		              <Link
                href="/financial-insights"
                className="rounded-2xl border border-[#cbdccb] bg-[#e8f1e9] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <p className="text-lg font-bold text-[#315c3b]">
                  Advanced Financial Insights
                </p>
                <p className="mt-2 text-sm text-gray-600">
                  Explore savings trends, income vs expenses, spending patterns,
                  debt ratios and emergency fund health.
                </p>
              </Link>
            </div>
          </section>

          {/* ASSETS */}


        {/* ASSETS */}

        <section className="mt-10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#26352b]">
                Assets
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Things you own.
              </p>
            </div>

            <Link
              href="/assets"
              className="text-sm font-medium text-[#5d8a68] hover:underline"
            >
              + Add Asset
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {assets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
                <p className="font-medium text-gray-700">
                  No assets added yet.
                </p>

                <Link
                  href="/assets"
                  className="mt-2 inline-block text-sm font-medium text-[#5d8a68] hover:underline"
                >
                  Add your first asset â†’
                </Link>
              </div>
            ) : (
              assets.map((asset) => (
                <div
                  key={asset.id}
                  className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-[#26352b]">
                      {asset.name}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {asset.category}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-5 sm:justify-end">
                    <p className="font-semibold text-[#26352b]">
                      {formatCurrency(Number(asset.value))}
                    </p>

                    <Link
                      href={`/assets/edit/${asset.id}`}
                      className="text-xs font-medium text-[#5d8a68] hover:underline"
                    >
                      Edit
                    </Link>

                    <button
                      onClick={() => handleDeleteAsset(asset.id)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* BANK ACCOUNTS */}

        <section className="mt-10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#26352b]">
                Bank Accounts
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Your manually recorded bank balances.
              </p>
            </div>

            <Link
              href="/bank-accounts"
              className="text-sm font-medium text-[#5d8a68] hover:underline"
            >
              + Add Account
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {bankAccounts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
                <p className="font-medium text-gray-700">
                  No bank accounts added yet.
                </p>

                <Link
                  href="/bank-accounts"
                  className="mt-2 inline-block text-sm font-medium text-[#5d8a68] hover:underline"
                >
                  Add a bank account â†’
                </Link>
              </div>
            ) : (
              bankAccounts.map((account) => (
                <div
                  key={account.id}
                  className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-[#26352b]">
                      {account.bank_name}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {account.account_name} Â· {account.account_type}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-5 sm:justify-end">
                    <p className="font-semibold text-[#26352b]">
                      {formatCurrency(Number(account.balance))}
                    </p>

                    <Link
                      href={`/bank-accounts/edit/${account.id}`}
                      className="text-xs font-medium text-[#5d8a68] hover:underline"
                    >
                      Edit
                    </Link>

                    <button
                      onClick={() =>
                        handleDeleteBankAccount(account.id)
                      }
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* LIABILITIES */}

        <section className="mt-10 pb-10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#26352b]">
                Liabilities
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Money you currently owe.
              </p>
            </div>

            <Link
              href="/liabilities"
              className="text-sm font-medium text-[#5d8a68] hover:underline"
            >
              + Add Liability
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {liabilities.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
                <p className="font-medium text-gray-700">
                  No liabilities added yet.
                </p>

                <Link
                  href="/liabilities"
                  className="mt-2 inline-block text-sm font-medium text-[#5d8a68] hover:underline"
                >
                  Add a liability â†’
                </Link>
              </div>
            ) : (
              liabilities.map((liability) => {
  const remainingEmis = Math.max(
    0,
    Number(liability.total_emi_count || 0) -
      Number(liability.paid_emi_count || 0)
  );

  return (
    <div
      key={liability.id}
      className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-semibold text-[#26352b]">
            {liability.name}
          </p>

          <p className="mt-1 text-sm text-gray-500">
            {liability.category}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <p className="font-semibold text-[#26352b]">
            {formatCurrency(Number(liability.value))}
          </p>

          <Link
            href={`/liabilities/edit/${liability.id}`}
            className="text-xs font-medium text-[#5d8a68] hover:underline"
          >
            Edit
          </Link>

          <button
            onClick={() => handleDeleteLiability(liability.id)}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Delete
          </button>
        </div>
      </div>

      {liability.emi_enabled && (
        <div className="rounded-xl border border-[#dce8de] bg-[#f7faf7] p-4">
          <p className="font-semibold text-[#315c3b]">
            EMI Tracking
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <p className="text-xs text-gray-500">Monthly EMI</p>
              <p className="mt-1 font-semibold">
                {formatCurrency(Number(liability.emi_amount || 0))}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">EMIs Remaining</p>
              <p className="mt-1 font-semibold">
                {remainingEmis}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Next EMI Date</p>
              <p className="mt-1 font-semibold">
                {liability.next_emi_date
                  ? new Date(
                      `${liability.next_emi_date}T00:00:00`
                    ).toLocaleDateString("en-IN")
                  : "Completed"}
              </p>
            </div>
          </div>

         
{remainingEmis > 0 && Number(liability.value) > 0 && (
  <button
    onClick={() => handleMarkEmiPaid(liability)}
    className="mt-4 rounded-xl bg-[#315c3b] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#264b30]"
  >
    Mark EMI as Paid
  </button>
)}

<Link
  href={`/liabilities/history/${liability.id}`}
  className="ml-3 mt-4 inline-block rounded-xl border border-[#5d8a68] px-5 py-2.5 text-sm font-semibold text-[#315c3b] hover:bg-[#f0f5ef]"
>
  View Payment History
</Link>

{remainingEmis === 0 && (
  <p className="mt-3 text-sm font-semibold text-green-700">
    All EMIs completed!
  </p>
)}
</div>
)}
</div>
);
}))}
          </div>
        </section>
      </div>
    </main>
  );
}



