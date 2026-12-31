
import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://nivaratracker.in"),
  title: {
    default: "Nivara | Personal Finance & Net Worth Tracker",
    template: "%s | Nivara",
  },
  description:
    "Take control of your finances with Nivara. Track expenses, income, assets, liabilities and net worth in one organised place.",
  applicationName: "Nivara",
  keywords: [
    "Nivara",
    "personal finance tracker",
    "net worth tracker",
    "expense tracking",
    "asset tracking",
    "financial management",
  ],
  openGraph: {
    type: "website",
    url: "https://nivaratracker.in",
    siteName: "Nivara",
    title: "Nivara | Your Wealth, Your Future",
    description:
      "Your money, organised. Your future, clearer. Track your finances with Nivara.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Nivara | Personal Finance & Net Worth Tracker",
    description:
      "Organise your money and understand your financial position with Nivara.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="flex-1">{children}</div>

        <footer className="bg-[#24372f] text-white px-6 py-12">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10">
              <div>
                <h2 className="text-2xl font-bold tracking-wide">
                  NIVARA
                </h2>
                <p className="text-sm text-gray-300 mt-3 leading-6">
                  Your money, organised.
                  <br />
                  Your future, clearer.
                </p>
              </div>

              <div>
                <h3 className="font-semibold mb-4">Explore</h3>
                <ul className="space-y-3 text-sm text-gray-300">
                  <li><Link href="/">Home</Link></li>
                  <li><Link href="/pricing">Pricing</Link></li>
                  <li><Link href="/signup">Get Started</Link></li>
                  <li><Link href="/login">Login</Link></li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-4">Legal</h3>
                <ul className="space-y-3 text-sm text-gray-300">
                  <li><Link href="/privacy-policy">Privacy Policy</Link></li>
                  <li><Link href="/terms">Terms & Conditions</Link></li>
                  <li><Link href="/disclaimer">Financial Disclaimer</Link></li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-4">Contact</h3>
                <p className="text-sm text-gray-300 leading-6">
                  Have a question or need help?
                </p>
                <ul className="space-y-3 mt-3 text-sm text-gray-300">
                  <li>
                    <Link
                      href="/contact"
                      className="hover:text-white underline"
                    >
                      Contact & Support
                    </Link>
                  </li>
                  <li>
                    <a
                      href="mailto:cs@nivaratracker.in"
                      className="hover:text-white underline"
                    >
                      cs@nivaratracker.in
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            <div className="border-t border-white/20 mt-10 pt-6 text-center">
              <p className="text-xs text-gray-400">
                © {new Date().getFullYear()} Nivara. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
