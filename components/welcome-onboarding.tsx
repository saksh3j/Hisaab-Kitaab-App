"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AvatarData, getDefaultAvatarForName } from "@/lib/avatar";
import { AvatarPicker } from "@/components/avatar-picker";
import { useBackHandler } from "@/hooks/use-back-handler";

interface WelcomeOnboardingProps {
  onComplete: (name: string, avatar?: AvatarData) => void;
}

type OnboardingStep = "welcome" | "setup";

/**
 * Lightweight inline open-ledger & rupee illustration for the welcome hero.
 */
function LedgerIllustration() {
  return (
    <div className="relative mx-auto flex w-full max-w-[290px] items-center justify-center sm:max-w-[330px] lg:max-w-[400px]">
      <div className="pointer-events-none absolute inset-4 rounded-full bg-emerald-400/20 blur-3xl" />

      <div className="relative w-full rounded-[2rem] border border-emerald-300/20 bg-white/[0.07] p-5 shadow-[0_30px_80px_-24px_rgba(2,44,34,0.85)] backdrop-blur-md sm:p-7">
        <svg
          viewBox="0 0 280 220"
          className="h-auto w-full drop-shadow-[0_18px_32px_rgba(2,44,34,0.45)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="hk-cover" x1="20" y1="36" x2="260" y2="196" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
            <linearGradient id="hk-page-left" x1="34" y1="42" x2="140" y2="178" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#ECFDF5" />
            </linearGradient>
            <linearGradient id="hk-page-right" x1="140" y1="42" x2="246" y2="178" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#D1FAE5" />
            </linearGradient>
            <linearGradient id="hk-coin" x1="178" y1="16" x2="236" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="55%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>

          {/* Soft ground shadow */}
          <ellipse cx="140" cy="194" rx="106" ry="12" fill="#022C22" fillOpacity="0.45" />

          {/* Open ledger cover */}
          <rect x="24" y="42" width="232" height="142" rx="18" fill="url(#hk-cover)" stroke="#6EE7B7" strokeOpacity="0.45" strokeWidth="2" />

          {/* Bookmark ribbon */}
          <path d="M98 176H114V205L106 198L98 205V176Z" fill="#34D399" />

          {/* Left page */}
          <path
            d="M34 50C34 44.4772 38.4772 40 44 40H134C137.314 40 140 42.6863 140 46V174C132 169 122 167 110 167H44C38.4772 167 34 162.523 34 157V50Z"
            fill="url(#hk-page-left)"
          />

          {/* Right page */}
          <path
            d="M246 50C246 44.4772 241.523 40 236 40H146C142.686 40 140 42.6863 140 46V174C148 169 158 167 170 167H236C241.523 167 246 162.523 246 157V50Z"
            fill="url(#hk-page-right)"
          />

          {/* Center spine fold */}
          <line x1="140" y1="44" x2="140" y2="174" stroke="#065F46" strokeOpacity="0.22" strokeWidth="2" />

          {/* Left ledger ruled entries */}
          <circle cx="54" cy="70" r="6" fill="#10B981" fillOpacity="0.22" />
          <path d="M51.5 70L53.5 72L57 68" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="66" y="66.5" width="52" height="7" rx="3.5" fill="#065F46" fillOpacity="0.16" />

          <circle cx="54" cy="96" r="6" fill="#10B981" fillOpacity="0.22" />
          <path d="M51.5 96L53.5 98L57 94" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="66" y="92.5" width="44" height="7" rx="3.5" fill="#065F46" fillOpacity="0.14" />

          <circle cx="54" cy="122" r="6" fill="#F59E0B" fillOpacity="0.22" />
          <circle cx="54" cy="122" r="2.2" fill="#D97706" />
          <rect x="66" y="118.5" width="48" height="7" rx="3.5" fill="#065F46" fillOpacity="0.14" />

          <rect x="48" y="143" width="70" height="8" rx="4" fill="#10B981" fillOpacity="0.24" />

          {/* Right ledger columns */}
          <rect x="158" y="66" width="38" height="7" rx="3.5" fill="#047857" fillOpacity="0.18" />
          <rect x="204" y="66" width="24" height="7" rx="3.5" fill="#10B981" fillOpacity="0.45" />

          <rect x="158" y="92" width="46" height="7" rx="3.5" fill="#047857" fillOpacity="0.15" />
          <rect x="212" y="92" width="16" height="7" rx="3.5" fill="#F43F5E" fillOpacity="0.42" />

          <rect x="158" y="118" width="36" height="7" rx="3.5" fill="#047857" fillOpacity="0.15" />
          <rect x="202" y="118" width="26" height="7" rx="3.5" fill="#10B981" fillOpacity="0.45" />

          <rect x="158" y="142" width="70" height="10" rx="5" fill="#065F46" fillOpacity="0.12" />

          {/* Subtle Rupee medallion badge */}
          <circle cx="212" cy="42" r="28" fill="url(#hk-coin)" stroke="#FEF3C7" strokeWidth="2.5" />
          <circle cx="212" cy="42" r="22" stroke="#92400E" strokeOpacity="0.18" strokeWidth="1.2" strokeDasharray="3 3" />
          <text
            x="212"
            y="50.5"
            textAnchor="middle"
            fill="#022C22"
            fontSize="24"
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            ₹
          </text>

          {/* Subtle playful sparkles */}
          <path
            d="M42 28L44.5 34.5L51 37L44.5 39.5L42 46L39.5 39.5L33 37L39.5 34.5L42 28Z"
            fill="#6EE7B7"
            fillOpacity="0.85"
          />
          <circle cx="256" cy="96" r="3.5" fill="#FDE68A" fillOpacity="0.8" />
          <circle cx="26" cy="138" r="2.5" fill="#A7F3D0" fillOpacity="0.7" />
        </svg>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-300/15 bg-emerald-950/40 px-3.5 py-2 text-xs text-emerald-100/90">
          <span className="font-medium">Split &amp; track cleanly</span>
          <span className="font-mono font-bold text-emerald-300">₹ Hisaab Ready</span>
        </div>
      </div>
    </div>
  );
}

