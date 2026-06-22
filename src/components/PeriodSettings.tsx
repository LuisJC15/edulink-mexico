import React, { useState, useEffect } from 'react';
import { X, Calendar, Save, Loader2, Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';

interface Period {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
}

export default function PeriodSettings({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchPeriods();
    }
  }, [isOpen]);

  const fetchPeriods = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/periods');
      const data = await response.json();
      if (data.length === 0) {
        // Default periods if none exist
        setPeriods([
          { id: 'Q1', name: 'Primer Trimestre (Q1)', start_date: '2026-01-01', end_date: '2026-03-31' },
          { id: 'Q2', name: 'Segundo Trimestre (Q2)', start_date: '2026-04-01', end_date: '2026-06-30' },
          { id: 'Q3', name: 'Tercer Trimestre (Q3)', start_date: '2026-09-01', end_date: '2026-12-20' },
        ]);
      } else {
        setPeriods(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      for (const period of periods) {
        await fetch('http://localhost:3001/api/periods', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(period),
        });
      }
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const updatePeriod = (id: string, field: keyof Period, value: string) => {
    setPeriods(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-primary/20 backdrop-blur-md"
      />
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 30 }}
        className="relative bg-white/95 backdrop-blur-xl w-full max-w-2xl rounded-[2.5rem] shadow-[0_25px_50px_-12px_rgba(var(--primary-rgb),0.25)] overflow-hidden border border-white/20"
      >
        <div className="p-8 border-b border-outline-variant/30 flex justify-between items-center bg-gradient-to-br from-primary/10 via-transparent to-secondary/5">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="p-2.5 bg-primary rounded-2xl shadow-lg shadow-primary/30">
                <Calendar className="h-6 w-6 text-on-primary" />
              </div>
              <h2 className="text-2xl font-black text-primary tracking-tight">Ciclo Escolar</h2>
            </div>
            <p className="text-sm text-on-surface-variant font-bold ml-12 opacity-80 uppercase tracking-widest text-[10px]">Configuración de periodos académicos</p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-error/10 hover:text-error rounded-2xl transition-all duration-300 group">
            <X className="h-6 w-6 text-on-surface-variant group-hover:rotate-90 transition-transform" />
          </button>
        </div>

        <div className="p-8 space-y-6 max-h-[65vh] overflow-y-auto custom-scrollbar">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <Loader2 className="h-10 w-10 text-primary animate-spin" />
              <p className="text-sm font-black text-primary animate-pulse uppercase tracking-widest">Cargando cronograma...</p>
            </div>
          ) : (
            <div className="grid gap-6">
              {periods.map((period, index) => (
                <motion.div 
                  key={period.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="group p-6 bg-surface-low/50 hover:bg-white border border-outline-variant/50 hover:border-primary/30 rounded-[2rem] space-y-5 shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all duration-500"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "h-10 w-10 rounded-xl flex items-center justify-center font-black text-sm shadow-sm",
                        period.id === 'Q1' ? "bg-primary text-on-primary shadow-primary/20" :
                        period.id === 'Q2' ? "bg-secondary text-on-primary shadow-secondary/20" :
                        "bg-tertiary text-on-primary shadow-tertiary/20"
                      )}>
                        {period.id}
                      </div>
                      <input 
                        type="text" 
                        value={period.name}
                        onChange={(e) => updatePeriod(period.id, 'name', e.target.value)}
                        className="bg-transparent border-none text-lg font-black text-primary focus:ring-0 w-full placeholder:opacity-30"
                        placeholder="Nombre del periodo"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/60 ml-2 block">Fecha Apertura</label>
                      <div className="relative group/input">
                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary opacity-40 group-hover/input:opacity-100 transition-opacity" />
                        <input 
                          type="date" 
                          value={period.start_date}
                          onChange={(e) => updatePeriod(period.id, 'start_date', e.target.value)}
                          className="w-full pl-12 pr-4 py-3 bg-white/50 border border-outline-variant/50 rounded-2xl text-sm font-bold text-primary focus:border-primary focus:bg-white focus:shadow-inner outline-none transition-all"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/60 ml-2 block">Cierre de Ciclo</label>
                      <div className="relative group/input">
                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-error opacity-40 group-hover/input:opacity-100 transition-opacity" />
                        <input 
                          type="date" 
                          value={period.end_date}
                          onChange={(e) => updatePeriod(period.id, 'end_date', e.target.value)}
                          className="w-full pl-12 pr-4 py-3 bg-white/50 border border-outline-variant/50 rounded-2xl text-sm font-bold text-primary focus:border-primary focus:bg-white focus:shadow-inner outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="p-8 bg-surface-low/80 backdrop-blur-sm border-t border-outline-variant/30 flex flex-col sm:flex-row justify-end gap-4">
          <button 
            onClick={onClose}
            className="px-8 py-3.5 text-sm font-black text-on-surface-variant hover:text-error hover:bg-error/5 rounded-2xl transition-all uppercase tracking-widest text-[11px]"
          >
            Descartar Cambios
          </button>
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center justify-center gap-3 px-10 py-3.5 bg-primary text-on-primary rounded-[1.25rem] text-sm font-black hover:opacity-95 active:scale-95 transition-all shadow-[0_15px_30px_-5px_rgba(var(--primary-rgb),0.3)] disabled:opacity-50 uppercase tracking-widest text-[11px]"
          >
            {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
            Confirmar Cronograma
          </button>
        </div>
      </motion.div>
    </div>
  );
}
