import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  User,
  BookOpen,
  FileText,
  Users as UsersIcon,
  CheckCircle2,
  Upload,
  CloudUpload,
  Calendar,
  School
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface Step {
  id: number;
  title: string;
  icon: any;
}

const steps: Step[] = [
  { id: 1, title: 'Información Personal', icon: User },
  { id: 2, title: 'Historial Académico', icon: BookOpen },
  { id: 3, title: 'Registros Médicos', icon: FileText },
  { id: 4, title: 'Familia y Tutores', icon: UsersIcon },
];

export default function RegistrationForm({
  isOpen,
  onClose,
  initialData = null,
  mode = 'create',
  readOnly = false
}: {
  isOpen: boolean;
  onClose: () => void;
  initialData?: any;
  mode?: 'create' | 'edit' | 'view';
  readOnly?: boolean;
}) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    firstName: initialData?.name?.split(' ')[0] || '',
    lastName: initialData?.name?.split(' ').slice(1).join(' ') || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    dateOfBirth: initialData?.birth_date || '',
    gender: initialData?.gender || 'Masculino',
    nationality: initialData?.nationality || 'Mexicano',
    address: initialData?.address || '',
    previousSchool: initialData?.last_school || '',
    level: initialData?.level || 'Primaria',
    grade: initialData?.grade || '1º Grado',
    medicalConditions: initialData?.conditions || '',
    guardianFirstName: initialData?.guardian_name?.split(' ')[0] || '',
    guardianLastName: initialData?.guardian_name?.split(' ').slice(1).join(' ') || '',
    guardianRelationship: initialData?.guardian_relationship || 'Padre',
    guardianPhone: initialData?.guardian_phone || '',
    vaccineComplete: initialData?.vaccine_complete === 1 || initialData?.vaccine_complete === true || false,
  });

  const [reportCard, setReportCard] = useState<File | null>(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        firstName: initialData.name?.split(' ')[0] || '',
        lastName: initialData.name?.split(' ').slice(1).join(' ') || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        dateOfBirth: initialData.birth_date || '',
        gender: initialData.gender || 'Masculino',
        nationality: initialData.nationality || 'Mexicano',
        address: initialData.address || '',
        previousSchool: initialData.last_school || '',
        level: initialData.level || 'Primaria',
        grade: initialData.grade || '1º Grado',
        medicalConditions: initialData.conditions || '',
        guardianFirstName: initialData.guardian_name?.split(' ')[0] || '',
        guardianLastName: initialData.guardian_name?.split(' ').slice(1).join(' ') || '',
        guardianRelationship: initialData.guardian_relationship || 'Padre',
        guardianPhone: initialData.guardian_phone || '',
        vaccineComplete: initialData.vaccine_complete === 1 || initialData.vaccine_complete === true || false,
      });
    } else {
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        dateOfBirth: '',
        gender: 'Masculino',
        nationality: 'Mexicano',
        address: '',
        previousSchool: '',
        level: 'Primaria',
        grade: '1º Grado',
        medicalConditions: '',
        status: initialData?.status || 'NUEVO',
        guardianFirstName: '',
        guardianLastName: '',
        guardianRelationship: 'Padre',
        guardianPhone: '',
        vaccineComplete: false,
      });
    }
  }, [initialData]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      if (name === 'level') {
        const gradesByLevel: Record<string, string[]> = {
          'Preescolar': ['1º Kínder', '2º Kínder', '3º Kínder'],
          'Primaria': ['1º Grado', '2º Grado', '3º Grado', '4º Grado', '5º Grado', '6º Grado'],
          'Secundaria': ['1º Grado', '2º Grado', '3º Grado'],
          'Preparatoria': ['1º Semestre', '2º Semestre', '3º Semestre', '4º Semestre', '5º Semestre', '6º Semestre']
        };
        return { ...prev, [name]: value, grade: gradesByLevel[value]?.[0] || '' };
      }
      return { ...prev, [name]: value };
    });
  };

  const handleNext = async () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    } else {
      // Form submission logic
      setIsSubmitting(true);
      try {
        const studentId = mode === 'edit' ? initialData.id : `MEX-${Math.floor(1000 + Math.random() * 9000)}`;

        const level = formData.level;
        const grade = formData.grade;

        const url = mode === 'edit'
          ? `http://localhost:3001/api/students/${initialData.id}`
          : 'http://localhost:3001/api/students';

        const body = new FormData();
        body.append('id', studentId);
        body.append('name', `${formData.firstName} ${formData.lastName}`);
        body.append('level', level);
        body.append('grade', grade);
        body.append('enrollment', initialData?.enrollment || new Date().getFullYear().toString());
        body.append('status', formData.status);
        body.append('phone', formData.phone);
        body.append('email', formData.email);
        body.append('birth_date', formData.dateOfBirth);
        body.append('address', formData.address);
        body.append('last_school', formData.previousSchool);
        body.append('conditions', formData.medicalConditions);
        body.append('vaccine_complete', String(formData.vaccineComplete));
        body.append('guardian_first_name', formData.guardianFirstName);
        body.append('guardian_last_name', formData.guardianLastName);
        body.append('guardian_relationship', formData.guardianRelationship);
        body.append('guardian_phone', formData.guardianPhone);

        if (reportCard) {
          body.append('reportCard', reportCard);
        }

        const response = await fetch(url, {
          method: mode === 'edit' ? 'PUT' : 'POST',
          body: body
        });

        const data = await response.json();

        if (response.ok) {
          onClose();
          window.dispatchEvent(new CustomEvent('student-registered'));
        } else {
          alert(data.error || 'Error en la operación');
        }
      } catch (err) {
        console.error(err);
        alert('Error de conexión');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-end">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-primary/20 backdrop-blur-sm"
      />

      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-2xl h-full bg-surface-container-lowest shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-low/50">
          <div>
            <h2 className="text-xl font-bold text-primary">
              {readOnly ? 'Ver Expediente' : (mode === 'edit' ? 'Editar Expediente' : 'Registro del Alumno')}
            </h2>
            <p className="text-xs text-on-surface-variant font-medium mt-1">
              {readOnly ? `Visualizando datos de ${initialData.name}` : (mode === 'edit' ? `Actualizando datos de ${initialData.name}` : 'Inscripción para el Ciclo Escolar 2026-2025')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-surface-high rounded-full transition-colors text-on-surface-variant hover:text-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Stepper */}
        <div className="px-6 py-8 border-b border-outline-variant flex justify-between relative bg-surface-low/10">
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-outline-variant/30 -translate-y-1/2 mx-12 z-0" />
          {steps.map((step) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;

            return (
              <div key={step.id} className="relative z-10 flex flex-col items-center gap-2">
                <div className={cn(
                  "h-10 w-10 flex items-center justify-center rounded-full transition-all duration-300 border-2",
                  isActive && "bg-primary border-primary text-on-primary scale-110 shadow-lg",
                  isCompleted && "bg-secondary border-secondary text-on-primary",
                  !isActive && !isCompleted && "bg-surface-container-lowest border-outline-variant text-on-surface-variant"
                )}>
                  {isCompleted ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                </div>
                <span className={cn(
                  "text-[10px] font-bold uppercase tracking-widest text-center max-w-[80px]",
                  isActive ? "text-primary opacity-100" : "text-on-surface-variant opacity-60"
                )}>
                  {step.title}
                </span>
              </div>
            );
          })}
        </div>

        {/* Form Body */}
        <div className="flex-grow overflow-y-auto p-10 custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-8"
            >
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Nombre(s)</label>
                      <input
                        type="text"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleChange}
                        disabled={readOnly}
                        placeholder="e.g. Maria"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all hover:bg-surface-high disabled:opacity-70"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Apellidos</label>
                      <input
                        type="text"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleChange}
                        disabled={readOnly}
                        placeholder="e.g. Perez"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all hover:bg-surface-high disabled:opacity-70"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Correo Electrónico</label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        disabled={readOnly}
                        placeholder="ejemplo@correo.com"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all hover:bg-surface-high disabled:opacity-70"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Teléfono del Alumno</label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        disabled={readOnly}
                        placeholder="+52 XXX XXX XXXX"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all hover:bg-surface-high disabled:opacity-70"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {!!initialData && (
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Estado del Alumno</label>
                        <select
                          name="status"
                          value={formData.status}
                          onChange={handleChange}
                          disabled={readOnly}
                          className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary disabled:opacity-70 font-bold text-primary"
                        >
                          <option value="NUEVO">Nuevo</option>
                          <option value="ACTIVO">Activo</option>
                          <option value="INACTIVO">Inactivo</option>
                        </select>
                      </div>
                    )}
                    <div className={cn("space-y-2", !initialData && "col-span-2")}>
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Fecha de Nacimiento</label>
                      <div className="relative">
                        <input
                          type="date"
                          name="dateOfBirth"
                          value={formData.dateOfBirth}
                          onChange={handleChange}
                          disabled={readOnly}
                          className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all hover:bg-surface-high disabled:opacity-70"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Nacionalidad</label>
                      <select
                        name="nationality"
                        value={formData.nationality}
                        onChange={handleChange}
                        disabled={readOnly}
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all"
                      >
                        <option>Mexicano</option>
                        <option>Español</option>
                        <option>Estadounidense</option>
                        <option>Otro</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Dirección</label>
                    <textarea
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      disabled={readOnly}
                      className="w-full h-32 bg-surface-low border border-outline-variant rounded-lg p-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all resize-none disabled:opacity-70"
                      placeholder="Calle, Ciudad, Código Postal"
                    />
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-6">
                  <div className="relative group">
                    <input
                      type="file"
                      onChange={(e) => setReportCard(e.target.files?.[0] || null)}
                      className="hidden"
                      id="report-card-upload"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    />
                    <label
                      htmlFor={readOnly ? undefined : "report-card-upload"}
                      className={cn(
                        "bg-primary/5 p-6 rounded-xl border border-dashed border-primary/30 flex gap-4 transition-all",
                        !readOnly ? "cursor-pointer hover:bg-primary/10 hover:border-primary" : "opacity-80"
                      )}
                    >
                      <div className="p-3 bg-primary text-on-primary rounded-lg h-fit group-hover:scale-110 transition-transform">
                        <CloudUpload className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-primary">
                          {reportCard ? reportCard.name : (initialData?.report_card_url ? 'Cambiar Boleta' : 'Subir Boletas Anteriores')}
                        </p>
                        <p className="text-[10px] text-on-surface-variant mt-1 font-medium">Formatos soportados: PDF, JPEG, Word (Máx 10MB)</p>
                        {initialData?.report_card_url && (
                          <div className="mt-2 flex gap-2">
                            <p className="text-[10px] text-secondary font-bold">Archivo ya cargado ✓</p>
                            <a
                              href={`http://localhost:3001${initialData.report_card_url}`}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-[10px] text-primary underline font-bold"
                            >
                              Ver archivo actual
                            </a>
                          </div>
                        )}
                      </div>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block block">Nivel al que Aplica</label>
                      <select
                        name="level"
                        value={formData.level}
                        onChange={handleChange}
                        disabled={readOnly}
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary disabled:opacity-70"
                      >
                        <option value="Preescolar">Preescolar</option>
                        <option value="Primaria">Primaria</option>
                        <option value="Secundaria">Secundaria</option>
                        <option value="Preparatoria">Preparatoria</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block block">Grado al que Aplica</label>
                      <select
                        name="grade"
                        value={formData.grade}
                        onChange={handleChange}
                        disabled={readOnly}
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary disabled:opacity-70"
                      >
                        {formData.level === 'Preescolar' && ['1º Kínder', '2º Kínder', '3º Kínder'].map(g => <option key={g} value={g}>{g}</option>)}
                        {formData.level === 'Primaria' && ['1º Grado', '2º Grado', '3º Grado', '4º Grado', '5º Grado', '6º Grado'].map(g => <option key={g} value={g}>{g}</option>)}
                        {formData.level === 'Secundaria' && ['1º Grado', '2º Grado', '3º Grado'].map(g => <option key={g} value={g}>{g}</option>)}
                        {formData.level === 'Preparatoria' && ['1º Semestre', '2º Semestre', '3º Semestre', '4º Semestre', '5º Semestre', '6º Semestre'].map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block block">Última Escuela que Asistió</label>
                      <input
                        type="text"
                        name="previousSchool"
                        value={formData.previousSchool}
                        onChange={handleChange}
                        disabled={readOnly}
                        placeholder="Nombre de la Escuela"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary disabled:opacity-70"
                      />
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-6">
                  <div className="bg-error-container/10 p-6 rounded-xl border border-error/20 flex gap-4">
                    <div className="p-3 bg-error text-on-primary rounded-lg h-fit">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-primary text-sm">Registros Médicos Vitales</h4>
                      <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">Por favor, mencione cualquier alergia, condición crónica o medicamento que el alumno requiera durante el horario escolar.</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Condiciones / Alergias</label>
                    <textarea
                      name="medicalConditions"
                      value={formData.medicalConditions}
                      onChange={handleChange}
                      disabled={readOnly}
                      className="w-full h-48 bg-surface-low border border-outline-variant rounded-lg p-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all resize-none disabled:opacity-70"
                      placeholder="ej. Alergia al cacahuate, Asma..."
                    />
                  </div>
                  <div
                    onClick={() => !readOnly && setFormData(prev => ({ ...prev, vaccineComplete: !prev.vaccineComplete }))}
                    className={cn(
                      "flex items-center gap-3 p-4 bg-surface-high rounded-lg transition-colors group",
                      !readOnly && "cursor-pointer hover:bg-primary/5"
                    )}
                  >
                    <div className={cn(
                      "h-5 w-5 border-2 rounded flex items-center justify-center transition-colors",
                      formData.vaccineComplete ? "bg-primary border-primary" : "border-primary"
                    )}>
                      {formData.vaccineComplete && <CheckCircle2 className="h-3 w-3 text-on-primary" />}
                    </div>
                    <span className="text-xs font-semibold text-primary">El alumno cuenta con su esquema de vacunación completo</span>
                  </div>
                </div>
              )}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Nombre(s) del Tutor Principal</label>
                      <input
                        type="text"
                        name="guardianFirstName"
                        value={formData.guardianFirstName}
                        onChange={handleChange}
                        disabled={readOnly}
                        placeholder="Nombre(s)"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary disabled:opacity-70"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Apellidos del Tutor Principal</label>
                      <input
                        type="text"
                        name="guardianLastName"
                        value={formData.guardianLastName}
                        onChange={handleChange}
                        disabled={readOnly}
                        placeholder="Apellidos"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary disabled:opacity-70"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Parentesco</label>
                      <select
                        name="guardianRelationship"
                        value={formData.guardianRelationship}
                        onChange={handleChange}
                        disabled={readOnly}
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary disabled:opacity-70"
                      >
                        <option>Padre</option>
                        <option>Madre</option>
                        <option>Tutor Legal</option>
                        <option>Otro</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Teléfono de Emergencia</label>
                      <input
                        type="tel"
                        name="guardianPhone"
                        value={formData.guardianPhone}
                        onChange={handleChange}
                        disabled={readOnly}
                        placeholder="+52 XXX XXX XXXX"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary disabled:opacity-70"
                      />
                    </div>
                  </div>
                  <div className="space-y-6 pt-6 border-t border-outline-variant">
                    <h4 className="text-xs font-black uppercase tracking-widest text-primary flex items-center gap-2">
                      <School className="h-4 w-4" />
                      Consentimiento Legal
                    </h4>
                    <p className="text-[10px] text-on-surface-variant leading-relaxed">Al enviar este formulario, certificas que toda la información proporcionada es verídica y aceptas las políticas de tratamiento de datos de la institución para fines académicos.</p>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-outline-variant flex justify-between items-center bg-surface-low/50">
          <button
            onClick={handlePrev}
            disabled={currentStep === 1}
            className={cn(
              "flex items-center gap-2 px-6 py-3 rounded-lg transition-all text-sm font-bold",
              currentStep === 1 ? "opacity-0 cursor-default" : "hover:bg-surface-high text-on-surface-variant"
            )}
          >
            <ChevronLeft className="h-4 w-4" />
            Paso Anterior
          </button>

          <button
            onClick={() => {
              if (readOnly && currentStep === 4) {
                onClose();
              } else {
                handleNext();
              }
            }}
            disabled={isSubmitting}
            className="flex items-center gap-2 px-6 py-2.5 bg-primary text-on-primary rounded-xl text-sm font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
          >
            {readOnly ? (currentStep === 4 ? 'Cerrar' : 'Siguiente') : (isSubmitting ? 'Guardando...' : (currentStep === 4 ? (mode === 'edit' ? 'Actualizar' : 'Finalizar') : 'Siguiente'))}
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
