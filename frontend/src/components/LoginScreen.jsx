import React, { useState } from 'react';
import { Phone, Lock, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { loginUser } from '../services/api.js';

export function LoginScreen({ onLoginSuccess, sessionNotice = '' }) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(sessionNotice);
  const [errorKey, setErrorKey] = useState(0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || isTransitioning) return;

    const trimmedPhone = phoneNumber.trim();
    const errors = {};
    if (!trimmedPhone) {
      errors.phoneNumber = 'Phone number is required.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }

    if (errors.phoneNumber || errors.password) {
      setFieldErrors(errors);
      setFormError('');
      setErrorKey((k) => k + 1);
      return;
    }

    setFormError('');
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const res = await loginUser(trimmedPhone, password);
      if (!res?.token) {
        throw new Error('Authentication token was not returned by the server.');
      }

      setIsSubmitting(false);
      setIsTransitioning(true);
      setTimeout(() => {
        onLoginSuccess(res.token, res.user || null);
      }, 200);
    } catch (err) {
      setFormError(err?.message || 'Invalid phone number or password.');
      setErrorKey((k) => k + 1);
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`login-page transition-opacity duration-300 ${
        isTransitioning ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <img
        src="/images/iccc-login-bg.jpg"
        alt=""
        aria-hidden="true"
        className="login-background"
      />

      {/* Centered Glassmorphic Login Card */}
      <div
        className="login-card w-[90%] max-w-[400px] rounded-[18px] border border-white/75 bg-white/85 p-7 sm:p-8 shadow-[0_20px_50px_rgba(23,50,77,0.18)] backdrop-blur-md transition-all duration-300"
      >
        <div className="text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#17324D]">
            Welcome Back
          </h1>
          <p className="mt-1.5 text-sm font-medium text-slate-600">
            Sign in to access the ICCC Analysis Portal
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {/* Authentication Error Alert */}
          {formError && (
            <div
              key={errorKey}
              role="alert"
              className="animate-login-error flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/95 px-3.5 py-2.5 text-xs font-semibold text-rose-700 shadow-2xs"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{formError}</span>
            </div>
          )}

          {/* Phone Number Field */}
          <div>
            <label
              htmlFor="login-phone"
              className="mb-1.5 block text-xs font-bold tracking-wide text-[#17324D] uppercase"
            >
              Phone Number
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <Phone className="h-4 w-4" />
              </span>
              <input
                id="login-phone"
                name="phone_number"
                type="text"
                autoComplete="username"
                value={phoneNumber}
                disabled={isSubmitting}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  if (fieldErrors.phoneNumber) {
                    setFieldErrors((prev) => ({ ...prev, phoneNumber: '' }));
                  }
                  if (formError) setFormError('');
                }}
                placeholder="Enter phone number"
                aria-invalid={Boolean(fieldErrors.phoneNumber)}
                className={`w-full rounded-xl border bg-white/95 py-3 pr-3.5 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 shadow-2xs transition-all focus:outline-none disabled:opacity-60 ${
                  fieldErrors.phoneNumber
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                    : 'border-slate-300/90 focus:border-[#17324D] focus:ring-3 focus:ring-[#17324D]/15'
                }`}
              />
            </div>
            {fieldErrors.phoneNumber && (
              <p className="mt-1 text-xs font-semibold text-rose-600">
                {fieldErrors.phoneNumber}
              </p>
            )}
          </div>

          {/* Password Field */}
          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-bold tracking-wide text-[#17324D] uppercase"
            >
              Password
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <Lock className="h-4 w-4" />
              </span>
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                disabled={isSubmitting}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }
                  if (formError) setFormError('');
                }}
                placeholder="Enter password"
                aria-invalid={Boolean(fieldErrors.password)}
                className={`w-full rounded-xl border bg-white/95 py-3 pr-11 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 shadow-2xs transition-all focus:outline-none disabled:opacity-60 ${
                  fieldErrors.password
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                    : 'border-slate-300/90 focus:border-[#17324D] focus:ring-3 focus:ring-[#17324D]/15'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isSubmitting}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-[#17324D] transition-colors focus:outline-none"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs font-semibold text-rose-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          {/* Sign In Button */}
          <button
            type="submit"
            disabled={isSubmitting || isTransitioning}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#17324D] to-[#1d4b6e] px-4 py-3 text-sm font-bold text-white shadow-md shadow-[#17324D]/20 transition-all duration-200 hover:from-[#1d4368] hover:to-[#21835B] hover:shadow-lg active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
