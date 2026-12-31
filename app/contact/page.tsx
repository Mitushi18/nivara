
export default function Contact() {
  return (
    <main className="min-h-screen bg-[#f8faf8] px-6 py-16">
      <section className="max-w-4xl mx-auto bg-white p-8 md:p-12 rounded-2xl shadow-sm">
        <p className="text-sm font-semibold tracking-widest text-[#718078] uppercase mb-3">
          We're here to help
        </p>

        <h1 className="text-3xl md:text-4xl font-bold text-[#24372f] mb-5">
          Contact Nivara
        </h1>

        <p className="text-gray-600 leading-7 mb-10">
          Have a question, need assistance or want to share feedback?
          We'd love to hear from you. Reach out to our support team.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#f8faf8] p-6 rounded-xl">
            <h2 className="text-lg font-semibold text-[#24372f] mb-3">
              Email Support
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              For account questions, technical assistance and general
              enquiries.
            </p>
            <a
              href="mailto:cs@nivaratracker.in"
              className="text-[#24372f] font-semibold underline"
            >
              cs@nivaratracker.in
            </a>
          </div>

          <div className="bg-[#f8faf8] p-6 rounded-xl">
            <h2 className="text-lg font-semibold text-[#24372f] mb-3">
              Website
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Visit Nivara to organise your finances and understand your
              financial picture.
            </p>
            <a
              href="https://nivaratracker.in"
              className="text-[#24372f] font-semibold underline"
            >
              www.nivaratracker.in
            </a>
          </div>
        </div>

        <div className="border-t border-gray-200 mt-10 pt-8">
          <h2 className="text-xl font-semibold text-[#24372f] mb-3">
            How can we help?
          </h2>
          <p className="text-gray-600 leading-7">
            Please email us with a brief description of your question or
            issue. For your security, do not include passwords, OTPs,
            payment PINs or sensitive financial account credentials in
            your message.
          </p>
        </div>

        <p className="text-sm text-gray-500 mt-10">
          Nivara · Your money, organised. Your future, clearer.
        </p>
      </section>
    </main>
  );
}
