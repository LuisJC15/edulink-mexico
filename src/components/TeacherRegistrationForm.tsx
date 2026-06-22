import React, { useState } from 'react';
import { 
  X, 
  ChevronRight, 
  ChevronLeft, 
  User, 
  Briefcase, 
  FileText, 
  Mail, 
  CheckCircle2,
  Upload,
  Calendar,
  School,
  ClipboardList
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
  { id: 2, title: 'Experiencia Académica', icon: Briefcase },
  { id: 3, title: 'Documentación', icon: FileText },
  { id: 4, title: 'Contacto y Legal', icon: Mail },
];

export default function TeacherRegistrationForm({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    specialty: 'Matemáticas',
    degree: 'Licenciatura',
    experienceYears: '',
    curp: '',
    rfc: '',
    address: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleNext = async () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    } else {
      // Form submission logic
      try {
        const response = await fetch('http://localhost:3001/api/teachers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
          alert('Docente registrado correctamente. Su contraseña de acceso inicial es: ' + data.id);
          onClose();
          window.location.reload();
        } else {
          alert(data.error || 'Error al registrar docente');
        }
      } catch (err) {
        console.error(err);
        alert('Error de conexión con el servidor');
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
            <h2 className="text-xl font-bold text-primary">Registro de Docente</h2>
            <p className="text-xs text-on-surface-variant font-medium mt-1">Alta de personal académico - Ciclo 2026-2025</p>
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
                        placeholder="e.g. Alejandro"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all hover:bg-surface-high"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Apellidos</label>
                      <input 
                        type="text" 
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleChange}
                        placeholder="e.g. Gomez"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all hover:bg-surface-high"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">CURP</label>
                      <input 
                        type="text" 
                        name="curp"
                        value={formData.curp}
                        onChange={handleChange}
                        placeholder="XXXX000000XXXXXX00"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">RFC</label>
                      <input 
                        type="text" 
                        name="rfc"
                        value={formData.rfc}
                        onChange={handleChange}
                        placeholder="XXXX000000XXX"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Dirección Particular</label>
                    <textarea 
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      className="w-full h-32 bg-surface-low border border-outline-variant rounded-lg p-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all resize-none"
                      placeholder="Calle, Número, Colonia, CP"
                    />
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Especialidad / Asignatura</label>
                      <select 
                        name="specialty"
                        value={formData.specialty}
                        onChange={handleChange}
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary"
                      >
                        <option>Matemáticas</option>
                        <option>Español / Literatura</option>
                        <option>Ciencias (Física/Química/Bio)</option>
                        <option>Historia / Geografía</option>
                        <option>Inglés</option>
                        <option>Artes / Educación Física</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Último Grado Académico</label>
                      <select 
                        name="degree"
                        value={formData.degree}
                        onChange={handleChange}
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary"
                      >
                        <option>Licenciatura</option>
                        <option>Maestría</option>
                        <option>Doctorado</option>
                        <option>Especialidad</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Resumen de Experiencia</label>
                    <textarea 
                      name="experienceYears"
                      value={formData.experienceYears}
                      onChange={handleChange}
                      className="w-full h-48 bg-surface-low border border-outline-variant rounded-lg p-4 text-sm focus:ring-1 focus:ring-primary outline-none transition-all resize-none"
                      placeholder="Describe brevemente la trayectoria profesional..."
                    />
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-6">
                  <div className="p-8 border-2 border-dashed border-outline-variant rounded-xl flex flex-col items-center justify-center gap-4 hover:border-primary transition-colors bg-surface-low/30 cursor-pointer">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Upload className="h-6 w-6" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold text-primary">Subir Título o Cédula Profesional</p>
                      <p className="text-[10px] text-on-surface-variant mt-1 font-medium">Formatos soportados: PDF, JPG (Máx 15MB)</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="p-4 border border-outline-variant rounded-xl bg-surface-low flex items-center gap-4">
                        <div className="h-8 w-8 bg-secondary/10 text-secondary rounded flex items-center justify-center">
                           <ClipboardList className="h-4 w-4" />
                        </div>
                        <div className="flex-grow">
                           <p className="text-[10px] font-black text-primary uppercase">CV Actualizado</p>
                           <p className="text-[9px] text-on-surface-variant font-bold">Pendiente de subir</p>
                        </div>
                        <button className="text-[10px] font-bold text-primary hover:underline">Subir</button>
                     </div>
                     <div className="p-4 border border-outline-variant rounded-xl bg-surface-low flex items-center gap-4">
                        <div className="h-8 w-8 bg-secondary/10 text-secondary rounded flex items-center justify-center">
                           <FileText className="h-4 w-4" />
                        </div>
                        <div className="flex-grow">
                           <p className="text-[10px] font-black text-primary uppercase">Identificación</p>
                           <p className="text-[9px] text-on-surface-variant font-bold">INE / Pasaporte</p>
                        </div>
                        <button className="text-[10px] font-bold text-primary hover:underline">Subir</button>
                     </div>
                  </div>
                </div>
              )}

              {currentStep === 4 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Correo Institucional</label>
                      <input 
                        type="email" 
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="nombre.apellido@edulink.mx"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mb-1 ml-1 block">Teléfono de Contacto</label>
                      <input 
                        type="tel" 
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="+52 XXX XXX XXXX"
                        className="w-full h-12 bg-surface-low border border-outline-variant rounded-lg px-4 text-sm focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>
                  <div className="space-y-6 pt-6 border-t border-outline-variant">
                    <h4 className="text-xs font-black uppercase tracking-widest text-primary flex items-center gap-2">
                      <School className="h-4 w-4" />
                      Acuerdo de Confidencialidad
                    </h4>
                    <p className="text-[10px] text-on-surface-variant leading-relaxed">Al registrar al docente, éste acepta cumplir con el código de ética institucional y el manejo responsable de la información de los alumnos según la Ley Federal de Protección de Datos Personales.</p>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-surface-high rounded-lg cursor-pointer hover:bg-primary/5 transition-colors group">
                    <div className="h-5 w-5 border-2 border-primary rounded flex items-center justify-center group-hover:bg-primary transition-colors">
                      <CheckCircle2 className="h-3 w-3 text-on-primary" />
                    </div>
                    <span className="text-xs font-semibold text-primary">Confirmo que la documentación ha sido validada físicamente</span>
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
            onClick={handleNext}
            className="flex items-center gap-2 px-10 py-3 bg-primary text-on-primary rounded-lg hover:opacity-90 transition-all text-sm font-bold shadow-lg"
          >
            {currentStep === steps.length ? 'Finalizar Registro' : 'Continuar'}
            {currentStep !== steps.length && <ChevronRight className="h-4 w-4" />}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