export function WelcomeOnboarding({ onComplete }: WelcomeOnboardingProps) {
  const [step, setStep] = useState<OnboardingStep>("welcome");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<AvatarData | undefined>(undefined);
  const [nameError, setNameError] = useState("");

  useBackHandler(step === "setup", () => setStep("welcome"));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      const message = "Please enter your name to continue.";
      setNameError(message);
      toast.error(message);
      return;
    }

    onComplete(trimmed, avatar ?? getDefaultAvatarForName(trimmed));
  };

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden overflow-y-auto bg-gradient-to-br from-[#032619] via-[#063f2a] to-[#0a5c3c] text-white safe-top safe-bottom">
      {/* Ambient emerald glow layers */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-20 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl sm:h-96 sm:w-96" />
        <div className="absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-teal-300/15 blur-3xl sm:h-[28rem] sm:w-[28rem]" />
        <div className="absolute top-1/3 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-lime-300/10 blur-3xl" />
      </div>

      {step === "welcome" ? (
        <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col justify-between px-5 py-7 sm:px-8 sm:py-10 lg:justify-center">
          {/* Top brand pill on mobile/tablet */}
          <div className="flex items-center justify-center lg:hidden">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-950/45 px-3 py-1 text-[11px] font-semibold tracking-wider text-emerald-200 uppercase">
              <Sparkles className="h-3 w-3 text-emerald-300" />
              Personal Ledger
            </span>
          </div>

          <div className="my-auto flex flex-col items-center gap-8 py-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12">
            {/* Illustration column (top on mobile, right on desktop) */}
            <div className="w-full transition-transform duration-300 lg:order-2 lg:col-span-6">
              <LedgerIllustration />
            </div>

            {/* Copy + Desktop CTA column (middle on mobile, left on desktop) */}
            <div className="w-full max-w-lg text-center lg:order-1 lg:col-span-6 lg:max-w-none lg:text-left">
              <div className="mb-5 hidden lg:inline-flex">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-950/45 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-emerald-200 uppercase">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                  Offline-First Personal Ledger
                </span>
              </div>

              <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
                Hisaab Kitaab
              </h1>

              <p className="mt-3 text-lg font-semibold leading-snug text-emerald-100 sm:mt-4 sm:text-2xl">
                Keep track of what matters, together.
              </p>

              <p className="mt-2.5 text-sm font-medium text-emerald-200/80 sm:text-base">
                Your money. Your people. Your hisaab.
              </p>

              {/* Desktop inline CTA */}
              <div className="mt-8 hidden items-center gap-4 lg:flex">
                <button
                  type="button"
                  onClick={() => setStep("setup")}
                  className="group inline-flex min-w-[220px] items-center justify-center gap-2.5 rounded-2xl bg-emerald-400 px-8 py-4 text-base font-bold text-emerald-950 shadow-[0_18px_40px_-12px_rgba(52,211,153,0.65)] transition-all hover:bg-emerald-300 active:scale-[0.98]"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile / Tablet bottom CTA */}
          <div className="w-full pt-2 lg:hidden">
            <button
              type="button"
              onClick={() => setStep("setup")}
              className="group flex w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-400 px-6 py-4 text-base font-bold text-emerald-950 shadow-[0_18px_40px_-12px_rgba(52,211,153,0.65)] transition-all hover:bg-emerald-300 active:scale-[0.98]"
            >
              <span>Get Started</span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </main>
      ) : (
        <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center px-4 py-6 sm:px-6 sm:py-10">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep("welcome")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300/20 bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-100 transition-colors hover:bg-emerald-950/65 active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
            <span className="rounded-full border border-emerald-300/20 bg-emerald-950/40 px-3 py-1 text-[11px] font-medium text-emerald-200">
              Profile Setup
            </span>
          </div>

          <div className="w-full overflow-hidden rounded-3xl border border-white/15 bg-popover text-popover-foreground shadow-[0_32px_90px_-24px_rgba(2,44,34,0.75)]">
            <form onSubmit={handleSubmit} className="p-5 sm:p-7">
              <div className="mb-5 text-center sm:text-left">
                <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                  Create your profile
                </h2>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  Enter your name and pick an avatar or upload your photo.
                </p>
              </div>

              <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-7 lg:space-y-0">
                <div className="lg:col-span-7">
                  <AvatarPicker
                    name={name.trim() || "User"}
                    value={avatar}
                    onChange={setAvatar}
                  />
                </div>

                <div className="space-y-4 lg:col-span-5 lg:pt-2">
                  <div>
                    <label
                      htmlFor="onboarding-name-input"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                    >
                      Your Name
                    </label>
                    <input
                      id="onboarding-name-input"
                      autoFocus
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (nameError) setNameError("");
                      }}
                      placeholder="Enter your name"
                      className="w-full rounded-xl border border-border bg-input px-3.5 py-3 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    />
                    {nameError && (
                      <p className="mt-1.5 text-xs font-medium text-danger">
                        {nameError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={!name.trim()}
                    className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-950/20 transition-all hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-45"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            </form>
          </div>
        </main>
      )}
    </div>
  );
}
