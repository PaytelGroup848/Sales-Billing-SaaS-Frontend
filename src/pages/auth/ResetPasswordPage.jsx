import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Lock, Eye, EyeOff, ShieldCheck, ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import { resetPassword } from "../../api/auth.api.js";
import { Spinner } from "../../components/ui/Spinner.jsx";

const inputWrap =
  "flex items-center gap-3 rounded-xl border border-slate-300 bg-slate-50/60 px-4 transition focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/15";
const inputBase =
  "w-full bg-transparent py-3.5 text-base text-slate-900 outline-none placeholder:text-slate-400";
const labelCls = "mb-2 block text-base font-semibold text-slate-900";
const errorCls = "mt-1.5 text-sm text-red-500";

export const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const onSubmit = async (values) => {
    if (!token) {
      toast.error("Reset token is missing from the link");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await resetPassword(token, values.password);
      toast.success(res?.message || "Password reset successfully");
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Invalid or expired reset link",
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
            Set a new password
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Choose a strong password to secure your account.
          </p>
          <div className="mt-3 h-1 w-14 rounded-full bg-green-500" />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5">
          <div>
            <label className={labelCls}>New Password</label>
            <div className={inputWrap}>
              <Lock className="h-5 w-5 shrink-0 text-slate-500" />
              <input
                type={showPassword ? "text" : "password"}
                className={inputBase}
                placeholder="Minimum 6 characters"
                autoComplete="new-password"
                {...register("password", {
                  required: "Password is required",
                  minLength: { value: 6, message: "Minimum 6 characters" },
                })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="shrink-0 text-slate-500 transition hover:text-slate-800"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className={errorCls}>{errors.password.message}</p>
            )}
          </div>

          <div>
            <label className={labelCls}>Confirm New Password</label>
            <div className={inputWrap}>
              <ShieldCheck className="h-5 w-5 shrink-0 text-slate-500" />
              <input
                type={showPassword ? "text" : "password"}
                className={inputBase}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                {...register("confirmPassword", {
                  required: "Please confirm your password",
                  validate: (value) =>
                    value === watch("password") || "Passwords do not match",
                })}
              />
            </div>
            {errors.confirmPassword && (
              <p className={errorCls}>{errors.confirmPassword.message}</p>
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
                <ShieldCheck className="h-5 w-5" />
                Reset Password
              </>
            )}
          </button>
        </form>

        <Link
          to="/login"
          className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to login
        </Link>
      </div>
    </div>
  );
};
