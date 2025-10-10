import Link from "next/link";
import { Shield, Zap, Lock } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white dark:bg-black">
      {/* Navigation */}
      <nav className="border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-6 h-6" />
              <span className="text-xl font-semibold tracking-tight">NemotronAuth</span>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/login"
                className="text-sm text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-colors"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 rounded-lg bg-black dark:bg-white text-white dark:text-black text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 py-24">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6">
            Authentication
            <span className="block mt-2 bg-gradient-to-r from-neutral-600 to-neutral-900 dark:from-neutral-100 dark:to-neutral-400 bg-clip-text text-transparent">
              Powered by AI
            </span>
          </h1>
          <p className="text-lg text-neutral-600 dark:text-neutral-400 mb-8 leading-relaxed">
            Experience next-generation authentication with device fingerprinting and AI-powered verification.
            Secure, seamless, and invisible to your users.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link
              href="/signup"
              className="px-6 py-3 rounded-lg bg-black dark:bg-white text-white dark:text-black font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all"
            >
              Get Started
            </Link>
            <Link
              href="/chat"
              className="px-6 py-3 rounded-lg border border-neutral-300 dark:border-neutral-700 font-medium hover:border-black dark:hover:border-white transition-all"
            >
              Try Demo
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-all">
            <div className="w-12 h-12 rounded-lg bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center mb-4">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Device Fingerprinting</h3>
            <p className="text-neutral-600 dark:text-neutral-400 text-sm">
              Advanced device recognition using browser and hardware characteristics for seamless authentication.
            </p>
          </div>

          <div className="p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-all">
            <div className="w-12 h-12 rounded-lg bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center mb-4">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-semibold mb-2">AI-Powered Verification</h3>
            <p className="text-neutral-600 dark:text-neutral-400 text-sm">
              Leverage NVIDIA Nemotron models for intelligent pattern matching and fraud detection.
            </p>
          </div>

          <div className="p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-all">
            <div className="w-12 h-12 rounded-lg bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center mb-4">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Enterprise Security</h3>
            <p className="text-neutral-600 dark:text-neutral-400 text-sm">
              Built with privacy-first principles and enterprise-grade encryption for your peace of mind.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-6xl mx-auto px-6 py-24">
        <div className="text-center p-12 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900">
          <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
          <p className="text-neutral-600 dark:text-neutral-400 mb-6 max-w-2xl mx-auto">
            Join thousands of developers building secure authentication with NemotronAuth.
          </p>
          <Link
            href="/signup"
            className="inline-flex px-6 py-3 rounded-lg bg-black dark:bg-white text-white dark:text-black font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all"
          >
            Create Account
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 mt-24">
        <div className="max-w-6xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              <span className="text-sm font-medium">NemotronAuth</span>
            </div>
            <p className="text-sm text-neutral-500">
              Powered by NVIDIA Nemotron
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
