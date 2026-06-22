import React, { useState, useEffect } from 'react';
import {
  Users,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Download,
  Plus,
  ArrowRight,
  MoreVertical,
  UserPlus,
} from 'lucide-react';
import { cn } from '../lib/utils';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const attendanceData: any[] = [];
const transactions: any[] = [];

export default function Dashboard({ onNewRegistration }: { onNewRegistration: () => void }) {
  const [totalStudents, setTotalStudents] = useState(0);
  const [currentPeriod, setCurrentPeriod] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser] = useState<any>(() => {
    const saved = localStorage.getItem('edulink_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [studentGrades, setStudentGrades] = useState<any[]>([]);
  const [studentAttendance, setStudentAttendance] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      try {
        const [stuRes, perRes, annRes] = await Promise.all([
          fetch('http://localhost:3001/api/students'),
          fetch('http://localhost:3001/api/periods'),
          fetch('http://localhost:3001/api/announcements')
        ]);
        const stuData = await stuRes.json();
        const perData = await perRes.json();
        const annData = await annRes.json();
        
        setTotalStudents(stuData.length);
        setAnnouncements(annData);
        
        const today = new Date().toISOString().split('T')[0];
        const current = perData.find((p: any) => today >= p.start_date && today <= p.end_date);
        setCurrentPeriod(current);

        if (currentUser?.user_type === 'alumno' || currentUser?.user_type === 'padre') {
          const [graRes, attRes] = await Promise.all([
            fetch('http://localhost:3001/api/grades'),
            fetch('http://localhost:3001/api/attendance?startDate=2020-01-01&endDate=2030-12-31')
          ]);
          const allGrades = await graRes.json();
          const allAtt = await attRes.json();

          const sofiaGrades = allGrades.filter((g: any) => g.student_id === 'STU-SOFIA');
          const sofiaAtt = allAtt.filter((a: any) => a.student_id === 'STU-SOFIA');

          setStudentGrades(sofiaGrades);
          setStudentAttendance(sofiaAtt);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
    
    const handleRefresh = () => fetchStats();
    const handleAnnouncementRefresh = () => {
      fetch('http://localhost:3001/api/announcements')
        .then(res => res.json())
        .then(data => setAnnouncements(data))
        .catch(err => console.error(err));
    };

    window.addEventListener('student-registered', handleRefresh);
    window.addEventListener('announcement-posted', handleAnnouncementRefresh);

    return () => {
      window.removeEventListener('student-registered', handleRefresh);
      window.removeEventListener('announcement-posted', handleAnnouncementRefresh);
    };
  }, []);
  if (currentUser?.user_type === 'alumno' || currentUser?.user_type === 'padre') {
    const totalGrades = studentGrades.length;
    const avg = totalGrades > 0 
      ? (studentGrades.reduce((acc, g) => acc + Number(g.grade), 0) / totalGrades).toFixed(1)
      : '0.0';
    const totalAtt = studentAttendance.length;
    const presentOrLate = studentAttendance.filter(a => a.status === 'PRESENTE' || a.status === 'RETARDO').length;
    const attPct = totalAtt > 0 ? Math.round((presentOrLate / totalAtt) * 100) : 100;

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-primary tracking-tight">
              {currentUser.user_type === 'alumno' ? 'Mi Portal Estudiantil' : 'Portal de Padres de Familia'}
            </h1>
            <p className="text-sm text-on-surface-variant font-medium mt-1">
              Bienvenido(a), <span className="text-primary font-bold">{currentUser.name}</span>.
              {currentUser.user_type === 'padre' && " Visualizando el expediente de su hijo(a): Sofía Rodríguez."}
            </p>
          </div>
          <div className="flex gap-3">
            <span className="bg-secondary/10 text-secondary border border-secondary/20 px-3 py-1.5 rounded-lg text-xs font-black tracking-widest uppercase">
              Ciclo Activo: Q3
            </span>
          </div>
        </div>

        {/* Student Profile Card & Details */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <span className="text-[10px] font-black text-primary uppercase tracking-widest bg-primary/10 px-2 py-0.5 rounded">Expediente Oficial</span>
            <h2 className="text-2xl font-black text-primary mt-1">Sofía Rodríguez</h2>
            <p className="text-sm text-on-surface-variant font-medium mt-1">Primaria • 6º Grado • Matrícula: <span className="font-mono">STU-SOFIA</span></p>
          </div>
          <div className="flex gap-4">
            <div className="text-right">
              <p className="text-[9px] font-bold text-on-surface-variant uppercase tracking-widest">Estatus Escolar</p>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase border bg-secondary/10 text-secondary border-secondary/20">
                ACTIVO
              </span>
            </div>
            <div className="text-right">
              <p className="text-[9px] font-bold text-on-surface-variant uppercase tracking-widest">Tutor Asignado</p>
              <p className="text-xs font-bold text-primary">Sra. Clara Rodríguez</p>
            </div>
          </div>
        </div>

        {/* Student Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm hover:border-primary transition-all">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Promedio General</p>
            <p className="text-4xl font-black text-primary">{avg}</p>
            <p className="text-[10px] text-on-surface-variant/70 font-medium mt-1">Excelente desempeño académico</p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm hover:border-primary transition-all">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Asistencia General</p>
            <p className="text-4xl font-black text-secondary">{attPct}%</p>
            <p className="text-[10px] text-on-surface-variant/70 font-medium mt-1">{presentOrLate} de {totalAtt} días asistidos</p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm hover:border-primary transition-all">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Asignaturas Evaluadas</p>
            <p className="text-4xl font-black text-primary">{totalGrades}</p>
            <p className="text-[10px] text-on-surface-variant/70 font-medium mt-1">Materias con nota asentada</p>
          </div>
          <div className="bg-primary text-on-primary rounded-xl p-6 shadow-md flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-bold text-primary-fixed-dim uppercase tracking-widest mb-1">Conducta y Reportes</p>
              <p className="text-2xl font-black">Sin Reportes</p>
            </div>
            <p className="text-[9px] text-primary-fixed-dim">Cumplimiento del reglamento: 100%</p>
          </div>
        </div>

        {/* Detailed Academic Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Grades Table */}
          <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm">
            <div className="p-5 border-b border-outline-variant bg-surface-low/30 flex justify-between items-center">
              <h3 className="font-bold text-primary text-sm uppercase tracking-wider">Mis Calificaciones</h3>
              <span className="text-[10px] font-black text-primary bg-primary/10 px-2 py-0.5 rounded uppercase font-mono">Periodo Q3</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-surface-low/50 text-[10px] text-on-surface-variant uppercase tracking-widest border-b border-outline-variant">
                  <tr>
                    <th className="px-6 py-4">Asignatura</th>
                    <th className="px-6 py-4 text-center">Calificación</th>
                    <th className="px-6 py-4 text-center">Estatus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {studentGrades.length > 0 ? (
                    studentGrades.map((g, idx) => (
                      <tr key={idx} className="hover:bg-surface-low/30 transition-colors h-14">
                        <td className="px-6 py-4 text-sm font-bold text-primary">{g.subject}</td>
                        <td className="px-6 py-4 text-sm font-black text-primary text-center">{Number(g.grade).toFixed(1)}</td>
                        <td className="px-6 py-4 text-center">
                          <span className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase border",
                            g.grade >= 6 ? "bg-secondary/10 text-secondary border-secondary/20" : "bg-error/10 text-error border-error/20"
                          )}>
                            {g.grade >= 6 ? 'APROBADO' : 'REPROBADO'}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="px-6 py-8 text-center text-xs text-on-surface-variant font-medium">No hay calificaciones registradas aún.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Attendance Log */}
          <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm">
            <div className="p-5 border-b border-outline-variant bg-surface-low/30">
              <h3 className="font-bold text-primary text-sm uppercase tracking-wider">Bitácora de Asistencia</h3>
            </div>
            <div className="p-4 space-y-4 max-h-[300px] overflow-y-auto custom-scrollbar">
              {studentAttendance.length > 0 ? (
                studentAttendance.map((a, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 hover:bg-surface-low rounded-lg transition-colors border border-outline-variant/30 bg-surface-container-lowest">
                    <div>
                      <p className="text-xs font-bold text-primary">{a.date}</p>
                      <p className="text-[10px] text-on-surface-variant font-mono">{a.time || 'Registro automático'}</p>
                    </div>
                    <span className={cn(
                      "text-[9px] font-black px-2 py-1 rounded-full border tracking-wider",
                      a.status === 'PRESENTE' ? "bg-secondary/10 text-secondary border-secondary/20" :
                      a.status === 'RETARDO' ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
                      "bg-error/10 text-error border-error/20"
                    )}>
                      {a.status}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-center text-xs text-on-surface-variant font-medium py-8">Sin registros de asistencia.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-primary tracking-tight">Panel de Control</h1>
          <p className="text-sm text-on-surface-variant font-medium mt-1">
            {currentPeriod ? (
              <span className="flex items-center gap-2">
                <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest">{currentPeriod.name}</span>
                Estado actual del ciclo escolar ({currentPeriod.start_date} - {currentPeriod.end_date})
              </span>
            ) : 'Bienvenido al sistema de gestión académica.'}
          </p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 border border-outline-variant rounded-lg hover:bg-surface-low transition-colors text-xs font-bold text-on-surface-variant">
            <Download className="h-4 w-4" />
            Exportar Reportes
          </button>
          <button 
            onClick={onNewRegistration}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20"
          >
            <UserPlus className="h-4 w-4" />
            Nuevo Registro
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col justify-between group hover:border-primary transition-colors h-48 shadow-sm">
          <div className="flex justify-between items-start">
            <div className="p-2 bg-primary-container/10 rounded-lg text-primary">
              <Users className="h-6 w-6" />
            </div>
            <span className="text-secondary text-xs font-bold flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              +4%
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Total de Alumnos</p>
            <p className="text-4xl font-bold text-primary tracking-tight">{totalStudents}</p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col justify-between hover:border-primary transition-colors h-48 shadow-sm">
          <div className="flex justify-between items-start">
            <div className="p-2 bg-secondary/10 rounded-lg text-secondary">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <span className="text-on-surface-variant text-[10px] font-semibold">vs ayer</span>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Asistencia de Hoy</p>
            <p className="text-4xl font-bold text-primary tracking-tight">0%</p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col justify-between hover:border-primary transition-colors h-48 shadow-sm">
          <div className="flex justify-between items-start">
            <div className="p-2 bg-error-container text-error rounded-lg">
              <AlertCircle className="h-6 w-6" />
            </div>
            <span className="text-error text-[10px] font-bold uppercase tracking-wider">0 Vencidos</span>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Colegiaturas Pendientes</p>
            <p className="text-4xl font-bold text-primary tracking-tight">$0</p>
          </div>
        </div>

        <div className="bg-primary text-on-primary rounded-xl p-6 relative overflow-hidden h-48 shadow-lg">
          <div className="relative z-10 h-full flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-bold text-primary-fixed-dim uppercase tracking-widest mb-1">Capacidad Escolar</p>
              <p className="text-4xl font-bold tracking-tight">88%</p>
            </div>
            <div>
              <div className="w-full bg-primary-container h-2 rounded-full overflow-hidden mb-2">
                <div className="bg-secondary-container h-full w-[0%]" />
              </div>
              <p className="text-[10px] text-primary-fixed-dim font-medium">0 lugares restantes</p>
            </div>
          </div>
          <div className="absolute -right-8 -bottom-8 opacity-10">
            <TrendingUp className="h-40 w-40" />
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Attendance Trends */}
        <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-low/30">
            <h3 className="font-semibold text-primary">Tendencias de Asistencia</h3>
            <select className="bg-surface-high border-none rounded text-xs font-semibold text-on-surface-variant focus:ring-1 focus:ring-primary h-8 px-2 outline-none">
              <option>Últimos 7 Días</option>
              <option>Últimos 30 Días</option>
            </select>
          </div>
          <div className="p-6 h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 600, fill: '#64748B' }} 
                  dy={10}
                />
                <Tooltip 
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={40}>
                  {attendanceData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.name === 'Vie' ? '#002045' : '#E5EEFF'} 
                      className="hover:fill-primary transition-colors cursor-pointer"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Announcements */}
        <div className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-xl flex flex-col shadow-sm">
          <div className="p-6 border-b border-outline-variant bg-surface-low/30">
            <h3 className="font-semibold text-primary">Anuncios Recientes</h3>
          </div>
          <div className="flex-grow p-4 overflow-y-auto space-y-4 custom-scrollbar max-h-[300px]">
            {announcements.length > 0 ? (
              announcements.slice(0, 5).map((ann) => {
                let badgeClass = "bg-surface-highest text-primary border border-outline-variant";
                let labelText = "General";
                if (ann.category === 'URGENTE') {
                  badgeClass = "bg-error/10 text-error border border-error/20";
                  labelText = "Urgente";
                } else if (ann.category === 'ACADEMICO') {
                  badgeClass = "bg-primary/10 text-primary border border-primary/20";
                  labelText = "Académico";
                } else if (ann.category === 'EVENTO') {
                  badgeClass = "bg-secondary/10 text-secondary border border-secondary/20";
                  labelText = "Evento";
                }

                // Relative time helper
                const diffMs = new Date().getTime() - new Date(ann.created_at).getTime();
                const diffMins = Math.floor(diffMs / 60000);
                const diffHours = Math.floor(diffMins / 60);
                let timeText = new Date(ann.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });
                if (diffMins < 60) timeText = `Hace ${Math.max(1, diffMins)}m`;
                else if (diffHours < 24) timeText = `Hace ${diffHours}h`;

                return (
                  <div key={ann.id} className="p-4 hover:bg-surface-low transition-colors rounded-lg group border border-outline-variant/30 bg-surface-container-lowest">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${badgeClass}`}>
                        {labelText}
                      </span>
                      <span className="text-[10px] text-on-surface-variant font-medium">{timeText}</span>
                    </div>
                    <p className="font-bold text-primary group-hover:text-primary transition-colors leading-snug">{ann.title}</p>
                    <p className="text-xs text-on-surface-variant line-clamp-2 mt-1 font-medium">{ann.content}</p>
                    <p className="text-[9px] text-on-surface-variant/70 font-mono mt-1 text-right">Por: {ann.author_name}</p>
                  </div>
                );
              })
            ) : (
              <div className="h-full flex flex-col items-center justify-center py-12 text-center">
                <p className="text-xs text-on-surface-variant font-bold">Sin anuncios publicados</p>
                <p className="text-[10px] text-on-surface-variant/70 mt-1 font-medium">Los comunicados del administrador aparecerán aquí.</p>
              </div>
            )}
          </div>
          <button className="p-4 bg-surface-low border-t border-outline-variant text-[11px] font-bold text-primary hover:underline transition-all">
            Ver Todos los Anuncios
          </button>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-outline-variant flex justify-between items-center bg-surface-low/30">
          <h3 className="font-semibold text-primary">Transacciones Recientes</h3>
          <button className="text-primary text-[11px] font-bold flex items-center gap-1 hover:underline">
            Ver Base de Datos
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-surface-low/50 text-[10px] text-on-surface-variant uppercase tracking-widest border-b border-outline-variant">
              <tr>
                <th className="px-6 py-4">Nombre del Alumno</th>
                <th className="px-6 py-4">Número de ID</th>
                <th className="px-6 py-4">Grado/Nivel</th>
                <th className="px-6 py-4">Estado de Pago</th>
                <th className="px-6 py-4">Monto</th>
                <th className="px-6 py-4">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-surface-low/30 transition-colors h-14">
                  <td className="px-6 py-4 text-sm font-semibold text-primary">{tx.name}</td>
                  <td className="px-6 py-4 text-xs font-mono text-on-surface-variant">{tx.id}</td>
                  <td className="px-6 py-4 text-xs text-on-surface-variant">{tx.grade}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase border",
                      tx.status === 'PAGADO' && "bg-secondary/10 text-secondary border-secondary/20",
                      tx.status === 'VENCIDO' && "bg-error/10 text-error border-error/20",
                      tx.status === 'PENDIENTE' && "bg-surface-highest text-primary border-outline-variant"
                    )}>
                      {tx.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-primary">{tx.amount}</td>
                  <td className="px-6 py-4">
                    <button className="text-on-surface-variant hover:text-primary transition-colors">
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
