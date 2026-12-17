import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Mail, ArrowLeft, Send, BookOpen } from "lucide-react";
import toast from "react-hot-toast";
import { forgotPassword } from "../../api/auth.api.js";
import { Spinner } from "../../components/ui/Spinner.jsx";

const WHATSAPP_NUMBER = "9193114723575";
const USER_GUIDE_URL = "#";
const WHATSAPP_MESSAGE =
  "Hi, I have a query related to CtrlBooks billing software. Please help me.";

const inputWrap =
  "flex items-center gap-3 rounded-xl border border-slate-300 bg-slate-50/60 px-4 transition focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/15";

const inputBase =
  "w-full min-w-0 bg-transparent py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400";

export const ForgotPasswordPage = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (values) => {
    setIsSubmitting(true);

    try {
      const res = await forgotPassword(values.email);

      toast.success(res?.message || "Password reset link sent to your email");

      setIsSent(true);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not send reset link");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="relative h-[100dvh] w-full overflow-hidden bg-gradient-to-br from-white via-sky-50 to-emerald-50 lg:bg-cover lg:bg-left lg:bg-no-repeat"
      style={{ backgroundImage: "var(--login-bg)" }}
    >
      <style>{`
        :root {
          --login-bg: none;
        }

        @media (min-width: 1024px) {
          :root {
            --login-bg: url("/ctrlbookLogin.webp");
          }
        }
      `}</style>

      {/* Main Container */}
      <div className="flex h-full w-full items-center justify-center overflow-hidden px-3 py-2 sm:px-5 lg:justify-end lg:pr-[7vw]">
        {/* Forgot Password Card */}
        <div className="flex max-h-full w-full max-w-[440px] flex-col overflow-y-auto rounded-[24px] bg-white p-5 shadow-[0_20px_60px_-15px_rgba(30,64,175,0.30)] ring-1 ring-black/5 sm:p-6 lg:p-7">
          {/* Header */}
          <div className="flex shrink-0 flex-col items-center text-center">
            <img
              src="/ctrlbooksLogo.png"
              alt="CtrlBooks"
              className="h-11 w-auto sm:h-12"
            />

            <h2 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
              Forgot your password?
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Enter your email and we'll send you a reset link.
            </p>

            <div className="mt-2 h-1 w-12 rounded-full bg-green-500" />
          </div>

          {/* Success State */}
          {isSent ? (
            <div className="mt-5 shrink-0 rounded-xl border border-green-200 bg-green-50 p-4 text-center">
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                <Mail className="h-5 w-5 text-green-600" />
              </div>

              <p className="text-sm font-medium leading-relaxed text-green-800">
                If an account exists for that email, a password reset link has
                been sent. Please check your inbox and spam folder. The link is
                valid for 10 minutes.
              </p>

              <Link
                to="/login"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to login
              </Link>
            </div>
          ) : (
            <>
              {/* Form */}
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="mt-5 shrink-0 space-y-4"
              >
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-900">
                    Email
                  </label>

                  <div className={inputWrap}>
                    <Mail className="h-5 w-5 shrink-0 text-slate-500" />

                    <input
                      type="email"
                      className={inputBase}
                      placeholder="you@company.com"
                      autoComplete="email"
                      {...register("email", {
                        required: "Email is required",
                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                          message: "Enter a valid email",
                        },
                      })}
                    />
                  </div>

                  {errors.email && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-base font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <Spinner size="sm" />
                  ) : (
                    <>
                      <Send className="h-5 w-5" />
                      Send Reset Link
                    </>
                  )}
                </button>
              </form>

              {/* Login Link */}
              <p className="mt-4 shrink-0 text-center text-xs font-bold text-slate-600">
                Remembered it?{" "}
                <Link
                  to="/login"
                  className="font-bold text-indigo-600 hover:text-indigo-800"
                >
                  Login account
                </Link>
              </p>
            </>
          )}

          {/* Help Separator */}
          <div className="mt-4 flex shrink-0 items-center gap-3 text-xs text-slate-500">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="font-medium">Need help?</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Support Links */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-blue-600">
            {/* WhatsApp Support */}
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 transition hover:text-green-600"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-4 w-4 text-[#25D366]"
                aria-hidden="true"
              >
                <path d="M20.52 3.48A11.87 11.87 0 0 0 12.07 0C5.49 0 .13 5.35.13 11.93c0 2.1.55 4.15 1.6 5.96L0 24l6.27-1.64a11.92 11.92 0 0 0 5.8 1.48h.01c6.58 0 11.93-5.35 11.93-11.93 0-3.19-1.24-6.19-3.49-8.43ZM12.08 21.8h-.01a9.9 9.9 0 0 1-5.05-1.39l-.36-.21-3.72.98.99-3.63-.23-.37a9.86 9.86 0 0 1-1.52-5.25c0-5.45 4.44-9.89 9.9-9.89a9.82 9.82 0 0 1 7 2.9 9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.9-9.9 9.9Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.18.2-.35.22-.65.07-.3-.15-1.26-.47-2.4-1.48-.89-.8-1.49-1.78-1.67-2.08-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.35.2 1.86.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.18-1.42-.08-.13-.28-.2-.58-.35Z" />
              </svg>

              <span>Contact Support</span>
            </a>

            <span className="hidden h-4 w-px bg-slate-300 sm:block" />

            {/* User Guide */}
            <a
              href={USER_GUIDE_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 transition hover:text-blue-800"
            >
              <BookOpen className="h-4 w-4" />
              User Guide
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
