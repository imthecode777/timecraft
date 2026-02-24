import { useApp } from '@/contexts/AppContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, BookOpen, Layers, Calendar, ArrowRight, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const { data } = useApp();
  const navigate = useNavigate();

  const stats = [
    { label: 'Teachers', value: data.teachers.length, icon: Users, gradient: 'gradient-primary', path: '/teachers' },
    { label: 'Subjects', value: data.subjects.length, icon: BookOpen, gradient: 'gradient-accent', path: '/subjects' },
    { label: 'Sections', value: data.sections.length, icon: Layers, gradient: 'gradient-warm', path: '/sections' },
    { label: 'Timetables', value: data.timetables.length, icon: Calendar, gradient: 'gradient-primary', path: '/generate' },
  ];

  const quickActions = [
    { label: 'Add Teacher', icon: Users, path: '/teachers', desc: 'Register a new faculty member' },
    { label: 'Add Subject', icon: BookOpen, path: '/subjects', desc: 'Configure a new course' },
    { label: 'Add Section', icon: Layers, path: '/sections', desc: 'Create a new class section' },
    { label: 'Generate', icon: Calendar, path: '/generate', desc: 'Auto-generate timetable' },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Welcome back 👋
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            {data.collegeName} — Timetable Management
          </p>
        </div>
        <Button
          onClick={() => navigate('/generate')}
          className="gradient-primary text-primary-foreground shadow-glow hidden sm:flex"
        >
          <TrendingUp className="h-4 w-4 mr-2" />
          Quick Generate
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="cursor-pointer group hover:shadow-card-hover transition-all duration-200 border border-border"
            onClick={() => navigate(stat.path)}
          >
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{stat.label}</p>
                  <p className="text-3xl font-bold mt-2 text-foreground">{stat.value}</p>
                </div>
                <div className={`h-10 w-10 rounded-lg ${stat.gradient} flex items-center justify-center group-hover:scale-105 transition-transform`}>
                  <stat.icon className="h-5 w-5 text-primary-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-base font-semibold text-foreground mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.map((action) => (
            <Card
              key={action.label}
              className="cursor-pointer group hover:shadow-card-hover border border-border transition-all duration-200 hover:border-primary/30"
              onClick={() => navigate(action.path)}
            >
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/15 transition-colors">
                  <action.icon className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{action.label}</p>
                  <p className="text-xs text-muted-foreground truncate">{action.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Recent Timetables */}
      {data.timetables.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-foreground mb-3">Recent Timetables</h2>
          <div className="space-y-2">
            {data.timetables.slice(-5).reverse().map((tt) => {
              const section = data.sections.find(s => s.id === tt.sectionId);
              return (
                <Card
                  key={tt.id}
                  className="cursor-pointer group hover:shadow-card-hover border border-border transition-all duration-200"
                  onClick={() => navigate('/generate')}
                >
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center">
                        <Calendar className="h-4 w-4 text-accent" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{section?.name || 'Unknown Section'}</p>
                        <p className="text-xs text-muted-foreground">
                          Generated {new Date(tt.generatedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
