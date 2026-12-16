import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Mail, ArrowLeft, Send } from "lucide-react";
import toast from "react-hot-toast";
import { forgotPassword } from "../../api/auth.api.js";
import { Spinner } from "../../components/ui/Spinner.jsx";

const inputWrap =
  "flex items-center gap-3 rounded-xl border border-slate-300 bg-slate-50/60 px-4 transition focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/15";
const inputBase =
  "w-full bg-transparent py-3.5 text-base text-slate-900 outline-none placeholder:text-slate-400";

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
      toast.error(
        error.response?.data?.message || "Could not send reset link",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-sky-50 to-emerald-50 px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-[480px] rounded-[28px] bg-white p-7 shadow-[0_20px_60px_-15px_rgba(30,64,175,0.30)] ring-1 ring-black/5 sm:p-9">
        <div className="flex flex-col items-center text-center">
          <img src="/ctrlbooksLogo.png" alt="CtrlBooks" className="h-14 w-auto" />
          <h2 className="mt-4 text-2xl font-bold text-slate-900">
            Forgot your password?
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Enter your email and we&apos;ll send you a reset link.
          </p>
          <div className="mt-3 h-1 w-14 rounded-full bg-green-500" />
        </div>

        {isSent ? (
          <div className="mt-7 rounded-xl border border-green-200 bg-green-50 p-5 text-center">
            <p className="text-sm font-medium text-green-800">
              If an account exists for that email, a password reset link has been
              sent. Please check your inbox (and spam folder) — the link is valid
              for 10 minutes.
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
            <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5">
              <div>
                <label className="mb-2 block text-base font-semibold text-slate-900">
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
                  <p className="mt-1.5 text-sm text-red-500">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-lg font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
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

            <p className="mt-6 text-center text-sm text-slate-600">
              Remembered it?{" "}
              <Link
                to="/login"
                className="font-semibold text-indigo-600 hover:text-indigo-800"
              >
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
};
