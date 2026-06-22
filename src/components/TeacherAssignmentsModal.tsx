import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, BookOpen, Plus, Trash2, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface TeacherAssignmentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  teacher: any | null;
}

export default function TeacherAssignmentsModal({ isOpen, onClose, teacher }: TeacherAssignmentsModalProps) {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [subject, setSubject] = useState('Español');
  const [level, setLevel] = useState('Primaria');
  const [grade, setGrade] = useState('1º Grado');

  const subjects = ['Matemáticas', 'Español', 'Ciencias', 'Historia', 'Inglés', 'Educación Física', 'Artes'];
  const levels = ['Preescolar', 'Primaria', 'Secundaria', 'Preparatoria'];
  
  const gradesByLevel: Record<string, string[]> = {
    'Preescolar': ['1º Kínder', '2º Kínder', '3º Kínder'],
    'Primaria': ['1º Grado', '2º Grado', '3º Grado', '4º Grado', '5º Grado', '6º Grado'],
    'Secundaria': ['1º Grado', '2º Grado', '3º Grado'],
    'Preparatoria': ['1º Semestre', '2º Semestre', '3º Semestre', '4º Semestre', '5º Semestre', '6º Semestre']
  };

  useEffect(() => {
    // Reset grade when level changes to avoid invalid state
    if (level && gradesByLevel[level]) {
      setGrade(gradesByLevel[level][0]);
    }
  }, [level]);

  const fetchAssignments = async () => {
    if (!teacher) return;
    setIsLoading(true);
    try {
      const res = await fetch(`http://localhost:3001/api/teacher-assignments/${teacher.id}`);
      const data = await res.json();
      setAssignments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && teacher) {
      fetchAssignments();
    }
  }, [isOpen, teacher]);

  const handleAdd = async () => {
    if (!teacher) return;
    setIsSubmitting(true);
    try {
      const res = await fetch('http://localhost:3001/api/teacher-assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacher_id: teacher.id,
          subject,
          level,
          grade
        })
      });
      const data = await res.json();
      if (res.ok) {
        fetchAssignments(); // Refresh list
      } else {
        alert(data.error || 'Error al asignar');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Seguro que deseas remover esta asignación?')) return;
    try {
      await fetch(`http://localhost:3001/api/teacher-assignments/${id}`, {
        method: 'DELETE'
      });
      setAssignments(prev => prev.filter(a => a.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen || !teacher) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-surface-container-highest/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-surface-container-lowest rounded-3xl shadow-2xl w-full max-w-2xl relative z-10 overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="p-6 border-b border-outline-variant bg-surface-low/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-primary/10 rounded-xl flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-primary">Gestionar Asignaciones</h2>
              <p className="text-sm text-on-surface-variant">Prof. {teacher.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-surface-high rounded-xl transition-colors text-on-surface-variant"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-grow overflow-y-auto p-6 space-y-8 custom-scrollbar">
          {/* Form */}
          <div className="bg-surface-low rounded-2xl p-4 border border-outline-variant">
            <h3 className="text-sm font-bold text-primary mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4" /> Agregar Nueva Materia
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface-variant">Materia</label>
                <select
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none"
                >
                  {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface-variant">Nivel</label>
                <select
                  value={level}
                  onChange={e => setLevel(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none"
                >
                  {levels.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface-variant">Grado</label>
                <select
                  value={grade}
                  onChange={e => setGrade(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none"
                >
                  {gradesByLevel[level]?.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                onClick={handleAdd}
                disabled={isSubmitting}
                className="bg-primary text-on-primary px-6 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:opacity-90 transition-opacity shadow-sm"
              >
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Asignar Materia'}
              </button>
            </div>
          </div>

          {/* List */}
          <div>
            <h3 className="text-sm font-bold text-primary mb-4">Materias Impartidas Actualmente</h3>
            {isLoading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="h-6 w-6 text-primary animate-spin" />
              </div>
            ) : assignments.length === 0 ? (
              <div className="bg-surface-low border border-dashed border-outline-variant rounded-2xl p-8 text-center">
                <p className="text-sm font-medium text-on-surface-variant">Este profesor aún no tiene materias asignadas.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {assignments.map(a => (
                  <div key={a.id} className="flex items-center justify-between p-4 rounded-xl border border-outline-variant bg-surface-container-lowest group hover:border-primary/30 transition-colors">
                    <div>
                      <h4 className="font-bold text-primary text-sm flex items-center gap-2">
                        {a.subject}
                      </h4>
                      <p className="text-xs text-on-surface-variant mt-0.5 font-medium">{a.level} • {a.grade}</p>
                    </div>
                    <button
                      onClick={() => handleDelete(a.id)}
                      className="p-2 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                      title="Remover asignación"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
