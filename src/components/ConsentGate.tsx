import { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, ShieldCheck } from 'lucide-react';
import { MOTION } from '../lib/motion';

interface ConsentGateProps {
  visitorUuid: string;
  oauthError: string | null;
  onChooseAnonymous: () => Promise<void> | void;
}

const FLOATING_HEARTS = [
  { left: '12%', top: '20%', size: 12, dur: '11s', delay: '0s' },
  { left: '84%', top: '24%', size: 10, dur: '13s', delay: '1.8s' },
  { left: '20%', top: '76%', size: 11, dur: '10s', delay: '0.9s' },
  { left: '78%', top: '72%', size: 13, dur: '12s', delay: '2.5s' },
  { left: '50%', top: '12%', size: 9, dur: '14s', delay: '1.2s' },
];

function getFriendlyErrorMessage(code: string | null): string | null {
  if (!code) return null;
  switch (code) {
    case 'cancelled':
      return 'Instagram sign-in was canceled. You can try again or continue anonymously anytime.';
    case 'professional_account_required':
      return 'Meta’s official Instagram Login currently only supports Instagram Creator or Business accounts. You can continue anonymously right away.';
    case 'not_configured':
      return 'Instagram Login is not configured yet on this server. Please continue anonymously for now.';
    case 'state_expired':
    case 'invalid_state':
      return 'Your sign-in session expired. Please try again or continue anonymously.';
    default:
      return 'We couldn’t complete Instagram authorization right now. You can retry or continue anonymously.';
  }
}

export function ConsentGate({
  visitorUuid,
  oauthError,
  onChooseAnonymous,
}: ConsentGateProps) {
  const [isSubmitting, setIsSubmitting] = useState<'yes' | 'no' | null>(null);
  const friendlyError = getFriendlyErrorMessage(oauthError);

  const handleYes = () => {
    if (isSubmitting) return;
    setIsSubmitting('yes');
    // Redirect directly to server-side official Meta Instagram OAuth flow
    window.location.href = `/api/instagram/login?visitor_uuid=${encodeURIComponent(
      visitorUuid
    )}`;
  };

  const handleNo = async () => {
    if (isSubmitting) return;
    setIsSubmitting('no');
    await onChooseAnonymous();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: 0.65, ease: MOTION.ease.cinematic },
      }}
      transition={{ duration: 0.75, ease: MOTION.ease.cinematic }}
      className="film-grain fixed inset-0 z-[70] flex min-h-[100svh] items-center justify-center overflow-y-auto overflow-x-hidden px-5 py-10"
      style={{
        background:
          'linear-gradient(160deg, #FFF9F5 0%, #FDF2EE 46%, #F8E8E8 100%)',
      }}
    >
      {/* Soft ambient radial lighting & subtle floating hearts */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div
          className="absolute left-1/2 top-1/2 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(255,252,248,0.92) 0%, rgba(232,214,196,0.32) 48%, transparent 80%)',
          }}
        />
        <div className="hidden sm:block absolute inset-5 rounded-xl border border-[#E8D6C4]/55" />
        {FLOATING_HEARTS.map((h, i) => (
          <span
            key={i}
            className="animate-mote absolute text-[#D9AEB5]/60 select-none"
            style={{
              left: h.left,
              top: h.top,
              fontSize: h.size,
              ['--dur' as string]: h.dur,
              ['--delay' as string]: h.delay,
            }}
          >
            ♡
          </span>
        ))}
      </div>

      {/* Centered Minimalist Consent Card */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.85, ease: MOTION.ease.cinematic }}
        className="paper-surface relative z-10 w-full max-w-md rounded-xl border border-[#E8D6C4] px-7 py-10 sm:px-10 sm:py-12 text-center shadow-[0_28px_70px_-28px_rgba(87,45,59,0.28)]"
      >
        <div className="pointer-events-none absolute inset-3 rounded-lg border border-[#D9AEB5]/35" />

        <div className="relative z-10">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#F8E8E8] text-[#713D4C]">
            <Heart className="h-5 w-5 fill-[#713D4C]/15 text-[#713D4C]" />
          </div>

          <p className="text-[11px] uppercase tracking-[0.3em] text-[#713D4C]/75">
            Before you enter...
          </p>

          <h1 className="mt-3 font-serif text-3xl sm:text-[2.15rem] font-light leading-snug text-[#572D3B]">
            Would you like to share your Instagram identity with us?
          </h1>

          <p className="mt-4 font-serif text-base sm:text-lg italic leading-relaxed text-[#49343A]/80">
            It&apos;s completely optional. You can continue anonymously if you prefer.
          </p>

          {/* Friendly OAuth error or cancellation notice */}
          {friendlyError && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-[#D9AEB5]/70 bg-[#FFF9F5] px-4 py-3 text-xs leading-relaxed text-[#713D4C]"
            >
              {friendlyError}
            </div>
          )}

          {/* ONLY TWO CHOICES — NO MANUAL USERNAME INPUT */}
          <div className="mt-8 flex flex-col gap-3">
            <motion.button
              type="button"
              disabled={isSubmitting !== null}
              whileHover={{ y: -1.5 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleYes}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E8D6C4]/40 bg-gradient-to-b from-[#7E4555] via-[#713D4C] to-[#572D3B] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-[#FFF9F5] shadow-[0_12px_28px_-10px_rgba(87,45,59,0.52)] transition-all hover:shadow-[0_16px_34px_-8px_rgba(113,61,76,0.65)] disabled:opacity-60 cursor-pointer"
            >
              <span>{isSubmitting === 'yes' ? 'Connecting Instagram...' : 'YES ♡'}</span>
            </motion.button>

            <motion.button
              type="button"
              disabled={isSubmitting !== null}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.985 }}
              onClick={handleNo}
              className="inline-flex w-full items-center justify-center rounded-full border border-[#D9AEB5]/75 bg-[#FFF9F5] px-6 py-3 text-xs font-medium uppercase tracking-[0.22em] text-[#713D4C] transition-colors hover:bg-[#F8E8E8] disabled:opacity-60 cursor-pointer"
            >
              <span>{isSubmitting === 'no' ? 'Entering...' : 'NO, THANK YOU'}</span>
            </motion.button>
          </div>

          {/* Transparent privacy note */}
          <div className="mt-6 flex items-start justify-center gap-2 text-left text-[11px] leading-relaxed text-[#49343A]/60">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#713D4C]/65" />
            <p>
              Choosing <strong>YES</strong> opens Meta&apos;s official Instagram Login to
              retrieve only your Instagram username and account ID (Creator/Business accounts).
              You can disconnect anytime.
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
