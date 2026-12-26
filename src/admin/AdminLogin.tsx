import { useState, type FormEvent } from 'react';
import { Lock, Shield } from 'lucide-react';
import {
  getBrowserSupabase,
  isBrowserSupabaseConfigured,
} from '../lib/supabaseClient';

interface AdminLoginProps {
  onSuccess: (accessToken: string, email: string) => void;
}

export function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isConfigured = isBrowserSupabaseConfigured();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const supabase = getBrowserSupabase();
    if (!supabase) {
      setError(
        'Supabase Auth is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.'
      );
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInErr || !data.session) {
        setError(signInErr?.message || 'Invalid credentials.');
        return;
      }

      onSuccess(data.session.access_token, data.user?.email || email.trim());
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF6F4] px-5 py-12 text-[#2E2025]">
      <div className="w-full max-w-md rounded-2xl border border-[#E8D6C4] bg-white p-8 sm:p-10 shadow-[0_24px_60px_-28px_rgba(87,45,59,0.2)]">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#713D4C] text-[#FFF9F5]">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#713D4C]/75">
              Private Analytics
            </p>
            <h1 className="font-serif text-2xl font-light text-[#572D3B]">
              Admin Sign In
            </h1>
          </div>
        </div>

        {!isConfigured && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
            <strong>Setup required:</strong> Configure{' '}
            <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> (see{' '}
            <code>SETUP_AND_DEPLOYMENT.md</code>) to enable admin login.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-medium uppercase tracking-[0.16em] text-[#572D3B]/80 mb-1.5"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#E2CEBE] bg-[#FFFDFB] px-4 py-2.5 text-sm text-[#2E2025] outline-none focus:border-[#713D4C] focus:ring-2 focus:ring-[#713D4C]/15"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium uppercase tracking-[0.16em] text-[#572D3B]/80 mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-[#E2CEBE] bg-[#FFFDFB] px-4 py-2.5 text-sm text-[#2E2025] outline-none focus:border-[#713D4C] focus:ring-2 focus:ring-[#713D4C]/15"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#713D4C] px-5 py-3 text-xs font-medium uppercase tracking-[0.2em] text-[#FFF9F5] transition-colors hover:bg-[#572D3B] disabled:opacity-60 cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="mt-6 border-t border-[#F0E3DA] pt-4 text-center">
          <a
            href="/"
            className="text-xs text-[#713D4C]/75 hover:text-[#572D3B] transition-colors"
          >
            ← Back to public website
          </a>
        </div>
      </div>
    </div>
  );
}
