import LoginSignupComponent from "@/components/auth/LoginSignupComponent";
import Link from "next/link";
import { Shield } from "lucide-react";

export default function SignupPage() {
  return (
    <main className="min-h-screen bg-white dark:bg-black flex flex-col">
      {/* Navigation */}
      <nav className="border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <Shield className="w-6 h-6" />
            <span className="text-xl font-semibold tracking-tight">NemotronAuth</span>
          </Link>
        </div>
      </nav>

      {/* Signup Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <LoginSignupComponent initialMode="signup" />
      </div>
    </main>
  );
}
