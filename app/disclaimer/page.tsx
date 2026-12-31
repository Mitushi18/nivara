
export default function Disclaimer() {
  return (
    <main className="min-h-screen bg-[#f8faf8] px-6 py-16">
      <article className="max-w-4xl mx-auto bg-white p-8 md:p-12 rounded-2xl shadow-sm">
        <h1 className="text-3xl md:text-4xl font-bold text-[#24372f] mb-4">
          Financial Disclaimer
        </h1>

        <p className="text-sm text-gray-500 mb-10">
          Last updated: December 30, 2026
        </p>

        <div className="space-y-8 text-gray-700 leading-7">
          <section>
            <h2 className="text-xl font-semibold text-[#24372f] mb-3">
              1. General Information Only
            </h2>
            <p>
              Nivara is a personal finance tracking and organisation platform.
              The information, calculations, summaries and tools available
              through Nivara are provided for general informational and
              educational purposes only.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#24372f] mb-3">
              2. No Financial or Investment Advice
            </h2>
            <p>
              Nivara does not provide investment advice, financial planning,
              stock recommendations, portfolio management, tax advice, legal
              advice or accounting services. Nothing on the platform should
              be treated as a recommendation to buy, sell or hold any
              financial product or investment.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#24372f] mb-3">
              3. Accuracy of Information
            </h2>
            <p>
              Financial calculations and reports depend on information
              entered by users. We do not independently verify the accuracy,
              completeness or timeliness of user-provided information.
              Figures may contain errors, omissions or outdated values.
              Always verify important financial information independently.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#24372f] mb-3">
              4. Net Worth and Financial Calculations
            </h2>
            <p>
              Net worth, budgeting, income, expense and other calculations
              are estimates based on available information and the methods
              used by the platform. They may not represent your actual
              financial position, and should not be relied upon as official
              financial statements.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#24372f] mb-3">
              5. Investment and Market Risks
            </h2>
            <p>
              All investments and financial markets involve risk. Past
              performance does not guarantee future results. Nivara does not
              guarantee investment returns, capital protection or financial
              outcomes.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#24372f] mb-3">
              6. Independent Professional Advice
            </h2>
            <p>
              Before making financial, investment, taxation or legal
              decisions, consider consulting a qualified and appropriately
              authorised professional who understands your circumstances.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#24372f] mb-3">
              7. Third-Party Services
            </h2>
            <p>
              Nivara may refer to or use third-party services and information.
              We do not control or guarantee the accuracy, availability or
              reliability of external services and resources.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#24372f] mb-3">
              8. Limitation
            </h2>
            <p>
              To the extent permitted by applicable law, Nivara disclaims
              responsibility for financial losses or decisions arising from
              reliance on information displayed through the platform. This
              disclaimer does not exclude liability that cannot legally be
              excluded.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#24372f] mb-3">
              9. Contact Us
            </h2>
            <p>
              For questions about this disclaimer, contact:
            </p>
            <a
              href="mailto:cs@nivaratracker.in"
              className="text-[#24372f] underline font-medium"
            >
              cs@nivaratracker.in
            </a>
          </section>
        </div>
      </article>
    </main>
  );
}
