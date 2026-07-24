'use client';

import { useState, FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function SignupPage() {
  const { t } = useLanguage();
  const [hotelName, setHotelName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError(t('signup.passwordMismatch'));
      return;
    }
    if (password.length < 6) {
      setError(t('signup.passwordTooShort'));
      return;
    }

    setLoading(true);
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hotelName, name, email, password }),
    });

    if (res.ok) {
      setPending(true);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || t('signup.error'));
    }
    setLoading(false);
  }

  if (pending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0a1230] via-celadon-800 to-celadon-900 p-4 relative">
        <div className="absolute top-4 right-4">
          <LanguageSwitcher />
        </div>
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-24 h-24 mb-4">
              <Image src="/logo-planify.svg" alt="Planify" width={96} height={96} className="object-contain drop-shadow-lg" />
            </div>
          </div>
          <div className="card p-6 shadow-xl text-center">
            <h1 className="text-xl font-bold text-slate-900 mb-2">{t('signup.pendingTitle')}</h1>
            <p className="text-sm text-slate-600 mb-6">{t('signup.pendingMessage')}</p>
            <Link href="/manager" className="btn-primary w-full inline-block">
              {t('signup.backToLogin')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0a1230] via-celadon-800 to-celadon-900 p-4 relative">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 mb-4">
            <Image src="/logo-planify.svg" alt="Planify" width={96} height={96} className="object-contain drop-shadow-lg" />
          </div>
          <h1 className="text-2xl font-bold text-white">{t('signup.title')}</h1>
          <p className="text-celadon-200 text-sm mt-1">{t('signup.subtitle')}</p>
        </div>

        <div className="card p-6 shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('signup.hotelName')}</label>
              <input
                type="text"
                value={hotelName}
                onChange={(e) => setHotelName(e.target.value)}
                className="input-field"
                placeholder={t('signup.hotelNamePlaceholder')}
                autoFocus
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('signup.yourName')}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
                placeholder={t('signup.yourNamePlaceholder')}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('login.email')}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="vous@hotel.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('login.password')}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="••••••••"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('signup.confirmPassword')}</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-field"
                placeholder="••••••••"
                required
              />
            </div>

            {error && (
              <p className="text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">{error}</p>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? t('login.connecting') : t('signup.create')}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-4">
            {t('signup.haveAccount')}{' '}
            <Link href="/manager" className="text-celadon-600 font-medium hover:underline">
              {t('login.connect')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
