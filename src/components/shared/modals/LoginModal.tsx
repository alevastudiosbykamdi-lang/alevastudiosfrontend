"use client";

import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/src/components/ui/dialog";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import Link from "next/link";
import { requestCode, verifyCode } from "@/src/api/features/auth";
import { syncGuestCartToServer } from "@/src/hooks/SyncGuestTOCart";

type ModalView = "email" | "code";

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const emptyDigits = () => Array<string>(CODE_LENGTH).fill("");

interface LoginModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => Promise<void> | void;
}

const LoginModal = ({ open, onOpenChange, onSuccess }: LoginModalProps) => {
  const [view, setView] = useState<ModalView>("email");
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState(""); // email the current code was sent to
  const [digits, setDigits] = useState<string[]>(emptyDigits);
  const [countdown, setCountdown] = useState(0);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const trimmedEmail = email.trim();
  const isEmailValid = EMAIL_REGEX.test(trimmedEmail);

  // Reset everything whenever the modal closes (user closes it, parent closes
  // it, or it closes after a successful login).
  useEffect(() => {
    if (!open) {
      setView("email");
      setEmail("");
      setSentTo("");
      setDigits(emptyDigits());
      setCountdown(0);
      setAcceptedTerms(false);
    }
  }, [open]);

  // Resend countdown: one timeout per tick.
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const focusInput = (index: number) => {
    setTimeout(() => inputRefs.current[index]?.focus(), 0);
  };

  const requestCodeMutation = useMutation({
    mutationFn: requestCode,
    onSuccess: (_data, variables) => {
      setSentTo(variables.email);
      setView("code");
      setDigits(emptyDigits());
      setCountdown(RESEND_SECONDS);
      focusInput(0);
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't send code, please try again"
      );
    },
  });

  // const verifyCodeMutation = useMutation({
  //   mutationFn: verifyCode,
  //   onSuccess: async () => {
  //     // The user is authenticated at this point, so a cart sync failure
  //     // must not block the login.
  //     try {
  //       await syncGuestCartToServer();
  //     } catch {
  //       toast.error("We couldn't merge your guest cart");
  //     }

  //     onOpenChange(false);

  //     try {
  //       await onSuccess?.();
  //     } catch (error) {
  //       toast.error(
  //         error instanceof Error
  //           ? error.message
  //           : "Something went wrong after login"
  //       );
  //     }
  //   },
  //   onError: (error) => {
  //     toast.error(
  //       error instanceof Error ? error.message : "Invalid or expired code"
  //     );
  //     setDigits(emptyDigits());
  //     // Inputs are still disabled during this render, so defer the focus.
  //     focusInput(0);
  //   },
  // });
