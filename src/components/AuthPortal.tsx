import { useState, useEffect, type FormEvent } from 'react';
import { Lock, GraduationCap, ShieldCheck, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import type { AuthStatus, AuthUser, UILanguage, UserRole } from '../types';
import { COPY } from '../i18n';

interface AuthPortalProps {
  uiLang: UILanguage;
  onChangeLang: (lang: UILanguage) => void;
  onAuthenticated: (payload: { token: string; user: AuthUser }) => void;
}

export function AuthPortal({ uiLang, onChangeLang, onAuthenticated }: AuthPortalProps) {
  const t = COPY[uiLang];
  const [portalRole, setPortalRole] = useState<UserRole>('student');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    hasFacultyAccount: true,
    envFacultyCodeConfigured: false,
  });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [academicId, setAcademicId] = useState('');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [contactNumber, setContactNumber] = useState('');
  const [facultyAccessCode, setFacultyAccessCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showFacultyCode, setShowFacultyCode] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data: AuthStatus) => setAuthStatus(data))
      .catch(() => {
        // default safe state
      });
  }, []);

  const isFirstRunFacultySetup =
    portalRole === 'faculty' &&
    mode === 'register' &&
    !authStatus.hasFacultyAccount &&
    !authStatus.envFacultyCodeConfigured;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? {
              email: email.trim(),
              password,
              expectedRole: portalRole,
            }
          : {
              email: email.trim(),
              password,
              fullName: fullName.trim(),
              academicId: academicId.trim(),
              department: department.trim(),
              contactNumber: contactNumber.trim() || undefined,
              role: portalRole,
              facultyAccessCode: portalRole === 'faculty' ? facultyAccessCode.trim() : undefined,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }
      onAuthenticated({ token: data.token, user: data.user });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Minimal Single-Row Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-4">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            {t.brand}
          </span>

          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                uiLang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('bn')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                uiLang === 'bn' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1200px] flex-1 grid-cols-1 items-stretch gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-12">
        {/* Left Editorial Academic Context */}
        <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900 lg:col-span-6">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/academic_hero_library_1796967343472.jpg"
              alt="University seminar library desk"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-slate-950/35" />

          <div className="relative z-10 flex h-full flex-col justify-end p-8 sm:p-10">
            <p className="text-xs font-medium tracking-wide text-sky-300">{t.heroEyebrow}</p>
            <h1 className="mt-2.5 text-2xl font-semibold leading-tight text-white sm:text-3xl">
              {t.heroTitle}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">{t.heroSubtitle}</p>
            <div className="mt-6 border-t border-white/15 pt-4 text-xs text-slate-300">
              {t.authPortalSubtitle}
            </div>
          </div>
        </section>

        {/* Right Role-Locked Auth Card */}
        <section className="flex flex-col justify-center rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-6">
          {/* Role Portal Selector */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1.5">
            <button
              type="button"
              onClick={() => {
                setPortalRole('student');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition-colors ${
                portalRole === 'student'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="h-4 w-4 text-blue-600" />
              {t.authStudentPortal}
            </button>
            <button
              type="button"
              onClick={() => {
                setPortalRole('faculty');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition-colors ${
                portalRole === 'faculty'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              {t.authFacultyPortal}
            </button>
          </div>

          {/* Login vs Register Toggle */}
          <div className="mt-5 flex border-b border-slate-200">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`border-b-2 px-4 pb-2.5 text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.authLoginTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`border-b-2 px-4 pb-2.5 text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.authRegisterTab}
            </button>
          </div>

          {isFirstRunFacultySetup && (
            <div className="mt-5 rounded-lg border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-950">
              <p className="font-semibold">{t.authFacultySetupTitle}</p>
              <p className="mt-1 leading-relaxed text-blue-900">{t.authFacultySetupHint}</p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    {t.authFullNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={
                      portalRole === 'faculty' ? 'Dr. Ariful Rahman' : 'Nadia Chowdhury'
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      {portalRole === 'faculty'
                        ? t.authAcademicIdLabelFaculty
                        : t.authAcademicIdLabelStudent}
                    </label>
                    <input
                      type="text"
                      required
                      value={academicId}
                      onChange={(e) => setAcademicId(e.target.value)}
                      placeholder={portalRole === 'faculty' ? 'FAC-CSE-104' : '2023-1-60-042'}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      {t.authDeptLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    {t.contactNumberLabel}
                  </label>
                  <input
                    type="tel"
                    required={portalRole === 'faculty'}
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700">{t.authEmailLabel}</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  portalRole === 'faculty' ? 'ariful.rahman@university.edu' : 'nadia@student.university.edu'
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {t.authPasswordLabel}
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && portalRole === 'faculty' && (
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  {isFirstRunFacultySetup ? t.authNewFacultyCodeLabel : t.authFacultyCodeLabel}
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={showFacultyCode ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={facultyAccessCode}
                    onChange={(e) => setFacultyAccessCode(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowFacultyCode((prev) => !prev)}
                    aria-label={showFacultyCode ? 'Hide faculty access code' : 'Show faculty access code'}
                    aria-pressed={showFacultyCode}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors hover:text-slate-700"
                  >
                    {showFacultyCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {mode === 'login'
                ? `${t.authSubmitLogin} (${portalRole === 'faculty' ? t.facultyRole : t.studentRole})`
                : isFirstRunFacultySetup
                  ? t.authSubmitClaimFaculty
                  : t.authSubmitRegister}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
