import Image from 'next/image';
import { getManagerSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import LogoutButton from '@/components/LogoutButton';
import NotificationBell from '@/components/NotificationBell';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import DashboardNav from '@/components/DashboardNav';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getManagerSession();
  if (!session) redirect('/manager');

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-celadon-500 text-white shadow-lg">
        <div className="max-w-screen-xl mx-auto px-4">
          {/* Ligne 1 : logo + nav (desktop) + actions */}
          <div className="h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6 min-w-0">
              <div className="flex items-center gap-2 font-semibold text-white select-none shrink-0">
                <Image src="/logo-planify.svg" alt="Planify" width={28} height={28} className="object-contain" />
                Planify
              </div>
              <DashboardNav />
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <LanguageSwitcher />
              <NotificationBell />
              <LogoutButton />
            </div>
          </div>
          {/* Ligne 2 : nav mobile uniquement */}
          <DashboardNav mobile />
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
