'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function DashboardNav({ mobile = false }: { mobile?: boolean }) {
  const { t } = useLanguage();
  const cls = mobile
    ? 'flex sm:hidden items-center gap-1 pb-1.5'
    : 'hidden sm:flex items-center gap-1';
  const linkCls = 'px-3 py-1.5 rounded-lg text-sm text-white/80 hover:text-white hover:bg-celadon-600 transition-colors';

  return (
    <nav className={cls}>
      <Link href="/manager/dashboard" className={linkCls}>
        {t('nav.calendar')}
      </Link>
      <Link href="/manager/dashboard/employes" className={linkCls}>
        {t('nav.employees')}
      </Link>
      <Link href="/manager/dashboard/team" className={linkCls}>
        {t('nav.team')}
      </Link>
    </nav>
  );
}
