import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Search,
  MoreVertical,
  Check,
  X,
  Clock,
  AlertTriangle,
  Download,
  Loader2,
  Edit3
} from 'lucide-react';
import { cn } from '../lib/utils';
import * as XLSX from 'xlsx';

export default function Attendance() {
  const [viewMode, setViewMode] = useState<'day' | 'range'>('day');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [records, setRecords] = useState<any[]>([]);
  const [periods, setPeriods] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('Todos los Niveles');
  const [unlockedStudents, setUnlockedStudents] = useState<Record<string, boolean>>({});
  const [assignments, setAssignments] = useState<any[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('General');
  const [currentUser] = useState<any>(() => {
    const saved = localStorage.getItem('edulink_user');
    return saved ? JSON.parse(saved) : null;
  });
  const isStudentOrParent = currentUser?.user_type === 'alumno' || currentUser?.user_type === 'padre';

  const fetchAttendance = async () => {
    setIsLoading(true);
    setRecords([]);
    try {
      const url = viewMode === 'day' 
        ? `http://localhost:3001/api/attendance?date=${selectedDate}&subject=${selectedSubject}`
        : `http://localhost:3001/api/attendance?startDate=${startDate}&endDate=${endDate}&subject=${selectedSubject}`;
        
      const promises: any[] = [
        fetch(url),
        fetch('http://localhost:3001/api/periods')
      ];
      if (currentUser?.user_type === 'profesor' && assignments.length === 0) {
        promises.push(fetch(`http://localhost:3001/api/teacher-assignments/${currentUser.id}`));
      }

      const results = await Promise.all(promises);
      const attData = await results[0].json();
      const perData = await results[1].json();

      let assignData = assignments;
      if (results.length > 2) {
        assignData = await results[2].json();
        setAssignments(assignData);
        if (assignData.length > 0 && selectedSubject === 'General') {
          setSelectedSubject(assignData[0].subject);
          setIsLoading(false);
          return; // Wait for useEffect re-trigger
        }
      }
      
      let filteredAtt = attData;
      if (isStudentOrParent) {
        filteredAtt = attData.filter((r: any) => r.student_id === 'STU-SOFIA' || r.id === 'STU-SOFIA');
      }
      setRecords(filteredAtt);
      setPeriods(perData);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [selectedDate, startDate, endDate, viewMode, selectedSubject]);

  const currentPeriod = periods.find(p => 
    selectedDate >= p.start_date && selectedDate <= p.end_date
  );

  const updateStatus = async (studentId: string, status: string) => {
    if (viewMode === 'range') return; // Cannot update status in range mode
    
    // Auto-lock status selection
    setUnlockedStudents(prev => ({ ...prev, [studentId]: false }));

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    setRecords(prev => prev.map(r => 
      r.student_id === studentId ? { ...r, status, time } : r
    ));

    try {
      await fetch('http://localhost:3001/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: studentId,
          date: selectedDate,
          status,
          time,
          subject: selectedSubject,
          teacher_id: currentUser?.id
        })
      });
    } catch (err) {
      console.error(err);
      fetchAttendance();
    }
  };

  const handleExport = () => {
    if (filteredRecords.length === 0) return;

    let exportData: any[] = [];
    let sheetName = "";
    let fileName = "";

    if (viewMode === 'day') {
      exportData = filteredRecords.map((r: any) => ({
        'Matrícula/ID': r.student_id,
        'Nombre del Alumno': r.name,
        'Fecha': selectedDate,
        'Estado': r.status || 'SIN REGISTRO',
        'Hora de Registro': r.time || '--:--'
      }));
      sheetName = "Asistencia del Día";
      fileName = `Asistencia_${selectedDate}.xlsx`;
    } else {
      // Generate all dates in the range
      const datesInRange: string[] = [];
      let current = new Date(startDate + 'T00:00:00');
      const end = new Date(endDate + 'T00:00:00');
      while (current <= end) {
        datesInRange.push(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
      }

      // Group records by student
      const studentsMap: Record<string, { 
        id: string; 
        name: string; 
        attendance: Record<string, string>;
        total: number;
        present: number;
        late: number;
        absent: number;
      }> = {};

      records.forEach((r: any) => {
        if (!studentsMap[r.student_id]) {
          studentsMap[r.student_id] = {
            id: r.student_id,
            name: r.name,
            attendance: {},
            total: 0,
            present: 0,
            late: 0,
            absent: 0
          };
        }
        if (r.date && r.status) {
          studentsMap[r.student_id].attendance[r.date] = r.status;
          studentsMap[r.student_id].total++;
          if (r.status === 'PRESENTE') studentsMap[r.student_id].present++;
          else if (r.status === 'RETARDO') studentsMap[r.student_id].late++;
          else if (r.status === 'AUSENTE') studentsMap[r.student_id].absent++;
        }
      });

      // Filter by search term to respect active UI search results
      const filteredStudents = Object.values(studentsMap).filter((stu) => 
        stu.name.toLowerCase().includes(searchTerm.toLowerCase())
      );

      // Create row objects for XLSX
      exportData = filteredStudents.map((stu) => {
        const row: any = {
          'Matrícula/ID': stu.id,
          'Nombre del Alumno': stu.name
        };

        // Populate date columns
        datesInRange.forEach((date) => {
          row[date] = stu.attendance[date] || 'SIN REGISTRO';
        });

        // Add calculations
        const totalP = stu.present + stu.late;
        const pct = stu.total > 0 ? Math.round((totalP / stu.total) * 100) : 0;

        row['Días Registrados'] = stu.total;
        row['Asistencias'] = totalP;
        row['Faltas'] = stu.absent;
        row['Porcentaje de Asistencia'] = `${pct}%`;

        return row;
      });

      sheetName = "Reporte de Asistencias";
      fileName = `Reporte_Asistencia_${startDate}_a_${endDate}.xlsx`;
    }

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, fileName);
  };

  const changeDate = (days: number) => {
    const date = new Date(selectedDate);
    date.setDate(date.getDate() + days);
    setSelectedDate(date.toISOString().split('T')[0]);
  };

  // Grouping for range mode
  const studentSummary = React.useMemo(() => {
    if (viewMode === 'day') return records;
    
    const summary: any = {};
    records.forEach(r => {
      if (!summary[r.student_id]) {
        summary[r.student_id] = { 
          student_id: r.student_id, 
          name: r.name, 
          level: r.level,
          grade: r.grade,
          present: 0, 
          late: 0, 
          absent: 0,
          total: 0
        };
      }
      if (r.status) {
        summary[r.student_id].total++;
        if (r.status === 'PRESENTE') summary[r.student_id].present++;
        else if (r.status === 'RETARDO') summary[r.student_id].late++;
        else if (r.status === 'AUSENTE') summary[r.student_id].absent++;
      }
    });
    return Object.values(summary);
  }, [records, viewMode]);

  const filteredRecords = (viewMode === 'day' ? records : studentSummary).filter((r: any) => {
    if (currentUser?.user_type === 'profesor') {
      const assignedToThisSubject = assignments.filter(a => a.subject === selectedSubject);
      if (assignedToThisSubject.length === 0) return false;
      const matchesGroup = assignedToThisSubject.some(a => 
         a.level === r.level && 
         a.grade === r.grade
      );
      if (!matchesGroup) return false;
    }
    const matchesSearch = r.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel = selectedLevel === 'Todos los Niveles' || r.level === selectedLevel;
    return matchesSearch && matchesLevel;
  });

  const availableSubjects = currentUser?.user_type === 'profesor'
    ? Array.from(new Set(assignments.map((a: any) => a.subject)))
    : ['General', 'Matemáticas', 'Español', 'Ciencias', 'Historia', 'Inglés'];

  const stats = React.useMemo(() => {
    const activeRecords = records.filter((r: any) => 
      selectedLevel === 'Todos los Niveles' || r.level === selectedLevel
    );
    return {
      present: activeRecords.filter(r => r.status === 'PRESENTE').length,
      late: activeRecords.filter(r => r.status === 'RETARDO').length,
      absent: activeRecords.filter(r => r.status === 'AUSENTE').length
    };
  }, [records, selectedLevel]);

  const formatDateLabel = (dateStr: string) => {
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('es-ES', options);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-primary">Seguimiento de Asistencia</h2>
          <p className="text-sm text-on-surface-variant font-medium mt-1">
            {currentPeriod ? (
              <span className="flex items-center gap-1.5">
                <span className="bg-primary/10 text-primary px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest">{currentPeriod.name}</span>
                {viewMode === 'day' ? 'Verificación diaria de la comunidad estudiantil.' : 'Reporte acumulado por rango de fechas.'}
              </span>
            ) : 'Gestión de asistencia estudiantil.'}
          </p>
        </div>
        
        <div className="flex items-center gap-2 bg-surface-low p-1 rounded-2xl border border-outline-variant shadow-inner">
          <button 
            onClick={() => setViewMode('day')}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
              viewMode === 'day' ? "bg-primary text-on-primary shadow-lg shadow-primary/20" : "text-on-surface-variant hover:bg-surface-high"
            )}
          >Día</button>
          <button 
            onClick={() => setViewMode('range')}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
              viewMode === 'range' ? "bg-primary text-on-primary shadow-lg shadow-primary/20" : "text-on-surface-variant hover:bg-surface-high"
            )}
          >Rango</button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant shadow-sm">
        {viewMode === 'day' ? (
          <div className="flex items-center gap-3 bg-surface-low p-1 rounded-xl border border-outline-variant">
            <button onClick={() => changeDate(-1)} className="p-2 hover:bg-surface-high rounded-lg transition-colors"><ChevronLeft className="h-4 w-4" /></button>
            <div className="flex items-center gap-2 px-4 font-bold text-primary text-sm min-w-[180px] justify-center">
              <CalendarIcon className="h-4 w-4 text-on-surface-variant" />
              {formatDateLabel(selectedDate)}
            </div>
            <button onClick={() => changeDate(1)} className="p-2 hover:bg-surface-high rounded-lg transition-colors"><ChevronRight className="h-4 w-4" /></button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-surface-low rounded-xl border border-outline-variant">
              <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">Desde:</span>
              <input 
                type="date" 
                value={startDate} 
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent text-sm font-bold text-primary outline-none"
              />
            </div>
            <ChevronRight className="h-4 w-4 text-outline-variant" />
            <div className="flex items-center gap-2 px-4 py-2 bg-surface-low rounded-xl border border-outline-variant">
              <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">Hasta:</span>
              <input 
                type="date" 
                value={endDate} 
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent text-sm font-bold text-primary outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {viewMode === 'day' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Presentes hoy</p>
            <div className="flex items-center justify-between">
              <p className="text-3xl font-black text-secondary">{stats.present}</p>
              <div className="h-10 w-10 bg-secondary/10 rounded-full flex items-center justify-center text-secondary"><Check className="h-5 w-5" /></div>
            </div>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Retardos hoy</p>
            <div className="flex items-center justify-between">
              <p className="text-3xl font-black text-primary">{stats.late}</p>
              <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center text-primary"><Clock className="h-5 w-5" /></div>
            </div>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Ausentes hoy</p>
            <div className="flex items-center justify-between">
              <p className="text-3xl font-black text-error">{stats.absent}</p>
              <div className="h-10 w-10 bg-error/10 rounded-full flex items-center justify-center text-error"><X className="h-5 w-5" /></div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-outline-variant flex flex-col sm:flex-row gap-4 bg-surface-low/30">
          <div className="relative flex-grow">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar alumno..."
              className="w-full pl-10 pr-4 py-2 bg-surface-low border border-outline-variant rounded-lg text-sm outline-none focus:ring-1 focus:ring-primary font-bold text-primary placeholder-on-surface-variant/50"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="bg-surface-low border border-outline-variant rounded-lg px-3 py-2 text-xs font-bold text-primary outline-none focus:border-primary"
            >
              {availableSubjects.map((sub: any) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="bg-surface-low border border-outline-variant rounded-lg px-3 py-2 text-xs font-bold text-primary outline-none focus:border-primary"
            >
              <option>Todos los Niveles</option>
              <option>Primaria</option>
              <option>Secundaria</option>
              <option>Preparatoria</option>
            </select>
            <button 
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-surface-low border border-outline-variant rounded-lg text-xs font-bold text-on-surface-variant hover:bg-surface-high transition-colors"
            >
              <Download className="h-4 w-4" />
              Exportar {viewMode === 'day' ? 'Lista' : 'Reporte'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto min-h-[300px] relative">
          {isLoading && (
            <div className="absolute inset-0 bg-surface-container-lowest/50 z-10 flex items-center justify-center backdrop-blur-[1px]">
              <Loader2 className="h-8 w-8 text-primary animate-spin" />
            </div>
          )}
          <table className="w-full text-left">
            <thead className="bg-surface-low/50 text-[10px] text-on-surface-variant uppercase tracking-widest border-b border-outline-variant">
              <tr>
                <th className="px-6 py-4">Nombre del Alumno</th>
                {viewMode === 'day' ? (
                  <>
                    <th className="px-6 py-4">Hora de Registro</th>
                    <th className="px-6 py-4">Estado</th>
                    <th className="px-6 py-4 text-right">Acción Rápida</th>
                  </>
                ) : (
                  <>
                    <th className="px-6 py-4 text-center">Días Registrados</th>
                    <th className="px-6 py-4 text-center">Asistencias</th>
                    <th className="px-6 py-4 text-center">Faltas</th>
                    <th className="px-6 py-4 text-center">% Asistencia</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {filteredRecords.length > 0 ? (
                filteredRecords.map((record: any) => (
                  <tr key={record.student_id} className="hover:bg-primary/[0.01] transition-colors group">
                    <td className="px-6 py-4 text-sm font-bold text-primary">{record.name}</td>
                    {viewMode === 'day' ? (
                      <>
                        <td className="px-6 py-4 text-xs font-mono text-on-surface-variant">{record.time || '--:--'}</td>
                        <td className="px-6 py-4">
                          <div className="flex gap-2">
                            <button 
                              disabled={isStudentOrParent || (!!record.status && !unlockedStudents[record.student_id])}
                              onClick={() => updateStatus(record.student_id, 'PRESENTE')}
                              className={cn(
                                "px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider border transition-all duration-300",
                                record.status === 'PRESENTE' 
                                  ? "bg-secondary text-on-primary border-secondary shadow-md disabled:opacity-90 disabled:shadow-none" 
                                  : "bg-surface-low text-on-surface-variant border-outline-variant hover:border-secondary hover:text-secondary disabled:opacity-30 disabled:hover:border-outline-variant disabled:hover:text-on-surface-variant"
                              )}
                            >Presente</button>
                            <button 
                              disabled={isStudentOrParent || (!!record.status && !unlockedStudents[record.student_id])}
                              onClick={() => updateStatus(record.student_id, 'RETARDO')}
                              className={cn(
                                "px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider border transition-all duration-300",
                                record.status === 'RETARDO' 
                                  ? "bg-primary text-on-primary border-primary shadow-md disabled:opacity-90 disabled:shadow-none" 
                                  : "bg-surface-low text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary disabled:opacity-30 disabled:hover:border-outline-variant disabled:hover:text-on-surface-variant"
                              )}
                            >Retardo</button>
                            <button 
                              disabled={isStudentOrParent || (!!record.status && !unlockedStudents[record.student_id])}
                              onClick={() => updateStatus(record.student_id, 'AUSENTE')}
                              className={cn(
                                "px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider border transition-all duration-300",
                                record.status === 'AUSENTE' 
                                  ? "bg-error text-on-primary border-error shadow-md disabled:opacity-90 disabled:shadow-none" 
                                  : "bg-surface-low text-on-surface-variant border-outline-variant hover:border-error hover:text-error disabled:opacity-30 disabled:hover:border-outline-variant disabled:hover:text-on-surface-variant"
                              )}
                            >Ausente</button>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {record.status && !isStudentOrParent ? (
                            <button 
                              onClick={() => setUnlockedStudents(prev => ({ ...prev, [record.student_id]: !prev[record.student_id] }))}
                              className={cn(
                                "p-2 rounded-lg transition-all duration-300",
                                unlockedStudents[record.student_id] 
                                  ? "bg-primary/20 text-primary shadow-inner scale-105" 
                                  : "hover:bg-primary/10 text-primary hover:text-primary-dark"
                              )}
                              title={unlockedStudents[record.student_id] ? "Bloquear Selección" : "Editar Asistencia"}
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                          ) : (
                            <button 
                              disabled
                              className="p-2 text-on-surface-variant/20 cursor-not-allowed"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-6 py-4 text-center font-bold text-on-surface">{record.total}</td>
                        <td className="px-6 py-4 text-center text-secondary font-black">{record.present + record.late}</td>
                        <td className="px-6 py-4 text-center text-error font-black">{record.absent}</td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-xs font-black text-primary">
                              {record.total > 0 ? Math.round(((record.present + record.late) / record.total) * 100) : 0}%
                            </span>
                            <div className="w-16 h-1 bg-surface-high rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary" 
                                style={{ width: `${record.total > 0 ? ((record.present + record.late) / record.total) * 100 : 0}%` }}
                              />
                            </div>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={viewMode === 'day' ? 4 : 5} className="px-6 py-20 text-center">
                    <p className="text-sm font-medium text-on-surface-variant italic">No se encontraron registros para esta selección.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
