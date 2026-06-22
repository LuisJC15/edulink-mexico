import React, { useState, useEffect } from 'react';
import { Search, Filter, Mail, Phone, Download, Plus, UserPlus, FileSpreadsheet, Edit3, Eye, BookOpen } from 'lucide-react';
import { cn } from '../lib/utils';
import * as XLSX from 'xlsx';
import TeacherAssignmentsModal from '../components/TeacherAssignmentsModal';

export default function Database({ 
  onEditStudent,
  onViewStudent,
  onAddStudent,
  onAddTeacher
}: { 
  onEditStudent: (student: any) => void;
  onViewStudent: (student: any) => void;
  onAddStudent: () => void;
  onAddTeacher?: () => void;
}) {
  const [students, setStudents] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [selectedTab, setSelectedTab] = useState<'alumnos' | 'profesores' | 'padres'>('alumnos');
  const [isLoading, setIsLoading] = useState(true);
  const [activeContact, setActiveContact] = useState<{ id: string, type: 'phone' | 'email' } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('Todos los Niveles');
  const [selectedTeacher, setSelectedTeacher] = useState<any>(null);
  const [isAssignmentsModalOpen, setIsAssignmentsModalOpen] = useState(false);

  const fetchStudents = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/students');
      const data = await response.json();
      setStudents(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/users');
      const data = await response.json();
      setUsers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleExport = () => {
    if (selectedTab === 'alumnos') {
      const exportData = filteredStudents.map(student => ({
        'ID Registro': student.id,
        'Nombre Completo': student.name,
        'Nivel': student.level,
        'Grado': student.grade,
        'Email': student.email || 'N/A',
        'Teléfono': student.phone || 'N/A',
        'Estado': student.status,
        'Fecha de Registro': student.created_at,
        'Escuela Anterior': student.last_school || 'N/A',
        'Condiciones Médicas': student.conditions || 'Ninguna',
        'Tutor': student.guardian_name || 'N/A',
        'Tel. Emergencia': student.guardian_phone || 'N/A'
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Alumnos");
      XLSX.writeFile(wb, `Expediente_Alumnos_${new Date().toISOString().split('T')[0]}.xlsx`);
    } else {
      const roleName = selectedTab === 'profesores' ? 'Profesores' : 'Padres_de_Familia';
      const exportData = filteredUsers.map(u => ({
        'ID Usuario': u.id,
        'Nombre Completo': u.name,
        'Email': u.email,
        'Perfil': u.user_type === 'profesor' ? 'Profesor' : 'Padre de Familia'
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, roleName);
      XLSX.writeFile(wb, `Expediente_${roleName}_${new Date().toISOString().split('T')[0]}.xlsx`);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([fetchStudents(), fetchUsers()]);
      setIsLoading(false);
    };
    loadData();

    const handleRefresh = () => loadData();
    window.addEventListener('student-registered', handleRefresh);
    
    const handleClickOutside = () => setActiveContact(null);
    window.addEventListener('click', handleClickOutside);

    return () => {
      window.removeEventListener('student-registered', handleRefresh);
      window.removeEventListener('click', handleClickOutside);
    };
  }, []);

  const filteredStudents = students.filter(student => {
    const matchesSearch = 
      (student.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (student.id?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    const matchesLevel = 
      selectedLevel === 'Todos los Niveles' || 
      student.level === selectedLevel;

    return matchesSearch && matchesLevel;
  });

  const filteredUsers = React.useMemo(() => {
    const role = selectedTab === 'profesores' ? 'profesor' : 'padre';
    return users.filter(user => {
      if (user.user_type !== role) return false;
      const matchesSearch = 
        (user.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (user.email?.toLowerCase() || '').includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [users, selectedTab, searchTerm]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary tracking-tight">Base de Datos Institucional</h1>
          <p className="text-sm font-medium text-on-surface-variant mt-1">Gestión centralizada de expedientes académicos e institucionales</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-surface-low border border-outline-variant rounded-lg text-xs font-bold text-on-surface-variant hover:bg-surface-high transition-colors shadow-sm"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Exportar Excel
          </button>
          {selectedTab === 'alumnos' && (
            <button 
              onClick={onAddStudent}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20"
            >
              <UserPlus className="h-4 w-4" />
              Nuevo Ingreso
            </button>
          )}
          {selectedTab === 'profesores' && onAddTeacher && (
            <button 
              onClick={onAddTeacher}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20"
            >
              <UserPlus className="h-4 w-4" />
              Agregar Docente
            </button>
          )}
        </div>
      </div>

      {/* Tab Selector */}
      <div className="flex gap-2 border-b border-outline-variant pb-px">
        <button
          onClick={() => setSelectedTab('alumnos')}
          className={cn(
            "px-6 py-3 text-xs font-black uppercase tracking-widest border-b-2 transition-all duration-300",
            selectedTab === 'alumnos' 
              ? "border-primary text-primary bg-primary/[0.02]" 
              : "border-transparent text-on-surface-variant hover:text-primary hover:border-outline-variant"
          )}
        >
          Alumnos ({students.length})
        </button>
        <button
          onClick={() => setSelectedTab('profesores')}
          className={cn(
            "px-6 py-3 text-xs font-black uppercase tracking-widest border-b-2 transition-all duration-300",
            selectedTab === 'profesores' 
              ? "border-primary text-primary bg-primary/[0.02]" 
              : "border-transparent text-on-surface-variant hover:text-primary hover:border-outline-variant"
          )}
        >
          Profesores ({users.filter(u => u.user_type === 'profesor').length})
        </button>
        <button
          onClick={() => setSelectedTab('padres')}
          className={cn(
            "px-6 py-3 text-xs font-black uppercase tracking-widest border-b-2 transition-all duration-300",
            selectedTab === 'padres' 
              ? "border-primary text-primary bg-primary/[0.02]" 
              : "border-transparent text-on-surface-variant hover:text-primary hover:border-outline-variant"
          )}
        >
          Padres de Familia ({users.filter(u => u.user_type === 'padre').length})
        </button>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col md:flex-row gap-4 shadow-sm">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant" />
          <input 
            type="text" 
            placeholder={selectedTab === 'alumnos' ? "Buscar por nombre o ID..." : "Buscar por nombre o correo..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-surface-low border border-outline-variant rounded-xl text-sm outline-none focus:border-primary transition-colors font-bold text-primary"
          />
        </div>
        {selectedTab === 'alumnos' && (
          <div className="flex gap-2">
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
            <button className="p-2.5 bg-surface-low border border-outline-variant rounded-lg text-on-surface-variant hover:text-primary transition-colors">
              <Filter className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto overflow-visible">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-low/50">
                {selectedTab === 'alumnos' ? (
                  <>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">ID Registro</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Nombre Completo</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Nivel/Grado</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Contacto</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Estado</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant text-center">Acciones</th>
                  </>
                ) : (
                  <>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">ID Usuario</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Nombre Completo</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Correo de Acceso</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Perfil</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Estatus Cuenta</th>
                    {selectedTab === 'profesores' && (
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-surface-variant text-center">Acciones</th>
                    )}
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {selectedTab === 'alumnos' ? (
                filteredStudents.length > 0 ? (
                  filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-primary/5 transition-colors group">
                      <td className="px-6 py-4">
                        <span className="text-xs font-black text-primary bg-primary/5 px-2 py-1 rounded border border-primary/10">{student.id}</span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-primary">{student.name}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-on-surface">{student.level}</span>
                          <span className="text-[10px] text-on-surface-variant font-medium">{student.grade}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 relative">
                          <div className="relative">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveContact(activeContact?.id === student.id && activeContact?.type === 'phone' ? null : { id: student.id, type: 'phone' });
                              }}
                              className={cn(
                                "p-1.5 rounded-lg transition-all",
                                activeContact?.id === student.id && activeContact?.type === 'phone' 
                                  ? "bg-secondary text-on-primary shadow-md scale-110 opacity-0" 
                                  : "bg-secondary/10 text-secondary hover:bg-secondary hover:text-on-primary",
                                activeContact?.id === student.id && activeContact?.type !== 'phone' && "opacity-20"
                              )}
                            >
                              <Phone className="h-3.5 w-3.5" />
                            </button>
                            {activeContact?.id === student.id && activeContact?.type === 'phone' && (
                              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] min-w-[150px] bg-surface-container-highest border border-outline-variant rounded-xl p-2 shadow-2xl animate-in zoom-in-95 duration-200">
                                <div className="flex items-center gap-2">
                                  <div className="p-1.5 bg-secondary/20 rounded-lg text-secondary">
                                    <Phone className="h-3 w-3" />
                                  </div>
                                  <p className="text-xs font-bold text-on-surface">{student.phone || 'No registrado'}</p>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="relative">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveContact(activeContact?.id === student.id && activeContact?.type === 'email' ? null : { id: student.id, type: 'email' });
                              }}
                              className={cn(
                                "p-1.5 rounded-lg transition-all",
                                activeContact?.id === student.id && activeContact?.type === 'email' 
                                  ? "bg-primary text-on-primary shadow-md scale-110 opacity-0" 
                                  : "bg-primary/10 text-primary hover:bg-primary hover:text-on-primary",
                                activeContact?.id === student.id && activeContact?.type !== 'email' && "opacity-20"
                              )}
                            >
                              <Mail className="h-3.5 w-3.5" />
                            </button>
                            {activeContact?.id === student.id && activeContact?.type === 'email' && (
                              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] min-w-[180px] bg-surface-container-highest border border-outline-variant rounded-xl p-2 shadow-2xl animate-in zoom-in-95 duration-200">
                                <div className="flex items-center gap-2">
                                  <div className="p-1.5 bg-primary/20 rounded-lg text-primary">
                                    <Mail className="h-3 w-3" />
                                  </div>
                                  <p className="text-xs font-bold text-on-surface truncate">{student.email || 'No registrado'}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "text-[9px] font-black px-2 py-1 rounded-full border tracking-widest",
                          student.status === 'ACTIVO' ? "bg-secondary/10 text-secondary border-secondary/20" :
                          student.status === 'NUEVO' ? "bg-primary/10 text-primary border-primary/20" :
                          "bg-error/10 text-error border-error/20"
                        )}>
                          {student.status === 'NUEVO' ? 'Nuevo' : 
                           student.status === 'ACTIVO' ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center gap-2">
                          <button 
                            onClick={() => onViewStudent(student)}
                            className="p-2 hover:bg-secondary/10 rounded-lg text-on-surface-variant hover:text-secondary transition-all group/view"
                            title="Ver Expediente"
                          >
                            <Eye className="h-4 w-4 group-hover/view:scale-110 transition-transform" />
                          </button>
                          <button 
                            onClick={() => onEditStudent(student)}
                            className="p-2 hover:bg-primary/10 rounded-lg text-on-surface-variant hover:text-primary transition-all group/edit"
                            title="Editar Expediente"
                          >
                            <Edit3 className="h-4 w-4 group-hover/edit:scale-110 transition-transform" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Search className="h-8 w-8 text-on-surface-variant/20" />
                        <p className="text-sm font-bold text-on-surface-variant">No se encontraron alumnos con los filtros seleccionados</p>
                      </div>
                    </td>
                  </tr>
                )
              ) : (
                filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-primary/5 transition-colors h-16 group">
                      <td className="px-6 py-4">
                        <span className="text-xs font-black text-primary bg-primary/5 px-2 py-1 rounded border border-primary/10">{user.user_type === 'profesor' ? 'USR-' : 'TUT-'}{user.id}</span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-primary">{user.name}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-xs font-bold text-on-surface">{user.email}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[10px] font-black text-primary uppercase tracking-widest bg-primary/10 px-2 py-0.5 rounded">
                          {user.user_type === 'profesor' ? 'Profesor' : 'Padre de Familia'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase border bg-secondary/10 text-secondary border-secondary/20">
                          ACTIVA
                        </span>
                      </td>
                      {selectedTab === 'profesores' && (
                        <td className="px-6 py-4">
                          <div className="flex justify-center">
                            <button
                              onClick={() => {
                                setSelectedTeacher(user);
                                setIsAssignmentsModalOpen(true);
                              }}
                              className="p-2 hover:bg-primary/10 rounded-lg text-on-surface-variant hover:text-primary transition-all group-hover:opacity-100 sm:opacity-0 focus:opacity-100"
                              title="Gestionar Asignaciones"
                            >
                              <BookOpen className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Search className="h-8 w-8 text-on-surface-variant/20" />
                        <p className="text-sm font-bold text-on-surface-variant">No se encontraron usuarios para esta categoría</p>
                      </div>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-outline-variant flex items-center justify-between bg-surface-low/50 text-[10px] font-bold text-on-surface-variant">
          {selectedTab === 'alumnos' ? (
            <p>Mostrando {filteredStudents.length} de {students.length} registros totales</p>
          ) : (
            <p>Mostrando {filteredUsers.length} de {users.filter(u => u.user_type === (selectedTab === 'profesores' ? 'profesor' : 'padre')).length} registros totales</p>
          )}
          <div className="flex gap-1">
            <button className="h-8 w-8 flex items-center justify-center rounded border border-outline-variant hover:bg-surface-high transition-colors bg-surface-container-lowest text-primary">1</button>
          </div>
        </div>
      </div>

      <TeacherAssignmentsModal
        isOpen={isAssignmentsModalOpen}
        onClose={() => setIsAssignmentsModalOpen(false)}
        teacher={selectedTeacher}
      />
    </div>
  );
}
