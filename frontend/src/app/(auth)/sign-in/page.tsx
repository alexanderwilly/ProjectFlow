"use client";

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import styles from './sign-in.module.css';

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);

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

          <form className={styles.form}>
            <div className={styles.inputGroup}>
              <label htmlFor="email">Email</label>
              <input type="email" id="email" placeholder="Enter your email" />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="password">Password</label>
              <div className={styles.inputWrapper}>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  placeholder="Enter your password"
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

            <div className={styles.formOptions}>
              <label className={styles.remember}>
                <input type="checkbox" />
                <span>Remember me</span>
              </label>
              <Link href="#" className={styles.forgotPassword}>
                Forgot Password?
              </Link>
            </div>

            <button type="button" className={styles.signInButton}>
              Sign In
            </button>
          </form>

          <div className={styles.signUpLink}>
            Don't have an account? <Link href="#">Sign Up</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
