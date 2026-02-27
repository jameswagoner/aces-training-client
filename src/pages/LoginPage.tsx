import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, Shield, Loader2, ArrowLeft, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from '@/components/ui/input-otp';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import type { ApiAuthResponse } from '@/types/api';
import logoIconColor from '@/assets/logo_icon_color.png';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isAuthenticated, isLoading: authLoading } = useAuth();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Redirect authenticated users to dashboard
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, authLoading, navigate]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleSendOtp = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!phone.trim()) {
        toast.error('Please enter your phone number');
        return;
      }

      setIsLoading(true);
      try {
        await apiClient.post('/auth/otp/send', { phone: phone.trim() });
        setStep('otp');
        setOtp('');
        setResendCooldown(60);
        toast.success('Verification code sent!');
      } catch (err: unknown) {
        const message =
          err && typeof err === 'object' && 'response' in err
            ? ((err as { response?: { data?: { message?: string } } }).response
                ?.data?.message ?? 'Failed to send verification code')
            : 'Failed to send verification code';
        toast.error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [phone]
  );

  const handleVerifyOtp = useCallback(
    async (code: string) => {
      setIsLoading(true);
      try {
        const { data: authData } = await apiClient.post<ApiAuthResponse>(
          '/auth/otp/verify',
          {
            phone: phone.trim(),
            otp: code,
          }
        );
        console.log('[Auth] OTP verify response:', JSON.stringify(authData, null, 2));
        login(authData.accessToken, authData.refreshToken, authData.user);
        navigate('/dashboard', { replace: true });
      } catch (err: unknown) {
        const message =
          err && typeof err === 'object' && 'response' in err
            ? ((err as { response?: { data?: { message?: string } } }).response
                ?.data?.message ?? 'Invalid verification code')
            : 'Invalid verification code';
        toast.error(message);
        setOtp('');
      } finally {
        setIsLoading(false);
      }
    },
    [phone, login, navigate]
  );

  const handleBack = useCallback(() => {
    setStep('phone');
    setOtp('');
    setResendCooldown(0);
  }, []);

  // Show loading spinner while checking auth state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-hero flex flex-col pt-4">
      {/* Header */}
      <header className="safe-top px-4 pt-4 pb-4">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3"
        >
          <img src={logoIconColor} alt="ACES Logo" className="w-12 h-12" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">ACES</h1>
            <p className="text-sm text-muted-foreground">Training Group</p>
          </div>
        </motion.div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center px-6 pb-safe-bottom">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="max-w-sm mx-auto w-full"
        >
          {step === 'phone' ? (
            <>
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 mb-4">
                  <Shield className="w-10 h-10 text-primary" />
                </div>
                <h2 className="text-2xl font-bold text-foreground mb-2">
                  Welcome Back
                </h2>
                <p className="text-muted-foreground">
                  Enter your phone number to receive a verification code
                </p>
              </div>

              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label
                    htmlFor="phone"
                    className="block text-sm font-medium text-foreground mb-2"
                  >
                    Phone Number
                  </label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+1 (555) 123-4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="text-lg"
                  />
                </div>

                <Button
                  type="submit"
                  variant="hero"
                  size="lg"
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Send Verification Code
                    </>
                  )}
                </Button>
              </form>

              <p className="text-center text-xs text-muted-foreground/60 mt-4 font-mono break-all">
                API: {import.meta.env.VITE_API_BASE_URL || 'not set'}
              </p>

              <p className="text-center text-sm text-muted-foreground mt-4">
                No password needed. We'll send you a verification code via SMS.
              </p>
            </>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 mb-4">
                <Smartphone className="w-10 h-10 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-foreground mb-2">
                Enter Verification Code
              </h2>
              <p className="text-muted-foreground mb-6">
                We sent a 6-digit code to{' '}
                <span className="text-foreground font-medium">{phone}</span>
              </p>

              <div className="flex justify-center mb-4">
                <InputOTP
                  maxLength={6}
                  pattern={REGEXP_ONLY_DIGITS}
                  value={otp}
                  onChange={setOtp}
                  onComplete={handleVerifyOtp}
                  disabled={isLoading}
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                  </InputOTPGroup>
                  <InputOTPSeparator />
                  <InputOTPGroup>
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              {isLoading && (
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-4">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying...</span>
                </div>
              )}

              <div className="space-y-2 mt-6">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={resendCooldown > 0 || isLoading}
                  onClick={() => handleSendOtp()}
                  className="text-muted-foreground"
                >
                  {resendCooldown > 0
                    ? `Resend in ${resendCooldown}s`
                    : 'Resend Code'}
                </Button>

                <div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleBack}
                    disabled={isLoading}
                    className="text-muted-foreground"
                  >
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    Use a different number
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 text-center safe-bottom">
        <p className="text-xs text-muted-foreground">
          By continuing, you agree to the Terms of Service and Privacy Policy
        </p>
      </footer>
    </div>
  );
}
