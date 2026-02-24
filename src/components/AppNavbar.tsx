import { LayoutDashboard, Users, BookOpen, Layers, Clock, Calendar } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useIsMobile } from '@/hooks/use-mobile';
import logo from '@/assets/logo.png';

const navItems = [
  { title: 'Dashboard', url: '/', icon: LayoutDashboard },
  { title: 'Teachers', url: '/teachers', icon: Users },
  { title: 'Subjects', url: '/subjects', icon: BookOpen },
  { title: 'Sections', url: '/sections', icon: Layers },
  { title: 'Periods', url: '/period-config', icon: Clock },
  { title: 'Generate', url: '/generate', icon: Calendar },
];

export function AppNavbar() {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border safe-area-bottom">
        <div className="flex items-center justify-around h-16 px-1">
          {navItems.map((item) => (
            <NavLink
              key={item.title}
              to={item.url}
              end={item.url === '/'}
              className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-muted-foreground transition-colors min-w-[52px]"
              activeClassName="text-primary"
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[10px] font-medium leading-tight">{item.title}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    );
  }

  return (
    <header className="sticky top-0 z-50 bg-card/95 backdrop-blur-md border-b border-border">
      <div className="max-w-7xl mx-auto px-6 flex items-center h-16 gap-8">
        {/* Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <img src={logo} alt="TimeCraft Logo" className="h-8 w-8 md:h-9 md:w-9 lg:h-10 lg:w-10 rounded-lg object-contain transition-all" />
          <div className="flex flex-col">
            <span className="text-sm md:text-base font-bold tracking-tight leading-tight">TimeCraft</span>
            <span className="text-[10px] text-muted-foreground leading-tight">Intelligent Academic Timetable Generator</span>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex items-center gap-1 flex-1 justify-center">
          {navItems.map((item) => (
            <NavLink
              key={item.title}
              to={item.url}
              end={item.url === '/'}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all duration-150"
              activeClassName="bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary"
            >
              <item.icon className="h-4 w-4" />
              <span>{item.title}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
