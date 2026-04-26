import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Store, Mail, Lock, User, ArrowRight, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { authAPI } from '../../api';

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z.string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Must have an uppercase letter')
    .regex(/[0-9]/, 'Must have a number'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const benefits = [
  '🛍️ Access to 50M+ products',
  '🚀 Lightning fast delivery',
  '💰 Exclusive member deals',
  '↩️ Hassle-free 7-day returns',
  '🔒 100% secure payments',
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState('form'); // 'form' | 'verify'
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    try {
      await authAPI.register({ name: data.name, email: data.email, password: data.password });
      setRegisteredEmail(data.email);
      setStep('verify');
      toast.success('Account created! Check your email for the OTP.');
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Registration failed');
    }
  };

  const verifyOTP = async () => {
    if (otp.length !== 6) { toast.error('Enter 6-digit OTP'); return; }
    setVerifying(true);
    try {
      await authAPI.verifyEmail({ email: registeredEmail, otp });
      toast.success('Email verified! Welcome to ShopEZ 🎉');
      navigate('/login');
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Invalid OTP');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left: Benefits */}
      <div className="hidden lg:flex flex-col bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 text-white p-12 relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/10" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-white/10" />

        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-2 mb-16">
            <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/30">
              <Store size={22} className="text-white" />
            </div>
            <span className="font-display font-bold text-2xl">ShopEZ</span>
          </Link>

          <div className="text-5xl mb-8">🎁</div>
          <h2 className="font-display text-4xl font-bold leading-tight mb-4">
            Join 10 Million+<br />Happy Shoppers
          </h2>
          <p className="text-white/80 text-lg mb-8">
            Create your free account and unlock exclusive deals, fast delivery, and a seamless shopping experience.
          </p>

          <div className="space-y-3">
            {benefits.map((benefit, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex items-center gap-3 bg-white/15 backdrop-blur-sm rounded-xl px-4 py-3"
              >
                <CheckCircle size={18} className="text-white shrink-0" />
                <span className="text-sm font-medium">{benefit}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Form */}
      <div className="flex items-center justify-center p-8 bg-white dark:bg-navy-950">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <Link to="/" className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center">
              <Store size={18} className="text-white" />
            </div>
            <span className="font-display font-bold text-xl text-navy-900 dark:text-white">Shop<span className="text-orange-500">EZ</span></span>
          </Link>

          {step === 'form' ? (
            <>
              <div className="mb-8">
                <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white mb-2">Create account</h1>
                <p className="text-slate-500">Already have an account? <Link to="/login" className="text-orange-500 font-medium hover:underline">Sign in</Link></p>
              </div>

              {/* Google OAuth */}
              <a
                href={`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/google`}
                className="flex items-center justify-center gap-3 w-full border-2 border-slate-200 dark:border-slate-700 rounded-xl py-3 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors mb-5"
              >
                <svg width="18" height="18" viewBox="0 0 18 18"><path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/><path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853"/><path d="M3.964 10.71c-.18-.54-.282-1.117-.282-1.71s.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/><path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/></svg>
                Continue with Google
              </a>

              <div className="flex items-center gap-3 mb-5">
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                <span className="text-xs text-slate-400">or sign up with email</span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="label">Full Name</label>
                  <div className="relative">
                    <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input {...register('name')} placeholder="John Doe" className={`input pl-10 ${errors.name ? 'input-error' : ''}`} autoComplete="name" />
                  </div>
                  {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="label">Email</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input {...register('email')} type="email" placeholder="you@example.com" className={`input pl-10 ${errors.email ? 'input-error' : ''}`} autoComplete="email" />
                  </div>
                  {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
                </div>

                <div>
                  <label className="label">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      {...register('password')}
                      type={showPassword ? 'text' : 'password'}
                      placeholder="8+ characters"
                      className={`input pl-10 pr-10 ${errors.password ? 'input-error' : ''}`}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
                </div>

                <div>
                  <label className="label">Confirm Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input {...register('confirmPassword')} type="password" placeholder="Repeat password" className={`input pl-10 ${errors.confirmPassword ? 'input-error' : ''}`} />
                  </div>
                  {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword.message}</p>}
                </div>

                <button type="submit" disabled={isSubmitting} className="btn-primary btn-lg w-full gap-2 mt-2">
                  {isSubmitting ? 'Creating account…' : 'Create Free Account'}
                  {!isSubmitting && <ArrowRight size={18} />}
                </button>
              </form>
            </>
          ) : (
            /* OTP Verification Step */
            <div>
              <div className="text-center mb-8">
                <div className="text-5xl mb-4">📧</div>
                <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white mb-2">Verify your email</h1>
                <p className="text-slate-500">We sent a 6-digit code to <strong>{registeredEmail}</strong></p>
              </div>

              <div className="mb-5">
                <label className="label text-center">Enter OTP</label>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="input text-center text-3xl tracking-[0.5em] font-mono py-4"
                />
              </div>

              <button onClick={verifyOTP} disabled={verifying || otp.length !== 6} className="btn-primary btn-lg w-full">
                {verifying ? 'Verifying…' : 'Verify & Continue'}
              </button>

              <button onClick={() => setStep('form')} className="w-full text-center text-sm text-slate-400 hover:text-orange-500 mt-4 transition-colors">
                ← Back to registration
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
