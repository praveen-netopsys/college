import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CreditCard,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import campusBg from '../../assets/campus-bg.jpg';
import vizagLogo from '../../assets/vizag-sainik-logo.png';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/authStore';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;
type RoleTab = 'ADMIN' | 'FACULTY' | 'STUDENT';

const rolePresets: Record<RoleTab, { label: string; email: string; pass: string }> = {
  ADMIN: { label: 'Admin', email: 'admin@edupulse.edu', pass: 'Admin@123' },
  FACULTY: { label: 'Faculty', email: 'faculty@edupulse.edu', pass: 'Faculty@123' },
  STUDENT: { label: 'Student', email: 'student@edupulse.edu', pass: 'Student@123' },
};

export function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [serverError, setServerError] = useState('');
  const [activeTab, setActiveTab] = useState<RoleTab>('ADMIN');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotHint, setForgotHint] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const handleRoleSwitch = (role: RoleTab) => {
    setActiveTab(role);
    setValue('email', rolePresets[role].email);
    setValue('password', rolePresets[role].pass);
  };

  const onSubmit = async (values: LoginForm) => {
    setServerError('');
    try {
      const { data } = await apiClient.post('/auth/login', values);
      const { user, accessToken, refreshToken } = data.data;
      setAuth(user, accessToken, refreshToken);
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Unable to sign in. Check your credentials.';
      setServerError(msg);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-x-hidden bg-gradient-to-br from-[#F1F6FF] via-[#E8F1FF] to-[#DCE9FF] lg:h-screen lg:overflow-hidden">
      {/* Campus Background Image with Subtle Blend */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-95"
        style={{ backgroundImage: `url(${campusBg})` }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#F8FAFC]/80 via-[#F8FAFC]/20 to-[#E8F0FE]/55" />

      {/* Bottom Dark Navy Curved Wave */}
      <svg
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-8 left-0 h-48 w-full lg:h-52"
      >
        <path
          d="M0,40 C260,-10 540,95 920,165 C1150,205 1320,215 1440,205 L1440,260 L0,260 Z"
          fill="#10295B"
          opacity="0.96"
        />
      </svg>

      {/* Main Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-6 py-4 lg:px-10 lg:py-5">
        {/* Top Brand Header */}
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-xl bg-white/95 px-3.5 py-2 shadow-md">
            <img
              src={vizagLogo}
              alt="Vizag Sainik Academy"
              className="h-11 w-auto object-contain"
            />
          </div>
          <div className="hidden h-7 w-px bg-slate-300 sm:block" />
          <p className="hidden text-xs font-semibold tracking-wider text-slate-700 sm:block">
            Learn &bull; Grow &bull; Excel
          </p>
        </div>

        {/* Split Hero + Login Card */}
        <div className="my-auto grid items-center gap-6 py-2 lg:grid-cols-12">
          {/* Left Hero Copy & Feature Strip */}
          <div className="flex flex-col justify-between space-y-10 lg:col-span-7">
            <div className="max-w-lg rounded-2xl bg-white/45 p-4 backdrop-blur-[2px] sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
              <p className="text-xl font-semibold text-[#0F2859] sm:text-2xl">Welcome to</p>
              <h1 className="mt-0.5 text-3xl font-extrabold tracking-tight text-[#1D4ED8] drop-shadow-xs sm:text-5xl">
                Vizag Sainik Academy
              </h1>
              <p className="mt-2 text-sm font-semibold text-slate-800 sm:text-base">
                Smart Academy Management for a Brighter Future
              </p>
              <div className="mt-2.5 h-1 w-14 rounded-full bg-[#2563EB]" />
            </div>

            {/* 4 Feature Icons seated inside the Navy Wave */}
            <div className="rounded-2xl bg-[#10295B]/90 p-4 text-white lg:bg-transparent lg:p-0 lg:pt-6">
              <div className="grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Manage\nStudents', icon: Users, bg: 'bg-blue-100 text-[#2563EB]' },
                  { label: 'Empower\nFaculty', icon: UserCheck, bg: 'bg-emerald-100 text-[#10B981]' },
                  { label: 'Track\nFees', icon: CreditCard, bg: 'bg-purple-100 text-[#7C3AED]' },
                  { label: 'Analyze\nPerformance', icon: BarChart3, bg: 'bg-sky-100 text-[#0284C7]' },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <div
                      key={f.label}
                      className="flex flex-col items-center text-center sm:border-r sm:border-white/20 sm:last:border-r-0"
                    >
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full shadow-sm ${f.bg}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <p className="mt-1.5 whitespace-pre-line text-[11px] font-medium leading-tight text-slate-100">
                        {f.label}
                      </p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 font-serif text-xs italic text-blue-100">
                Building Knowledge. Shaping Tomorrow.
              </p>
            </div>
          </div>

          {/* Right Floating Login Card */}
          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <div className="relative w-full max-w-md rounded-3xl border border-white/80 bg-white/95 p-6 pt-10 shadow-2xl backdrop-blur-md">
              {/* Top Floating Graduation Cap Emblem */}
              <div className="absolute -top-7 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#2563EB] to-[#0F2859] text-white shadow-lg">
                <GraduationCap className="h-6 w-6" />
              </div>

              <div className="text-center">
                <h2 className="text-xl font-bold text-[#0F2859]">Login to Your Account</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Access your dashboard and manage college operations
                </p>
              </div>

              {/* Role Pill Selector */}
              <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                {(['ADMIN', 'FACULTY', 'STUDENT'] as RoleTab[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleSwitch(r)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      activeTab === r
                        ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {rolePresets[r].label}
                  </button>
                ))}
              </div>

              {serverError && (
                <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {serverError}
                </div>
              )}

              {forgotHint && (
                <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
                  Contact your college administrator to reset your password, or change it anytime from <strong>My Profile</strong> after signing in.
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-3">
                <div>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      {...register('email')}
                      placeholder="Enter Email Address"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                    />
                  </div>
                  {errors.email && (
                    <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      {...register('password')}
                      placeholder="Enter Password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-10 text-sm text-slate-900 placeholder-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex cursor-pointer items-center gap-2 text-slate-600">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-slate-300 text-[#2563EB]"
                    />
                    Remember Me
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotHint((f) => !f)}
                    className="font-semibold text-[#2563EB] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:brightness-105 disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" />
                  {isSubmitting ? 'Signing in...' : 'Login'}
                </button>
              </form>

              <div className="my-3 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] font-medium text-slate-400">Or continue with</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <button
                type="button"
                onClick={() => handleRoleSwitch(activeTab)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                Secure Access (Fill {rolePresets[activeTab].label} Demo)
              </button>

              <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                <span>Your data is safe with us</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Footer */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 bg-white/95 px-6 py-2 text-[11px] text-slate-600 lg:px-10">
        <span>&copy; 2026 Vizag Sainik Academy. All Rights Reserved.</span>
        <span>
          Powered by <strong className="text-[#2563EB]">Vizag Sainik Academy Management System</strong>
        </span>
      </footer>
    </div>
  );
}
