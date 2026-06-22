import { useState, useEffect } from 'react';
import {
  Search,
  Bell,
  Settings,
  Menu,
  ChevronDown,
  LogOut,
  UserPlus,
  MessageSquare,
  Megaphone,
  Check,
  CheckSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { NAV_ITEMS, ViewType } from './constants';

// Views
import Dashboard from './views/Dashboard';
import Grading from './views/Grading';
import Attendance from './views/Attendance';
import Database from './views/Database';
import Finance from './views/Finance';
import Communication from './views/Communication';
import Login from './views/Login';

// Components
import RegistrationForm from './components/RegistrationForm';
import TeacherRegistrationForm from './components/TeacherRegistrationForm';
import PeriodSettings from './components/PeriodSettings';

export default function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('edulink_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isRegistrationOpen, setIsRegistrationOpen] = useState(false);
  const [isTeacherRegistrationOpen, setIsTeacherRegistrationOpen] = useState(false);
  const [isPeriodSettingsOpen, setIsPeriodSettingsOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [isViewOnly, setIsViewOnly] = useState(false);

  // Notifications State
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Polling for real-time notifications
  useEffect(() => {
    if (!user) return;
    const fetchNotifications = async () => {
      try {
        const res = await fetch(`http://localhost:3001/api/notifications?userId=${user.id}`);
        const data = await res.json();
        setNotifications(data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 4000);
    return () => clearInterval(interval);
  }, [user]);

  const markAsRead = async (id: number) => {
    try {
      const res = await fetch('http://localhost:3001/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: id })
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const markAllAsRead = async () => {
    if (!user) return;
    try {
      const res = await fetch('http://localhost:3001/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, all: true })
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('edulink_token');
    localStorage.removeItem('edulink_user');
    setUser(null);
  };

  if (!user) {
    return <Login onLoginSuccess={(u) => setUser(u)} />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard onNewRegistration={() => setIsRegistrationOpen(true)} />;
      case 'grading':
        return <Grading />;
      case 'attendance':
        return <Attendance />;
      case 'database':
        return <Database 
          onEditStudent={(student) => {
            setEditingStudent(student);
            setIsViewOnly(false);
            setIsRegistrationOpen(true);
          }} 
          onViewStudent={(student) => {
            setEditingStudent(student);
            setIsViewOnly(true);
            setIsRegistrationOpen(true);
          }}
          onAddStudent={() => {
            setEditingStudent(null);
            setIsViewOnly(false);
            setIsRegistrationOpen(true);
          }}
          onAddTeacher={() => {
            setIsTeacherRegistrationOpen(true);
          }}
        />;
      case 'finance':
        return <Finance />;
      case 'communication':
        return <Communication />;
      default:
        return <Dashboard onNewRegistration={() => setIsRegistrationOpen(true)} />;
    }
  };

  return (
    <div className="flex h-screen bg-surface selection:bg-primary/20 selection:text-primary">
      {/* Sidebar */}
      <aside className={cn(
        "bg-surface-container-low border-r border-outline-variant flex flex-col transition-all duration-300 relative z-50 shadow-xl",
        isSidebarOpen ? "w-72" : "w-20"
      )}>
        <div className="p-6 h-16 flex items-center justify-between border-b border-outline-variant/30">
          <div className={cn("flex items-center gap-3", !isSidebarOpen && "hidden")}>
            <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-on-primary font-black shadow-lg shadow-primary/20">ED</div>
            <span className="font-black text-xl tracking-tighter text-primary">EduLink</span>
          </div>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-surface-high rounded-lg text-on-surface-variant hover:text-primary transition-all"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-grow p-4 space-y-1 mt-4 overflow-y-auto custom-scrollbar">
          {NAV_ITEMS.filter((item) => {
            if (user?.user_type === 'profesor') {
              return ['dashboard', 'grading', 'attendance', 'communication'].includes(item.id);
            }
            if (user?.user_type === 'alumno' || user?.user_type === 'padre') {
              return ['dashboard', 'grading', 'attendance'].includes(item.id);
            }
            return true;
          }).map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id as ViewType)}
                className={cn(
                  "w-full flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all font-bold text-sm group relative",
                  isActive
                    ? "bg-primary text-on-primary shadow-lg shadow-primary/20"
                    : "text-on-surface-variant hover:bg-surface-high/70 hover:text-primary"
                )}
              >
                <div className={cn(
                  "flex items-center justify-center transition-transform duration-300",
                  isActive ? "scale-110" : "group-hover:scale-110"
                )}>
                  <Icon className="h-5 w-5" />
                </div>
                {isSidebarOpen && (
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 }}
                    className="tracking-tight"
                  >
                    {item.label}
                  </motion.span>
                )}
                {isActive && !isSidebarOpen && (
                  <div className="absolute left-0 w-1.5 h-8 bg-white rounded-r-full" />
                )}
              </button>
            );
          })}

          {user?.user_type === 'admin' && (
            <div className="mt-4 pt-4 border-t border-outline-variant/30">
              <button
                onClick={() => setIsPeriodSettingsOpen(true)}
                className={cn(
                  "w-full flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all font-bold text-sm text-on-surface-variant hover:bg-surface-high/70 hover:text-primary group",
                  !isSidebarOpen && "justify-center"
                )}
              >
                <div className="flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Settings className="h-5 w-5" />
                </div>
                {isSidebarOpen && <span className="tracking-tight">Configurar Ciclo</span>}
              </button>
            </div>
          )}
        </nav>

        <div className="p-4 mt-auto border-t border-outline-variant/30 relative">
          <AnimatePresence>
            {isUserMenuOpen && isSidebarOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute bottom-full left-4 right-4 mb-2 bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-2xl overflow-hidden z-[60]"
              >
                <div className="p-2 space-y-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-on-surface-variant hover:bg-error/5 hover:text-error transition-all font-bold text-xs group"
                  >
                    <div className="p-1.5 bg-error/10 rounded-lg group-hover:bg-error group-hover:text-on-primary transition-colors">
                      <LogOut className="h-3.5 w-3.5" />
                    </div>
                    Cerrar Sesión
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className={cn(
              "p-3 rounded-2xl bg-surface-lowest border border-outline-variant flex items-center gap-3 transition-all cursor-pointer hover:border-primary/50 group relative",
              isUserMenuOpen && "border-primary shadow-lg shadow-primary/5",
              !isSidebarOpen && "scale-90"
            )}
          >
            <div className="h-10 w-10 min-w-[40px] rounded-xl bg-secondary flex items-center justify-center text-on-primary font-black shadow-lg shadow-secondary/20 uppercase tracking-tighter transition-transform group-hover:scale-105">
              {user.name.substring(0, 2).toUpperCase()}
            </div>
            {isSidebarOpen && (
              <div className="flex-grow min-w-0">
                <p className="font-black text-xs text-primary truncate uppercase tracking-widest">{user.name}</p>
                <p className="text-[10px] text-on-surface-variant font-bold truncate">{user.email}</p>
              </div>
            )}
            {isSidebarOpen && (
              <ChevronDown className={cn(
                "h-4 w-4 text-on-surface-variant flex-shrink-0 transition-transform duration-300",
                isUserMenuOpen && "rotate-180 text-primary"
              )} />
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow flex flex-col min-w-0 bg-surface overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-surface-container-lowest border-b border-outline-variant flex items-center justify-between px-8 z-40 shadow-sm text-on-surface">
          <div className="flex items-center gap-6 flex-grow max-w-2xl">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant" />
              <input
                type="text"
                placeholder="Buscar alumnos, maestros o documentos..."
                className="w-full pl-10 pr-4 py-2 bg-surface-low border border-outline-variant rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <button 
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="p-2.5 hover:bg-surface-low rounded-xl text-on-surface-variant relative transition-colors"
            >
              <Bell className="h-5 w-5" />
              {notifications.some(n => n.is_read === 0) && (
                <span className="absolute top-2 right-2 h-2.5 w-2.5 bg-error border-2 border-surface-container-lowest rounded-full shadow-sm animate-pulse" />
              )}
            </button>

            {/* Notifications Dropdown (Premium Card) */}
            <AnimatePresence>
              {isNotificationsOpen && (
                <>
                  {/* Backdrop helper to close on click outside */}
                  <div className="fixed inset-0 z-40" onClick={() => setIsNotificationsOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-12 w-80 bg-white border border-outline-variant rounded-2xl shadow-xl overflow-hidden z-50 flex flex-col max-h-[450px]"
                  >
                    <div className="p-4 border-b border-outline-variant bg-white flex justify-between items-center">
                      <h3 className="font-bold text-primary text-xs uppercase tracking-wider">Notificaciones</h3>
                      {notifications.some(n => n.is_read === 0) && (
                        <button 
                          onClick={markAllAsRead}
                          className="text-[10px] font-black text-secondary hover:underline flex items-center gap-1 uppercase tracking-wider"
                        >
                          <CheckSquare className="h-3.5 w-3.5" />
                          Marcar todo
                        </button>
                      )}
                    </div>
                    <div className="flex-grow overflow-y-auto custom-scrollbar p-2 space-y-1">
                      {notifications.length > 0 ? (
                        notifications.map((notif) => {
                          const Icon = notif.type === 'MENSAJE' ? MessageSquare : Megaphone;
                          const iconColor = notif.type === 'MENSAJE' ? 'text-primary bg-primary/10 border-primary/20' : 'text-secondary bg-secondary/10 border-secondary/20';
                          return (
                            <div
                              key={notif.id}
                              onClick={async () => {
                                await markAsRead(notif.id);
                                setIsNotificationsOpen(false);
                                if (notif.link) {
                                  setCurrentView(notif.link);
                                }
                              }}
                              className={cn(
                                "p-3 rounded-xl cursor-pointer transition-all flex gap-3 border relative group",
                                notif.is_read === 0 
                                  ? "bg-primary/5 border-primary/10 hover:bg-primary/10" 
                                  : "border-transparent hover:bg-surface-low hover:border-outline-variant/30"
                              )}
                            >
                              <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 border", iconColor)}>
                                <Icon className="h-4 w-4" />
                              </div>
                              <div className="flex-grow min-w-0">
                                <h4 className={cn("text-xs truncate", notif.is_read === 0 ? "font-bold text-primary" : "text-primary/70 font-medium")}>
                                  {notif.title}
                                </h4>
                                <p className="text-[10px] text-on-surface-variant font-medium line-clamp-1 mt-0.5">
                                  {notif.content}
                                </p>
                                <span className="text-[8px] text-on-surface-variant/70 font-mono mt-1 block">
                                  {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              {notif.is_read === 0 && (
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 h-1.5 w-1.5 bg-secondary rounded-full" />
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="py-12 text-center flex flex-col items-center justify-center">
                          <Bell className="h-8 w-8 text-on-surface-variant/40 mb-2" />
                          <p className="text-xs text-on-surface-variant font-bold">Sin notificaciones</p>
                          <p className="text-[10px] text-on-surface-variant/70 mt-0.5">Te avisaremos cuando tengas novedades.</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            <div className="h-8 w-px bg-outline-variant mx-2" />
            <div className="flex items-center gap-3 pl-2">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-primary uppercase tracking-widest">
                  {new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}
                </p>
                <p className="text-[10px] text-on-surface-variant font-bold">Ciclo Académico 2026</p>
              </div>
            </div>
          </div>
        </header>

        {/* View Container */}
        <div className="flex-grow overflow-y-auto p-8 custom-scrollbar relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="max-w-7xl mx-auto"
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <AnimatePresence>
        {isRegistrationOpen && (
          <RegistrationForm
            isOpen={isRegistrationOpen}
            onClose={() => {
              setIsRegistrationOpen(false);
              setEditingStudent(null);
              setIsViewOnly(false);
            }}
            initialData={editingStudent}
            mode={isViewOnly ? 'view' : (editingStudent ? 'edit' : 'create')}
            readOnly={isViewOnly}
          />
        )}
        {isTeacherRegistrationOpen && (
          <TeacherRegistrationForm
            isOpen={isTeacherRegistrationOpen}
            onClose={() => setIsTeacherRegistrationOpen(false)}
          />
        )}
        <PeriodSettings 
          isOpen={isPeriodSettingsOpen} 
          onClose={() => setIsPeriodSettingsOpen(false)} 
        />
      </AnimatePresence>
    </div>
  );
}
