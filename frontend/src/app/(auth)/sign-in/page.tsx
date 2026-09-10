"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { Eye, EyeOff } from 'lucide-react';
import { api } from '@/app/api/axios';
import { useAuth } from '@/contexts/AuthContext';
import styles from './sign-in.module.css';

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, isLoading, login } = useAuth();
  const router = useRouter();

  // Redirect if already logged in
  useEffect(() => {
    if (!isLoading && user) {
      router.replace('/user/dashboard');
    }
  }, [user, isLoading, router]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.warn('Please fill in both email and password.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await api.post('/auth/login', {
        email: email.trim(),
        password,
      });

      if (res.data?.data) {
        login(res.data.data);
        toast.success(res.data.message || 'Login successful!');
        router.push('/user/dashboard');
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Login failed. Please verify your credentials.';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show loading bar while verifying session or redirecting authenticated user
  if (isLoading || user) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingContent}>
          <div className={styles.logo}>
            <span className={styles.project}>Project</span>
            <span className={styles.flow}>Flow</span>
          </div>
          <div className={styles.loadingBarTrack}>
            <div className={styles.loadingBarIndicator} />
          </div>
          <p className={styles.loadingText}>
            {user ? 'Redirecting to workspace...' : 'Verifying authentication...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.imageSection}>
        <div className={styles.logo}>
          <span className={styles.project}>Project</span>
          <span className={styles.flow}>Flow</span>
        </div>
        <div className={styles.imageWrapper}>
          <Image
            src="/images/login/login-icon.png"
            alt="Login icon"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            style={{ objectFit: 'contain' }}
            priority
          />
        </div>
      </div>

      <div className={styles.formSection}>
        <div className={styles.formContent}>
          {/* Logo duplicated for mobile view */}
          <div className={`${styles.logo} ${styles.mobileLogo}`}>
            <span className={styles.project}>Project</span>
            <span className={styles.flow}>Flow</span>
          </div>

          <h1 className={styles.title}>Welcome to ProjectFlow</h1>
          <p className={styles.subtitle}>Sign in your account</p>

          <form className={styles.form} onSubmit={handleSignIn}>
            <div className={styles.inputGroup}>
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="password">Password</label>
              <div className={styles.inputWrapper}>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className={styles.eyeIcon}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className={styles.signInButton}
              disabled={isSubmitting}
              style={isSubmitting ? { opacity: 0.7, cursor: 'not-allowed' } : undefined}
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