const verifyCodeMutation = useMutation({
  mutationFn: verifyCode,

  onSuccess: async () => {
    onOpenChange(false);
    try {
      await onSuccess?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong after login"
      );
    }
  },

  onError: (error) => {
    toast.error(
      error instanceof Error ? error.message : "Invalid or expired code"
    );

    setDigits(emptyDigits());
    focusInput(0);
  },
});
  const handleSendCode = (event: React.FormEvent) => {
    event.preventDefault();

    if (!isEmailValid || !acceptedTerms || requestCodeMutation.isPending) {
      return;
    }

    // Going back and re-submitting the same email during the cooldown:
    // just return to the code screen instead of sending another code.
    if (countdown > 0 && trimmedEmail === sentTo) {
      setView("code");
      focusInput(0);
      return;
    }

    requestCodeMutation.mutate({ email: trimmedEmail });
  };

  // Writes a string of digits into the inputs starting at `start`,
  // used for typing, pasting and SMS/email autofill.
  const fillDigits = (start: number, raw: string) => {
    if (verifyCodeMutation.isPending) return;

    const incoming = raw.replace(/\D/g, "");
    const next = [...digits];

    if (!incoming) {
      next[start] = "";
      setDigits(next);
      return;
    }

    for (let i = 0; i < incoming.length && start + i < CODE_LENGTH; i++) {
      next[start + i] = incoming[i];
    }
    setDigits(next);

    const lastFilled = Math.min(start + incoming.length, CODE_LENGTH - 1);
    inputRefs.current[lastFilled]?.focus();

    const fullCode = next.join("");
    if (fullCode.length === CODE_LENGTH) {
      verifyCodeMutation.mutate({ email: sentTo, code: fullCode });
    }
  };

  const handleDigitChange = (index: number, value: string) => {
    fillDigits(index, value);
  };

  const handleDigitKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleDigitPaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    fillDigits(0, event.clipboardData.getData("text").slice(0, CODE_LENGTH));
  };

  const handleResend = () => {
    if (countdown > 0 || requestCodeMutation.isPending) return;
    requestCodeMutation.mutate({ email: sentTo });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:min-w-112 w-full rounded-3xl border-0 bg-white p-4 md:p-8 shadow-2xl">
        {view === "email" && (
          <>
            <DialogHeader>
              <DialogTitle className="font-sans text-2xl text-black">
                Login / Signup
              </DialogTitle>

              <DialogDescription className="mt-2 text-sm leading-6 text-gray-500">
                Please enter your email and we&apos;ll send you a login/signup
                code.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSendCode} className="mt-7 space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-2 block text-sm font-sans font-medium text-black"
                >
                  Email
                </label>

                <input
                  id="login-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  autoFocus
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-4 text-sm outline-none transition focus:border-black"
                />
              </div>

              <div className="flex items-start gap-3">
                <input
                  id="accept-terms"
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#A56423]"
                />

                <label
                  htmlFor="accept-terms"
                  className="text-sm font-sans text-black"
                >
                  I have read and agree to the{" "}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="font-semibold text-blue-600 text-xs underline"
                  >
                    Terms and Conditions
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="font-semibold text-blue-600 text-xs underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </label>
              </div>

              <button
                type="submit"
                disabled={
                  requestCodeMutation.isPending ||
                  !acceptedTerms ||
                  !isEmailValid
                }
                className="flex h-12 w-full items-center justify-center rounded-full bg-black text-sm font-medium text-white transition-all duration-300 hover:bg-black/85 disabled:opacity-60"
              >
                {requestCodeMutation.isPending ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  "Send Code"
                )}
              </button>
            </form>
          </>
        )}

        {view === "code" && (
          <>
            <button
              type="button"
              onClick={() => setView("email")}
              className="mb-6 flex items-center gap-2 text-sm text-gray-500 transition-colors hover:text-black"
            >
              <ArrowLeft size={16} />
              Back
            </button>

            <DialogHeader>
              <DialogTitle className="font-(--font-prata) text-3xl text-black">
                Enter your code
              </DialogTitle>

              <DialogDescription className="mt-2 text-sm leading-6 text-gray-500">
                We sent a 6-digit code to{" "}
                <span className="font-medium text-black">{sentTo}</span>.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-7 flex justify-between overflow-auto gap-1 md:gap-3">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  aria-label={`Digit ${index + 1}`}
                  value={digit}
                  disabled={verifyCodeMutation.isPending}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(index, e)}
                  onPaste={handleDigitPaste}
                  onFocus={(e) => e.target.select()}
                  className="h-10 md:h-12 w-10 md:w-12 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] text-center text-xl font-semibold outline-none transition focus:border-black disabled:opacity-60"
                />
              ))}
            </div>

            {verifyCodeMutation.isPending && (
              <div className="mt-4 flex justify-center">
                <Loader2 className="animate-spin text-gray-400" size={18} />
              </div>
            )}

            <div className="mt-6 text-center text-sm text-gray-500">
              {countdown > 0 ? (
                <span>Resend code in {countdown}s</span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={requestCodeMutation.isPending}
                  className="font-medium text-black underline underline-offset-4 disabled:opacity-60"
                >
                  {requestCodeMutation.isPending ? "Sending..." : "Resend code"}
                </button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default LoginModal;