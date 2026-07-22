'use client';

import { useRouter } from 'next/navigation';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function LogoutButton() {
  const router = useRouter();
  const { t } = useLanguage();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/manager');
  }

  return (
    <button
      onClick={handleLogout}
      className="text-white/80 hover:text-white text-sm transition-colors px-2 py-1 rounded"
    >
      {t('nav.logout')}
    </button>
  );
}
