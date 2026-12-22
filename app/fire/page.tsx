
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import SubscriptionGate from "@/components/SubscriptionGate";
const inr = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  prefix?: string;
  suffix?: string;
};

function Field({ label, value, onChange, prefix, suffix }: FieldProps) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-[#35443a]">
        {label}
      </label>

      <div className="flex items-center rounded-xl border border-gray-300 bg-white px-3 focus-within:border-[#5d8a68] focus-within:ring-2 focus-within:ring-[#5d8a68]/20">
        {prefix && (
          <span className="mr-2 text-sm text-gray-500">{prefix}</span>
        )}

        <input
          type="number"
          min="0"
          step="any"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full min-w-0 bg-transparent py-3 text-sm outline-none"
        />

        {suffix && (
          <span className="ml-2 whitespace-nowrap text-sm text-gray-500">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

function ResultCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-[#dce8de] bg-white p-4">
      <p className="text-xs leading-5 text-gray-500">{label}</p>
      <p className="mt-2 break-words text-lg font-bold text-[#315c3b]">
        {value}
      </p>
    </div>
  );
}

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function FireContent() {
  const [supabase] = useState(() => createClient());

  const [age, setAge] = useState("30");
  const [retirementAge, setRetirementAge] = useState("50");
  const [monthlyExpenses, setMonthlyExpenses] = useState("50000");
  const [currentCorpus, setCurrentCorpus] = useState("1000000");
  const [monthlyInvestment, setMonthlyInvestment] = useState("20000");
  const [sipStepUp, setSipStepUp] = useState("10");
  const [returnRate, setReturnRate] = useState("10");
  const [inflation, setInflation] = useState("6");
  const [withdrawalRate, setWithdrawalRate] = useState("4");

  const [loadingData, setLoadingData] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dataError, setDataError] = useState("");
  const [dataMessage, setDataMessage] = useState("");
  const [lastRefreshed, setLastRefreshed] = useState("");
  const [userId, setUserId] = useState("");

  const loadNivaraData = useCallback(async () => {
    setRefreshing(true);
    setDataError("");
    setDataMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        window.location.href = "/login";
        return;
      }

      setUserId(user.id);

      // 1. Load eligible investment assets.
      // Stocks are excluded because the Shares Tracker is used instead.
      const { data: assets, error: assetsError } = await supabase
        .from("assets")
        .select("category, value")
        .eq("user_id", user.id);

      if (assetsError) throw assetsError;

      const eligibleCategories = [
        "Mutual Funds",
        "Fixed Deposit",
        "Bonds",
      ];

      const assetCorpus = (assets || [])
        .filter((asset) =>
          eligibleCategories.includes(String(asset.category))
        )
        .reduce(
          (total, asset) => total + Number(asset.value || 0),
          0
        );

      // 2. Load shares and calculate their current market value.
      const { data: shares, error: sharesError } = await supabase
        .from("share_holdings")
        .select("quantity, current_price")
        .eq("user_id", user.id);

      if (sharesError) throw sharesError;

      const shareCorpus = (shares || []).reduce(
        (total, share) =>
          total +
          Number(share.quantity || 0) *
            Number(share.current_price || 0),
        0
      );

      const totalInvestmentCorpus = assetCorpus + shareCorpus;

      // 3. Find the last six complete calendar months.
      const now = new Date();

      const endDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        1
      );

      const startDate = new Date(
        now.getFullYear(),
        now.getMonth() - 6,
        1
      );

      const start = localDateString(startDate);
      const end = localDateString(endDate);

      const { data: expenses, error: expensesError } = await supabase
        .from("expenses")
        .select("amount, expense_date")
        .eq("user_id", user.id)
        .gte("expense_date", start)
        .lt("expense_date", end);

      if (expensesError) throw expensesError;

      const sixMonthExpenseTotal = (expenses || []).reduce(
        (total, expense) =>
          total + Number(expense.amount || 0),
        0
      );

      // Include months with zero expenses in the average.
      const averageMonthlyExpenses = sixMonthExpenseTotal / 6;

      // 4. Populate the calculator.
      setCurrentCorpus(String(Math.round(totalInvestmentCorpus)));

      if (averageMonthlyExpenses > 0) {
        setMonthlyExpenses(
          String(Math.round(averageMonthlyExpenses))
        );
      }

      setLastRefreshed(new Date().toLocaleString("en-IN"));

      setDataMessage(
        `Imported ${inr(totalInvestmentCorpus)} in investments and ${
          averageMonthlyExpenses > 0
            ? `${inr(averageMonthlyExpenses)} average monthly expenses`
            : "no expense history for the selected period"
        }.`
      );
    } catch (error) {
      console.error("FIRE data loading error:", error);

      setDataError(
        error instanceof Error
          ? error.message
          : "Unable to load your Nivara data."
      );
    } finally {
      setLoadingData(false);
      setRefreshing(false);
    }
  }, [supabase]);

  useEffect(() => {
    void loadNivaraData();
  }, [loadNivaraData]);

  const result = useMemo(() => {
    const currentAge = Number(age);
    const targetAge = Number(retirementAge);
    const expenses = Number(monthlyExpenses);
    const corpus = Number(currentCorpus);
    const investment = Number(monthlyInvestment);
    const annualSipStepUp = Number(sipStepUp);
    const annualReturn = Number(returnRate);
    const annualInflation = Number(inflation);
    const withdrawal = Number(withdrawalRate);

    const valid =
      Number.isFinite(annualSipStepUp) &&
annualSipStepUp >= 0 &&
annualSipStepUp <= 30 &&
      Number.isFinite(currentAge) &&
      Number.isFinite(targetAge) &&
      Number.isFinite(expenses) &&
      Number.isFinite(corpus) &&
      Number.isFinite(investment) &&
      Number.isFinite(annualReturn) &&
      Number.isFinite(annualInflation) &&
      Number.isFinite(withdrawal) &&
      currentAge >= 18 &&
      currentAge <= 100 &&
      targetAge > currentAge &&
      targetAge <= 100 &&
      expenses > 0 &&
      corpus >= 0 &&
      investment >= 0 &&
      annualReturn >= 0 &&
      annualReturn <= 30 &&
      annualInflation >= 0 &&
      annualInflation <= 20 &&
      withdrawal > 0 &&
      withdrawal <= 10;

    if (!valid) return null;

    const years = targetAge - currentAge;

    const monthlyReturn =
      Math.pow(1 + annualReturn / 100, 1 / 12) - 1;

    const monthlyInflation =
      Math.pow(1 + annualInflation / 100, 1 / 12) - 1;

    const targetCorpus =
      (expenses *
        12 *
        Math.pow(1 + annualInflation / 100, years)) /
      (withdrawal / 100);

    const currentCorpusAtRetirement =
      corpus * Math.pow(1 + monthlyReturn, years * 12);

    const sipStepUpRate = annualSipStepUp / 100;

let sipFactor = 0;

for (let month = 1; month <= years * 12; month++) {
  const completedYears = Math.floor((month - 1) / 12);

  const monthlyContributionFactor = Math.pow(
    1 + sipStepUpRate,
    completedYears
  );

  const remainingMonths = years * 12 - month;

  sipFactor +=
    monthlyContributionFactor *
    Math.pow(1 + monthlyReturn, remainingMonths);
}

const projectedCorpus =
  currentCorpusAtRetirement + investment * sipFactor;

const monthlyInvestmentRequired =
  sipFactor > 0
    ? Math.max(
        0,
        (targetCorpus - currentCorpusAtRetirement) / sipFactor
      )
    : 0;

    const gap = Math.max(0, targetCorpus - projectedCorpus);

    let projectedAge: number | null = null;
    let simulatedCorpus = corpus;
    let simulatedExpenses = expenses;

    for (let month = 1; month <= 60 * 12; month++) {
      const completedYears = Math.floor((month - 1) / 12);

const increasedMonthlyInvestment =
  investment * Math.pow(1 + sipStepUpRate, completedYears);

simulatedCorpus =
  simulatedCorpus * (1 + monthlyReturn) +
  increasedMonthlyInvestment;

      simulatedExpenses *= 1 + monthlyInflation;

      const currentFireTarget =
        (simulatedExpenses * 12) / (withdrawal / 100);

      if (simulatedCorpus >= currentFireTarget) {
        projectedAge = currentAge + month / 12;
        break;
      }
    }

    const progress =
      targetCorpus > 0
        ? Math.min(100, (projectedCorpus / targetCorpus) * 100)
        : 0;

    return {
      years,
      targetCorpus,
      projectedCorpus,
      monthlyInvestmentRequired,
      gap,
      progress,
      projectedAge,
      futureMonthlyExpenses:
        expenses * Math.pow(1 + annualInflation / 100, years),
      currentCorpusAtRetirement,
    };
  }, [
    age,
    retirementAge,
    monthlyExpenses,
    currentCorpus,
    monthlyInvestment,
    returnRate,
    inflation,
        withdrawalRate,
    sipStepUp,
  ]);
  return (
    <main className="min-h-screen bg-[#f7f9f5] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/dashboard"
          className="text-sm font-semibold text-[#52745a] hover:underline"
        >
          â† Back to Dashboard
        </Link>

        <section className="mt-6 overflow-hidden rounded-3xl border border-[#dce8de] bg-white shadow-sm">
          <div className="bg-[#315c3b] px-6 py-9 text-white sm:px-9">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#d4e6d5]">
              NIVARA WEALTH PLANNING
            </p>

            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
              Retirement & FIRE Calculator
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#e4eee4]">
              Discover your financial independence number,
              estimate your retirement corpus and understand
              how your investments could grow over time.
            </p>
          </div>

          <div className="p-5 sm:p-8">
            <div className="mb-8 rounded-2xl border border-[#dce8de] bg-[#f5f8f3] p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-bold text-[#315c3b]">
                    Your Nivara Financial Data
                  </h2>

                  <p className="mt-1 text-xs leading-5 text-gray-600">
                    Import your investment values and recent expenses
                    directly from your Nivara account.
                  </p>

                  {lastRefreshed && (
                    <p className="mt-2 text-xs text-gray-500">
                      Last refreshed: {lastRefreshed}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void loadNivaraData()}
                  disabled={refreshing}
                  className="rounded-xl bg-[#315c3b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#24482e] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {refreshing
                    ? "Refreshing..."
                    : "â†» Refresh from Nivara"}
                </button>
              </div>

              {loadingData && (
                <p className="mt-4 text-sm text-gray-500">
                  Loading your financial information...
                </p>
              )}

              {dataMessage && !loadingData && (
                <p className="mt-4 rounded-xl bg-white p-3 text-sm text-[#315c3b]">
                  âœ“ {dataMessage}
                </p>
              )}

              {dataError && (
                <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  Could not import all financial data: {dataError}
                  <p className="mt-1 text-xs">
                    You can still use the calculator by entering
                    values manually.
                  </p>
                </div>
              )}
            </div>

            <div className="grid gap-8 lg:grid-cols-2">
              <section>
                <h2 className="text-xl font-bold text-[#26352b]">
                  Your Financial Details
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  Imported values can be edited for your own scenarios.
                </p>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <Field
                    label="Current Age"
                    value={age}
                    onChange={setAge}
                    suffix="Years"
                  />

                  <Field
                    label="Desired Retirement Age"
                    value={retirementAge}
                    onChange={setRetirementAge}
                    suffix="Years"
                  />

                  <Field
                    label="Current Monthly Expenses"
                    value={monthlyExpenses}
                    onChange={setMonthlyExpenses}
                    prefix="â‚¹"
                  />

                  <Field
                    label="Current Investment Corpus"
                    value={currentCorpus}
                    onChange={setCurrentCorpus}
                    prefix="â‚¹"
                  />

                  <Field
                    label="Monthly Investment (SIP)"
                    value={monthlyInvestment}
                    onChange={setMonthlyInvestment}
                    prefix="₹"
                  />

                  <Field
                    label="Annual SIP Increase"
                    value={sipStepUp}
                    onChange={setSipStepUp}
                    suffix="% per year"
                  />

                  <Field
                    label="Expected Annual Return"
                    value={returnRate}
                    onChange={setReturnRate}
                    suffix="%"
                  />

                  <Field
                    label="Expected Annual Inflation"
                    value={inflation}
                    onChange={setInflation}
                    suffix="%"
                  />

                  <Field
                    label="Withdrawal Rate"
                    value={withdrawalRate}
                    onChange={setWithdrawalRate}
                    suffix="%"
                  />
                </div>

                <div className="mt-6 rounded-xl bg-[#f3f7f2] p-4 text-xs leading-6 text-gray-600">
                  Investment corpus includes Shares Tracker holdings
                  and assets categorised as Mutual Funds, Fixed Deposit
                  and Bonds. Stocks in the Assets section are excluded
                  to avoid double-counting. Gold, cash, property and
                  business assets are excluded.
                </div>

                <div className="mt-3 rounded-xl bg-[#f3f7f2] p-4 text-xs leading-6 text-gray-600">
                  Expenses are averaged over the last six complete
                  calendar months. All expense categories, including
                  EMI payments, are included.
                </div>

                <div className="mt-3 rounded-xl bg-[#f3f7f2] p-4 text-xs leading-6 text-gray-600">
                  The withdrawal rate is used to estimate the
                  retirement corpus. The default 4% is a planning
                  assumption, not a guaranteed safe withdrawal rate.
                </div>
              </section>

              <section>
                <h2 className="text-xl font-bold text-[#26352b]">
                  Your FIRE Results
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  Your projected financial independence.
                </p>

                {!result ? (
                  <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                    Please enter valid values. Current age must be
                    at least 18, retirement age must be higher,
                    and all financial assumptions must be valid.
                  </div>
                ) : (
                  <>
                    <div className="mt-6 rounded-2xl bg-[#315c3b] p-6 text-white">
                      <p className="text-sm text-[#d4e6d5]">
                        Your Required FIRE Corpus
                      </p>

                      <h3 className="mt-3 text-3xl font-bold">
                        {inr(result.targetCorpus)}
                      </h3>

                      <p className="mt-3 text-xs text-[#d4e6d5]">
                        Estimated corpus needed at age {retirementAge}
                      </p>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <ResultCard
                        label="Projected Corpus"
                        value={inr(result.projectedCorpus)}
                      />

                      <ResultCard
                        label="Required Monthly SIP"
                        value={inr(result.monthlyInvestmentRequired)}
                      />

                      <ResultCard
                        label="Monthly Expenses at Retirement"
                        value={inr(result.futureMonthlyExpenses)}
                      />

                      <ResultCard
                        label="Investment Gap"
                        value={inr(result.gap)}
                      />
                    </div>

                    <div className="mt-5 rounded-2xl border border-[#dce8de] p-5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-[#26352b]">
                          FIRE Goal Progress
                        </p>

                        <p className="text-sm font-bold text-[#315c3b]">
                          {result.progress.toFixed(1)}%
                        </p>
                      </div>

                      <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#e8eee7]">
                        <div
                          className="h-full rounded-full bg-[#65916b]"
                          style={{ width: `${result.progress}%` }}
                        />
                      </div>

                      <p className="mt-3 text-xs text-gray-500">
                        Based on projected wealth at your selected
                        retirement age.
                      </p>
                    </div>

                    <div className="mt-4 rounded-2xl border border-[#dce8de] bg-[#f7faf6] p-5">
                      <p className="text-sm font-semibold text-[#26352b]">
                        Estimated Financial Independence Age
                      </p>

                      <p className="mt-2 text-2xl font-bold text-[#315c3b]">
                        {result.projectedAge !== null
                          ? `${result.projectedAge.toFixed(1)} years`
                          : "Not reached in 60 years"}
                      </p>

                      <p className="mt-2 text-xs leading-5 text-gray-500">
                        Assumes your current monthly investment
                        continues and expenses rise with inflation.
                      </p>
                    </div>
                  </>
                )}
              </section>
            </div>

            <div className="mt-8 rounded-2xl border border-[#e8e6d8] bg-[#fbfaf5] p-5">
              <h3 className="font-semibold text-[#4a4a38]">
                Important planning note
              </h3>

              <p className="mt-2 text-xs leading-6 text-gray-600">
                These figures are illustrative projections, not
                guaranteed investment outcomes. Actual returns,
                taxes, fees, inflation, market volatility and
                retirement duration can change the result.
                The withdrawal-rate assumption should be evaluated
                carefully for Indian retirement conditions.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
export default function FirePage() {
  return (
    <SubscriptionGate requiredPlan="pro">
      <FireContent />
    </SubscriptionGate>
  );
}
