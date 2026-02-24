import { AppNavbar } from '@/components/AppNavbar';
import { useIsMobile } from '@/hooks/use-mobile';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <AppNavbar />
      <main className={`flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 ${isMobile ? 'pb-24' : ''}`}>
        {children}
      </main>
    </div>
  );
}
