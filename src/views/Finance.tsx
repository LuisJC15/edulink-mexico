import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Clock,
  AlertCircle,
  Download,
  Search,
  TrendingUp,
  ReceiptText,
  Calendar,
  X,
  CreditCard,
  Building,
  Coins,
  CheckCircle2
} from 'lucide-react';
import { cn } from '../lib/utils';
import * as XLSX from 'xlsx';

export default function Finance() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>({
    metrics: { totalPaid: 0, totalPending: 0, overdueCount: 0 },
    records: []
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState('TRANSFERENCIA');
  const [reference, setReference] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const fetchFinances = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/finances');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Error al obtener datos financieros:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinances();
  }, []);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(val);
  };

  const handleOpenPaymentModal = (record: any) => {
    setSelectedRecord(record);
    const unpaid = record.payments.filter((p: any) => p.status !== 'PAGADO');
    if (unpaid.length > 0) {
      setSelectedPayment(unpaid[0]); // Default to the oldest unpaid payment
    } else {
      setSelectedPayment(null);
    }
    setPaymentMethod('TRANSFERENCIA');
    setReference('');
    setSuccessMessage('');
  };

  const handleRegisterPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayment) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('http://localhost:3001/api/finances/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: selectedPayment.id,
          paymentMethod,
          reference
        })
      });

      if (res.ok) {
        setSuccessMessage('¡Pago registrado con éxito!');
        setTimeout(() => {
          setSelectedRecord(null);
          fetchFinances();
        }, 1500);
      } else {
        alert('Error al registrar el pago');
      }
    } catch (err) {
      console.error(err);
      alert('Error en el servidor al procesar el pago');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportExcel = () => {
    const exportData = data.records.map((r: any) => {
      const unpaid = r.payments.filter((p: any) => p.status !== 'PAGADO');
      const nextPayment = unpaid[0] || null;
      let status = 'PAGADO';
      if (r.payments.some((p: any) => p.status === 'VENCIDO')) status = 'VENCIDO';
      else if (r.payments.some((p: any) => p.status === 'PENDIENTE')) status = 'PENDIENTE';

      return {
        'ID Alumno': r.id,
        'Nombre Alumno': r.name,
        'Nivel Académico': r.level,
        'Grado': r.grade,
        'Monto Pendiente Total': unpaid.reduce((sum: number, p: any) => sum + p.amount, 0),
        'Siguiente Concepto': nextPayment ? (nextPayment.concept === 'INSCRIPCION' ? 'Inscripción' : `Colegiatura ${nextPayment.month}`) : 'N/A',
        'Fecha de Vencimiento': nextPayment ? nextPayment.due_date : 'Al día',
        'Estado General': status
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Finanzas');
    XLSX.writeFile(workbook, `Reporte_Finanzas_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const filteredRecords = data.records.filter((r: any) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-primary">Gestión Financiera</h2>
          <p className="text-sm text-on-surface-variant font-medium mt-1">Resumen de colegiaturas, inscripciones y cuentas de alumnos activos.</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-secondary/10 rounded-lg text-secondary">
              <DollarSign className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-bold text-secondary flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              +12%
            </span>
          </div>
          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Ingresos Totales</p>
          <p className="text-2xl font-black text-primary">
            {loading ? '...' : formatCurrency(data.metrics.totalPaid)}
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Total Pendiente</p>
          <p className="text-2xl font-black text-primary">
            {loading ? '...' : formatCurrency(data.metrics.totalPending)}
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-error/10 rounded-lg text-error">
              <AlertCircle className="h-5 w-5" />
            </div>
          </div>
          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Mensualidades Vencidas</p>
          <p className="text-2xl font-black text-error">
            {loading ? '...' : data.metrics.overdueCount}
          </p>
        </div>

        <div className="bg-primary text-on-primary rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <ReceiptText className="h-6 w-6 opacity-60" />
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">Ciclo Activo</span>
              <span className="text-xs font-bold">Ciclo Escolar 2026</span>
            </div>
          </div>
          <button 
            onClick={handleExportExcel} 
            className="w-full mt-4 py-2 bg-on-primary text-primary text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-secondary-container transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="h-3 w-3" /> Exportar Reporte
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-outline-variant flex flex-col md:flex-row items-center justify-between gap-4 bg-surface-low/30">
          <h3 className="font-bold text-primary">Resumen de Cobros de Colegiaturas (Alumnos Activos)</h3>
          <div className="flex gap-2 w-full md:w-auto">
            <div className="relative flex-grow min-w-[240px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant" />
              <input
                type="text"
                placeholder="Buscar por nombre o ID de alumno..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-surface-low border border-outline-variant rounded-lg text-sm outline-none focus:ring-1 focus:ring-primary h-10"
              />
            </div>
            <button 
              onClick={handleExportExcel} 
              className="p-2 border border-outline-variant rounded-lg bg-surface-low text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
              title="Descargar Excel"
            >
              <Download className="h-5 w-5" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-surface-low/50 text-[10px] text-on-surface-variant uppercase tracking-widest border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-4">ID / Alumno</th>
                  <th className="px-6 py-4">Grado Académico</th>
                  <th className="px-6 py-4">Monto Pendiente</th>
                  <th className="px-6 py-4">Siguiente Vencimiento</th>
                  <th className="px-6 py-4">Estado de Pago</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-on-surface-variant text-sm font-medium">
                      No se encontraron alumnos activos con registros de pago.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((record: any) => {
                    const unpaid = record.payments.filter((p: any) => p.status !== 'PAGADO');
                    const nextPayment = unpaid[0] || null;
                    const totalPendingAmount = unpaid.reduce((sum: number, p: any) => sum + p.amount, 0);
                    
                    let status = 'PAGADO';
                    if (record.payments.some((p: any) => p.status === 'VENCIDO')) {
                      status = 'VENCIDO';
                    } else if (record.payments.some((p: any) => p.status === 'PENDIENTE')) {
                      status = 'PENDIENTE';
                    }

                    return (
                      <tr key={record.id} className="hover:bg-primary/[0.01] transition-colors group h-16">
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-primary">{record.name}</span>
                            <span className="text-[10px] font-mono text-on-surface-variant">{record.id}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
                            {record.level} - {record.grade}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono font-bold text-primary">
                          {formatCurrency(totalPendingAmount)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3 w-3 text-on-surface-variant" />
                            <span className="text-xs font-medium text-on-surface-variant">
                              {nextPayment ? `${nextPayment.concept === 'INSCRIPCION' ? 'Inscripción' : nextPayment.month} (${nextPayment.due_date})` : 'Al día'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                            status === 'PAGADO' && "bg-secondary/10 text-secondary border-secondary/20",
                            status === 'VENCIDO' && "bg-error/10 text-error border-error/20",
                            status === 'PENDIENTE' && "bg-surface-highest text-primary border-outline-variant"
                          )}>
                            <div className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              status === 'PAGADO' && "bg-secondary",
                              status === 'VENCIDO' && "bg-error",
                              status === 'PENDIENTE' && "bg-primary/50"
                            )} />
                            {status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {unpaid.length > 0 ? (
                            <button 
                              onClick={() => handleOpenPaymentModal(record)}
                              className="px-3 py-1.5 bg-primary text-on-primary text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-primary-hover shadow-sm transition-colors cursor-pointer"
                            >
                              Registrar Pago
                            </button>
                          ) : (
                            <span className="text-[10px] font-black text-secondary uppercase tracking-widest flex items-center justify-end gap-1">
                              <CheckCircle2 className="h-4 w-4" /> Sin Adeudos
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment Registration Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-primary/20 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl w-full max-w-md overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-low/30">
              <div>
                <h3 className="font-bold text-primary text-lg">Registrar Cobro</h3>
                <p className="text-xs text-on-surface-variant font-medium mt-1">Registrar pago de colegiatura o inscripción</p>
              </div>
              <button 
                onClick={() => setSelectedRecord(null)}
                className="p-1 text-on-surface-variant hover:text-primary rounded-lg transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Content */}
            {successMessage ? (
              <div className="p-8 flex flex-col items-center justify-center text-center space-y-4">
                <div className="h-16 w-16 bg-secondary/10 rounded-full flex items-center justify-center text-secondary">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <h4 className="text-lg font-bold text-primary">{successMessage}</h4>
                <p className="text-xs text-on-surface-variant font-medium">Actualizando registros financieros del alumno...</p>
              </div>
            ) : (
              <form onSubmit={handleRegisterPayment} className="p-6 space-y-5">
                {/* Student Summary */}
                <div className="bg-surface-low/50 border border-outline-variant rounded-xl p-4 flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-primary text-sm">{selectedRecord.name}</h4>
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mt-0.5">{selectedRecord.level} - {selectedRecord.grade}</p>
                  </div>
                  <span className="text-[10px] font-mono text-on-surface-variant bg-surface-low border border-outline-variant px-2 py-1 rounded">
                    {selectedRecord.id}
                  </span>
                </div>

                {/* Concept / Month Selection */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-primary uppercase tracking-widest block">Concepto a Pagar</label>
                  <select
                    value={selectedPayment ? selectedPayment.id : ''}
                    onChange={(e) => {
                      const id = parseInt(e.target.value);
                      const unpaid = selectedRecord.payments.filter((p: any) => p.status !== 'PAGADO');
                      const found = unpaid.find((p: any) => p.id === id);
                      setSelectedPayment(found || null);
                    }}
                    className="w-full p-3 bg-surface-low border border-outline-variant rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary h-12 font-medium text-primary"
                  >
                    {selectedRecord.payments
                      .filter((p: any) => p.status !== 'PAGADO')
                      .map((p: any) => (
                        <option key={p.id} value={p.id}>
                          {p.concept === 'INSCRIPCION' ? 'Inscripción Ciclo 2026' : `Colegiatura ${p.month}`} — {formatCurrency(p.amount)} {p.status === 'VENCIDO' ? '(VENCIDO)' : ''}
                        </option>
                      ))
                    }
                  </select>
                </div>

                {/* Amount Display */}
                {selectedPayment && (
                  <div className="bg-primary/5 rounded-xl p-4 flex justify-between items-center border border-primary/10">
                    <span className="text-xs font-bold text-primary">Monto a Liquidar:</span>
                    <span className="text-xl font-black text-primary">{formatCurrency(selectedPayment.amount)}</span>
                  </div>
                )}

                {/* Payment Method Cards */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-primary uppercase tracking-widest block">Método de Pago</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'TRANSFERENCIA', label: 'Transf.', icon: Building },
                      { id: 'TARJETA', label: 'Tarjeta', icon: CreditCard },
                      { id: 'EFECTIVO', label: 'Efectivo', icon: Coins }
                    ].map((method) => {
                      const Icon = method.icon;
                      const active = paymentMethod === method.id;
                      return (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() => setPaymentMethod(method.id)}
                          className={cn(
                            "flex flex-col items-center justify-center p-3 rounded-xl border transition-all cursor-pointer space-y-1.5",
                            active 
                              ? "bg-primary border-primary text-on-primary shadow-md scale-105" 
                              : "bg-surface-low border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary/50"
                          )}
                        >
                          <Icon className="h-5 w-5" />
                          <span className="text-[10px] font-black uppercase tracking-wider">{method.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Reference Input */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-primary uppercase tracking-widest block">Referencia / Folio (Opcional)</label>
                  <input
                    type="text"
                    placeholder="Ej. REF-987654"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="w-full px-4 py-3 bg-surface-low border border-outline-variant rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary h-12"
                  />
                </div>

                {/* Submit Action */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting || !selectedPayment}
                    className="w-full py-3.5 bg-primary text-on-primary text-xs font-black uppercase tracking-widest rounded-xl hover:bg-primary-hover shadow-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-on-primary"></div>
                    ) : (
                      'Registrar Cobro Completo'
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
