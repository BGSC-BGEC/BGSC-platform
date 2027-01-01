import React, { useState, forwardRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Loader2, Check, AlertCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { BDomeLineArt } from "@/components/ui/bdome-line-art";
import "@/styles/landing.css";

export interface GlassInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  containerClassName?: string;
  rightElement?: React.ReactNode;
  isError?: boolean;
}

export const GlassInput = forwardRef<HTMLInputElement, GlassInputProps>(
  ({ className = "", containerClassName = "", rightElement, isError = false, ...inputProps }, ref) => {
    return (
      <div
        className={cn(
          "relative w-full h-[48px] flex items-center px-3.5 rounded-xl bg-neutral-50 border transition-colors duration-200",
          isError
            ? "border-rose-500/60"
            : "border-neutral-200 hover:border-neutral-300 focus-within:border-[#ea580c] focus-within:bg-white",
          containerClassName
        )}
      >
        <input
          ref={ref}
          data-plain-input
          className={cn(
            "w-full h-full bg-transparent text-black placeholder:text-neutral-400 border-none outline-none text-[14.5px] font-medium leading-none focus:ring-0",
            rightElement ? "pr-9" : "pr-0",
            className
          )}
          {...inputProps}
        />
        {rightElement && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center">
            {rightElement}
          </div>
        )}
      </div>
    );
  }
);
GlassInput.displayName = "GlassInput";

export interface SpaceLoginProps {
  title?: string;
  subtitle?: string;
  onSubmit?: (data: { email: string; password: string; rememberMe: boolean }) => Promise<void> | void;
  onForgotPassword?: (email: string) => Promise<void> | void;
  onResetPassword?: (data: { email: string; otp: string; newPassword: string }) => Promise<void> | void;
  onSignUp?: () => void;
  onBackToLanding?: () => void;
  className?: string;
  defaultEmail?: string;
  errorMessage?: string | null;
  onClearError?: () => void;
}

