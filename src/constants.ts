import { 
  LayoutDashboard, 
  FileSpreadsheet, 
  CalendarCheck2, 
  Database, 
  CreditCard, 
  MessageSquare 
} from 'lucide-react';

export type ViewType = 'dashboard' | 'grading' | 'attendance' | 'database' | 'finance' | 'communication' | 'registration';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Panel de Control', icon: LayoutDashboard },
  { id: 'grading', label: 'Calificaciones', icon: FileSpreadsheet },
  { id: 'attendance', label: 'Asistencia', icon: CalendarCheck2 },
  { id: 'database', label: 'Base de Datos', icon: Database },
  { id: 'finance', label: 'Finanzas', icon: CreditCard },
  { id: 'communication', label: 'Comunicación', icon: MessageSquare },
] as const;
