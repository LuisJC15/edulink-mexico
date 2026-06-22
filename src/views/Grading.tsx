import React, { useState, useEffect } from 'react';
import { Search, Filter, Download, MoreVertical, Edit3, Trash2, ChevronDown, Save, Loader2, Lock } from 'lucide-react';
import { cn } from '../lib/utils';
import * as XLSX from 'xlsx';

export default function Grading() {
  const [students, setStudents] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('Matemáticas');
  const [selectedPeriod, setSelectedPeriod] = useState('Q3');
  const [selectedLevel, setSelectedLevel] = useState('Todos');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [isFinalized, setIsFinalized] = useState(false);
  const [unlockedStudentId, setUnlockedStudentId] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [currentUser] = useState<any>(() => {
    const saved = localStorage.getItem('edulink_user');
    return saved ? JSON.parse(saved) : null;
  });
  const isAdmin = currentUser?.user_type === 'admin';

  const checkFinalized = async () => {
    try {
      const res = await fetch(`http://localhost:3001/api/grades/finalized?subject=${selectedSubject}&period=${selectedPeriod}`);
      const data = await res.json();
      setIsFinalized(data.finalized);
    } catch (err) {
      console.error(err);
    }
  };

  const finalizeGrades = async () => {
    const confirmFinalize = window.confirm(`¿Estás seguro de que deseas finalizar las calificaciones de ${selectedSubject} para el periodo ${selectedPeriod}? Una vez finalizadas, no se podrán realizar más cambios.`);
    if (!confirmFinalize) return;

    try {
      const res = await fetch('http://localhost:3001/api/grades/finalized', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: selectedSubject,
          period: selectedPeriod
        })
      });
      const data = await res.json();
      if (data.finalized) {
        setIsFinalized(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    checkFinalized();
    setUnlockedStudentId(null);
  }, [selectedSubject, selectedPeriod]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [stuRes, graRes, perRes, assignRes] = await Promise.all([
        fetch('http://localhost:3001/api/students'),
        fetch('http://localhost:3001/api/grades'),
        fetch('http://localhost:3001/api/periods'),
        currentUser?.user_type === 'profesor' ? fetch(`http://localhost:3001/api/teacher-assignments/${currentUser.id}`) : Promise.resolve({ json: () => Promise.resolve([]) } as any)
      ]);
      const stuData = await stuRes.json();
      const graData = await graRes.json();
      const perData = await perRes.json();
      const assignData = await assignRes.json();
      
      setStudents(stuData);
      setGrades(graData);
      setAssignments(assignData);

      if (currentUser?.user_type === 'profesor' && assignData.length > 0) {
        setSelectedSubject(assignData[0].subject);
      }

      // Auto-detect current period
      const today = new Date().toISOString().split('T')[0];
      const currentPeriod = perData.find((p: any) => 
        today >= p.start_date && today <= p.end_date
      );
      if (currentPeriod) {
        setSelectedPeriod(currentPeriod.id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const saveGrade = async (studentId: string, grade: number) => {
    setSavingId(studentId);
    try {
      await fetch('http://localhost:3001/api/grades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: studentId,
          subject: selectedSubject,
          grade,
          period: selectedPeriod,
          teacher_id: currentUser?.id
        })
      });
      fetchData(); // Refresh to get the latest grades
    } catch (err) {
      console.error(err);
    } finally {
      setSavingId(null);
    }
  };

  const getStudentGrade = (studentId: string) => {
    const record = grades.find(g => 
      g.student_id === studentId && 
      g.subject === selectedSubject && 
      g.period === selectedPeriod
    );
    return record ? record.grade : '';
  };

  const handleBatchReport = () => {
    if (filteredStudents.length === 0) {
      alert("No hay alumnos para exportar.");
      return;
    }

    const subjects = ['Matemáticas', 'Español', 'Ciencias', 'Historia', 'Inglés'];

    const exportData = filteredStudents.map(student => {
      const studentGrades: Record<string, any> = {};
      let totalSum = 0;
      let count = 0;

      subjects.forEach(sub => {
        const record = grades.find(g => 
          g.student_id === student.id && 
          g.subject === sub && 
          g.period === selectedPeriod
        );
        if (record && record.grade !== '') {
          const val = Number(record.grade);
          studentGrades[sub] = val;
          totalSum += val;
          count++;
        } else {
          studentGrades[sub] = 'N/A';
        }
      });

      const average = count > 0 ? (totalSum / count).toFixed(2) : 'N/A';
      const status = average !== 'N/A' ? (Number(average) >= 6.0 ? 'APROBADO' : 'REPROBADO') : 'SIN CALIFICACIONES';

      return {
        'Matrícula/ID': student.id,
        'Nombre del Alumno': student.name,
        'Nivel': student.level,
        'Grado': student.grade,
        'Periodo Evaluado': selectedPeriod,
        ...studentGrades,
        'Promedio Final': average,
        'Estatus Académico': status
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Boletas ${selectedPeriod}`);
    XLSX.writeFile(wb, `Lote_Boletas_${selectedPeriod}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const isStudentOrParent = currentUser?.user_type === 'alumno' || currentUser?.user_type === 'padre';

  const filteredStudents = students.filter(s => {
    if (isStudentOrParent) {
      return s.id === 'STU-SOFIA';
    }
    // Only display and grade active students
    if (s.status !== 'ACTIVO') {
      return false;
    }

    if (currentUser?.user_type === 'profesor') {
      const assignedToThisSubject = assignments.filter(a => a.subject === selectedSubject);
      if (assignedToThisSubject.length === 0) return false;
      
      const matchesGroup = assignedToThisSubject.some(a => 
         a.level === s.level && 
         a.grade === s.grade
      );
      if (!matchesGroup) return false;
    }

    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          s.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel = selectedLevel === 'Todos' || s.level === selectedLevel;
    return matchesSearch && matchesLevel;
  });

  const availableSubjects = currentUser?.user_type === 'profesor'
    ? Array.from(new Set(assignments.map((a: any) => a.subject)))
    : ['Matemáticas', 'Español', 'Ciencias', 'Historia', 'Inglés'];

  const averageGrade = React.useMemo(() => {
    const activeGrades = filteredStudents
      .map(s => {
        const record = grades.find(g => 
          g.student_id === s.id && 
          g.subject === selectedSubject && 
          g.period === selectedPeriod
        );
        return record ? record.grade : '';
      })
      .filter(g => g !== '');
    
    if (activeGrades.length === 0) return '0.0';
    const sum = activeGrades.reduce((acc, g) => acc + Number(g), 0);
    return (sum / activeGrades.length).toFixed(1);
  }, [filteredStudents, grades, selectedSubject, selectedPeriod]);
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-primary">Calificaciones Académicas</h2>
          <p className="text-sm text-on-surface-variant font-medium mt-1">Gestiona las evaluaciones y calificaciones finales de los alumnos.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleBatchReport}
            className="flex items-center gap-2 px-4 py-2 border border-outline-variant rounded-lg hover:bg-surface-low transition-colors text-xs font-bold text-on-surface-variant shadow-sm bg-surface-container-lowest"
          >
            <Download className="h-4 w-4" />
            Lote de Boletas
          </button>
          {!isStudentOrParent && (
            <button 
              disabled={isFinalized}
              onClick={finalizeGrades}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg transition-all text-xs font-bold shadow-lg duration-300",
                isFinalized 
                  ? "bg-outline-variant text-on-surface-variant cursor-not-allowed opacity-75 shadow-none" 
                  : "bg-primary text-on-primary hover:opacity-90 shadow-primary/20"
              )}
            >
              {isFinalized ? <Lock className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
              {isFinalized ? "Calificaciones Finalizadas" : "Finalizar Calificaciones"}
            </button>
          )}
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col md:flex-row items-center gap-4 shadow-sm">
        <div className="relative flex-grow w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre o ID del alumno..."
            className="w-full pl-10 pr-4 py-2.5 bg-surface-low border border-outline-variant rounded-lg text-sm focus:ring-1 focus:ring-primary outline-none"
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <select 
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="bg-surface-low border border-outline-variant rounded-lg px-3 py-2.5 text-xs font-bold text-primary outline-none focus:ring-1 focus:ring-primary min-w-[140px]"
          >
            <option value="Todos">Todos los niveles</option>
            <option value="Preescolar">Preescolar</option>
            <option value="Primaria">Primaria</option>
            <option value="Secundaria">Secundaria</option>
          </select>
          <select 
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="bg-surface-low border border-outline-variant rounded-lg px-3 py-2.5 text-xs font-bold text-primary outline-none focus:ring-1 focus:ring-primary min-w-[140px]"
          >
            {availableSubjects.map((sub: any) => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>
          <select 
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="bg-surface-low border border-outline-variant rounded-lg px-3 py-2.5 text-xs font-bold text-primary outline-none focus:ring-1 focus:ring-primary"
          >
            <option>Q1</option>
            <option>Q2</option>
            <option>Q3</option>
            <option>Final</option>
          </select>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm relative">
        {isLoading && (
          <div className="absolute inset-0 bg-surface-container-lowest/50 z-10 flex items-center justify-center backdrop-blur-[1px]">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-low/50">
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Alumno</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Nivel/Grado</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant text-center">Calificación ({selectedSubject})</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant text-center">Estado</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {filteredStudents.length > 0 ? (
                filteredStudents.map((student) => {
                  const currentGrade = getStudentGrade(student.id);
                  return (
                    <tr key={student.id} className="hover:bg-primary/[0.01] transition-colors group">
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-primary">{student.name}</p>
                        <p className="text-[10px] text-on-surface-variant font-mono">{student.id}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-bold text-on-surface">{student.level}</span>
                        <p className="text-[10px] text-on-surface-variant font-medium">{student.grade}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center">
                          <input 
                            type="number"
                            min="0"
                            max="10"
                            step="0.1"
                            disabled={isStudentOrParent || (isFinalized && unlockedStudentId !== student.id)}
                            key={`${student.id}-${selectedSubject}-${selectedPeriod}`}
                            defaultValue={currentGrade}
                            onBlur={(e) => {
                              if (isStudentOrParent || (isFinalized && unlockedStudentId !== student.id)) return;
                              const val = parseFloat(e.target.value);
                              if (!isNaN(val) && val !== currentGrade) {
                                saveGrade(student.id, val);
                              }
                            }}
                            placeholder="0.0"
                            className={cn(
                              "w-16 h-10 text-center rounded-lg text-sm font-bold outline-none transition-all border duration-300",
                              (isStudentOrParent || (isFinalized && unlockedStudentId !== student.id))
                                ? "bg-surface-high/50 text-on-surface-variant/40 border-outline-variant/30 cursor-not-allowed" 
                                : isFinalized 
                                  ? "bg-primary/5 text-primary border-primary focus:ring-1 focus:ring-primary font-black" 
                                  : "bg-surface-low border-outline-variant focus:ring-1 focus:ring-primary text-primary"
                            )}
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center">
                          <span className={cn(
                            "text-[9px] font-black px-2 py-1 rounded-full border tracking-wider",
                            (currentGrade !== '' && currentGrade >= 6) ? "bg-secondary/10 text-secondary border-secondary/20" : 
                            currentGrade === '' ? "bg-surface-high text-on-surface-variant border-outline-variant" :
                            "bg-error/10 text-error border-error/20"
                          )}>
                            {currentGrade === '' ? 'PENDIENTE' : (currentGrade >= 6 ? 'APROBADO' : 'REPROBADO')}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center">
                          {savingId === student.id ? (
                            <Loader2 className="h-4 w-4 text-primary animate-spin" />
                          ) : (
                            <button 
                              disabled={!isFinalized || !isAdmin}
                              onClick={() => {
                                if (unlockedStudentId === student.id) {
                                  setUnlockedStudentId(null);
                                } else {
                                  setUnlockedStudentId(student.id);
                                }
                              }}
                              className={cn(
                                "transition-all p-1.5 rounded-lg border duration-300",
                                !isFinalized 
                                  ? "text-on-surface-variant/20 border-transparent cursor-not-allowed bg-transparent"
                                  : !isAdmin 
                                    ? "text-on-surface-variant/20 border-transparent cursor-not-allowed bg-transparent"
                                    : unlockedStudentId === student.id 
                                      ? "text-primary border-primary bg-primary/10 hover:bg-primary/20 shadow-sm" 
                                      : "text-primary border-outline-variant hover:bg-surface-low bg-surface-container-lowest"
                              )}
                              title={
                                !isFinalized 
                                  ? "Las calificaciones deben estar finalizadas para habilitar esta acción" 
                                  : !isAdmin 
                                    ? "Solo los administradores pueden editar después de finalizar" 
                                    : unlockedStudentId === student.id 
                                      ? "Bloquear edición para este alumno" 
                                      : "Desbloquear edición para este alumno (Admin)"
                              }
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <p className="text-sm font-medium text-on-surface-variant italic">No se encontraron alumnos.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-surface-low/50 border-t border-outline-variant flex justify-between items-center text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
          <p>Promedio Grupal: <span className="text-primary text-sm ml-1">{averageGrade}</span></p>
          <p>Mostrando {filteredStudents.length} registros</p>
        </div>
      </div>
    </div>
  );
}