export function SpaceLogin({
  title = "BITS Play Admin Console",
  subtitle = "Coordinators, Core Organizers & Founders",
  onSubmit,
  onForgotPassword,
  onResetPassword,
  onSignUp,
  onBackToLanding,
  className,
  defaultEmail = "",
  errorMessage,
  onClearError,
}: SpaceLoginProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Real 6-digit OTP password reset state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<"email" | "otp" | "done">("email");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);

  const closeForgot = () => {
    setShowForgotModal(false);
    setForgotStep("email");
    setForgotEmail("");
    setForgotOtp("");
    setForgotNewPassword("");
    setForgotError(null);
    setForgotBusy(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || isLoading) return;

    onClearError?.();
    setIsLoading(true);

    try {
      if (onSubmit) {
        await onSubmit({ email: email.trim(), password, rememberMe });
      }
      setIsSuccess(true);
    } catch {
      setIsSuccess(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim() || forgotBusy) return;
    setForgotError(null);
    setForgotBusy(true);
    try {
      await onForgotPassword?.(forgotEmail.trim());
      setForgotStep("otp");
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : "Could not send reset code.");
    } finally {
      setForgotBusy(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotOtp.trim() || forgotNewPassword.length < 8 || forgotBusy) return;
    setForgotError(null);
    setForgotBusy(true);
    try {
      await onResetPassword?.({
        email: forgotEmail.trim(),
        otp: forgotOtp.trim(),
        newPassword: forgotNewPassword,
      });
      setForgotStep("done");
      setTimeout(closeForgot, 1600);
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : "Invalid code or password.");
    } finally {
      setForgotBusy(false);
    }
  };

  return (
    <div
      className={cn(
        "kl-root kl-hero-bg relative h-screen w-full flex flex-col items-center justify-center overflow-hidden px-5 py-6 select-none",
        className
      )}
    >
      {/* Subtle BITS Goa B-Dome line art anchored at the bottom */}
      <BDomeLineArt
        color="#ea580c"
        strokeWidth={1.6}
        opacity={0.16}
        className="fixed bottom-0 left-1/2 -translate-x-1/2 z-0 w-[96vw] max-w-[820px] h-auto"
      />

      {/* Top-left back link */}
      {onBackToLanding && (
        <button
          type="button"
          onClick={onBackToLanding}
          className="fixed top-5 left-5 sm:left-8 z-20 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span>&larr; Back to Home</span>
        </button>
      )}

      {/* Centered crisp light card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-[410px] rounded-2xl bg-white p-6 sm:p-7 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.32)] border border-neutral-200/80"
      >
        <div className="flex flex-col items-center mb-6 text-center">
          <img
            src="/bits-play-logo.webp"
            alt="BITS Play"
            className="w-12 h-12 mb-3 rounded-xl object-cover shrink-0 select-none"
            draggable={false}
          />
          <h1 className="kl-heading text-2xl sm:text-[26px] font-semibold tracking-[-0.02em] text-black">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs sm:text-[13px] text-neutral-500 mt-1 font-medium">
              {subtitle}
            </p>
          )}
        </div>

        <AnimatePresence>
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="w-full mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              {onClearError && (
                <button
                  type="button"
                  onClick={onClearError}
                  className="p-1 hover:bg-rose-100 rounded text-rose-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="space-email" className="text-xs font-semibold text-neutral-700">
              Username or Email
            </label>
            <GlassInput
              id="space-email"
              type="text"
              required
              autoComplete="username"
              placeholder="name@goa.bits-pilani.ac.in or username"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMessage) onClearError?.();
              }}
              isError={Boolean(errorMessage)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="space-password" className="text-xs font-semibold text-neutral-700">
              Password
            </label>
            <GlassInput
              id="space-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMessage) onClearError?.();
              }}
              isError={Boolean(errorMessage)}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 text-[#ea580c]" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              }
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 text-neutral-600 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-neutral-300 text-[#ea580c] focus:ring-[#ea580c]"
              />
              <span>Remember me</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setForgotEmail(email.includes("@") ? email : "");
                setShowForgotModal(true);
              }}
              className="text-[#ea580c] font-semibold hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoading || isSuccess}
            className={cn(
              "w-full h-11 rounded-full font-semibold text-sm text-white transition-all flex items-center justify-center cursor-pointer",
              isSuccess
                ? "bg-emerald-600"
                : "bg-[#ea580c] hover:bg-[#c2410c] disabled:opacity-60"
            )}
          >
            <AnimatePresence mode="wait">
              {isLoading ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2"
                >
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </motion.div>
              ) : isSuccess ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Signed in</span>
                </motion.div>
              ) : (
                <motion.span
                  key="text"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  Sign In
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <div className="text-center text-xs text-neutral-500 mt-0.5">
            <span>Need privileges? </span>
            <button
              type="button"
              onClick={onSignUp}
              className="text-[#ea580c] font-semibold hover:underline cursor-pointer"
            >
              Request Access
            </button>
          </div>
        </form>
      </motion.div>

      {/* Real 6-Digit OTP Password Recovery Modal */}
      <AnimatePresence>
        {showForgotModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.96 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.96 }}
              className="w-full max-w-md p-6 rounded-2xl bg-white border border-neutral-200 text-black shadow-2xl relative"
            >
              <button
                type="button"
                onClick={closeForgot}
                className="absolute top-4 right-4 p-1 text-neutral-400 hover:text-black cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="kl-heading text-lg font-semibold mb-1.5">Password Recovery</h3>

              {forgotError && (
                <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{forgotError}</span>
                </div>
              )}

              {forgotStep === "done" ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>Password reset! You can now sign in with your new password.</span>
                </div>
              ) : forgotStep === "email" ? (
                <form onSubmit={handleRequestReset} className="flex flex-col gap-3">
                  <p className="text-xs text-neutral-500">
                    Enter your registered email to receive a 6-digit password reset code.
                  </p>
                  <GlassInput
                    type="email"
                    required
                    placeholder="name@goa.bits-pilani.ac.in"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={forgotBusy}
                    className="w-full h-11 rounded-full bg-[#ea580c] hover:bg-[#c2410c] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
                  >
                    {forgotBusy ? "Sending..." : "Send 6-Digit Code"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset} className="flex flex-col gap-3">
                  <p className="text-xs text-neutral-500">
                    Enter the 6-digit code sent to <strong>{forgotEmail}</strong> and choose a new password (8+ characters).
                  </p>
                  <GlassInput
                    type="text"
                    required
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit OTP code"
                    value={forgotOtp}
                    onChange={(e) => setForgotOtp(e.target.value)}
                  />
                  <GlassInput
                    type="password"
                    required
                    minLength={8}
                    placeholder="New password (min 8 chars)"
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={forgotBusy}
                    className="w-full h-11 rounded-full bg-[#ea580c] hover:bg-[#c2410c] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
                  >
                    {forgotBusy ? "Resetting..." : "Reset Password"}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default SpaceLogin;
