import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { User, Mail, Phone, Lock, Eye, EyeOff, UserPlus } from "lucide-react";
import toast from "react-hot-toast";
import { signup as signupApi } from "../../api/auth.api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { Spinner } from "../../components/ui/Spinner.jsx";

const inputWrap =
  "flex items-center gap-3 rounded-xl border border-slate-300 bg-slate-50/60 px-4 transition focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/15";
const inputBase =
  "w-full bg-transparent py-3.5 text-base text-slate-900 outline-none placeholder:text-slate-400";
const labelCls = "mb-2 block text-base font-semibold text-slate-900";
const errorCls = "mt-1.5 text-sm text-red-500";

export const SignupPage = () => {
  const { setSession } = useAuth();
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
    setIsSubmitting(true);
    try {
      const data = await signupApi({
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
      });
      setSession(data);
      toast.success("Account created! Choose a plan to get started.");
      navigate("/pricing", { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Signup failed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-sky-50 to-emerald-50 px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-[520px] rounded-[28px] bg-white p-7 shadow-[0_20px_60px_-15px_rgba(30,64,175,0.30)] ring-1 ring-black/5 sm:p-9">
        <div className="flex flex-col items-center text-center">
          <img src="/ctrlbooksLogo.png" alt="CtrlBooks" className="h-14 w-auto" />
          <h2 className="mt-4 text-2xl font-bold text-slate-900">
            Create your account
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Start managing your billing in minutes.
          </p>
          <div className="mt-3 h-1 w-14 rounded-full bg-green-500" />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5">
          <div>
            <label className={labelCls}>Full Name</label>
            <div className={inputWrap}>
              <User className="h-5 w-5 shrink-0 text-slate-500" />
              <input
                className={inputBase}
                placeholder="Your name"
                autoComplete="name"
                {...register("name", { required: "Name is required" })}
              />
            </div>
            {errors.name && <p className={errorCls}>{errors.name.message}</p>}
          </div>

          <div>
            <label className={labelCls}>Email</label>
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
            {errors.email && <p className={errorCls}>{errors.email.message}</p>}
          </div>

          <div>
            <label className={labelCls}>Phone</label>
            <div className={inputWrap}>
              <Phone className="h-5 w-5 shrink-0 text-slate-500" />
              <input
                type="tel"
                className={inputBase}
                placeholder="10-digit mobile number"
                autoComplete="tel"
                {...register("phone", {
                  required: "Phone is required",
                  pattern: {
                    value: /^[0-9]{10}$/,
                    message: "Enter a valid 10-digit number",
                  },
                })}
              />
            </div>
            {errors.phone && <p className={errorCls}>{errors.phone.message}</p>}
          </div>

          <div>
            <label className={labelCls}>Password</label>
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
            <label className={labelCls}>Confirm Password</label>
            <div className={inputWrap}>
              <Lock className="h-5 w-5 shrink-0 text-slate-500" />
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
                <UserPlus className="h-5 w-5" />
                Create Account
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
