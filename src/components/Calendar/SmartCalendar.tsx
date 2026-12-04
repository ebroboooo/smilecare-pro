import { demoTodayDate } from '../../config/demoDate';
import { localeTag } from '../../utils/locale';
import { DEFAULT_CURRENCY } from '../../config/currency';
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { translations } from '../../utils/translations';
import { db } from '../../db';
import { CLINIC_ID, type Reservation, type ReservationStatus, type PaymentStatus } from '../../types';
import { EnterpriseNotificationHub } from '../../utils/adapters';
import { DEMO_MODE } from '../../db';
import { ClinicClosures } from './ClinicClosures';
import { statusText, formatMoney , localName } from '../../utils/locale';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Copy, 
  Trash2, 
  AlertCircle
} from 'lucide-react';

const WEEKDAY_KEYS = ['daySun', 'dayMon', 'dayTue', 'dayWed', 'dayThu', 'dayFri', 'daySat'] as const;
const MONTH_HEADER_KEYS = ['daySun', 'dayMon', 'dayTue', 'dayWed', 'dayThu', 'dayFri', 'daySat'] as const;
const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'NoShow'] as const;

function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export const SmartCalendar: React.FC = () => {
  const { 
    reservations, 
    customers, 
    services, 
    employees, 
    branches, 
    settings, 
    selectedBranchId,
    refreshData,
    dispatchAuditLog,
    waitlist
  } = useApp();

  const lang = settings?.language || 'en';
  const t = translations[lang];

  // Calendar State
  const [currentView, setCurrentView] = useState<'Day' | 'Week' | 'Month'>('Week');
  const [currentDate, setCurrentDate] = useState<Date>(demoTodayDate());
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);
  
  // Form State for Reservation Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    id: '',
    customerId: '',
    serviceId: '',
    employeeId: '',
    branchId: '',
    date: localDateKey(new Date()),
    time: '09:00',
    duration: 30,
    notes: '',
    status: 'Pending' as ReservationStatus,
    paymentStatus: 'Unpaid' as PaymentStatus,
    paymentMethod: 'Cash' as 'Cash' | 'Card',
    paymentAmount: 0
  });

  const [conflictWarning, setConflictWarning] = useState<string | null>(null);

  // Filters
  const [employeeFilter, setEmployeeFilter] = useState<string>('all');

  const filteredReservations = reservations.filter(r => {
    const branchMatch = selectedBranchId === 'all' || r.branchId === selectedBranchId;
    const employeeMatch = employeeFilter === 'all' || r.employeeId === employeeFilter;
    return branchMatch && employeeMatch;
  });

  const handlePrev = () => {
    const newDate = new Date(currentDate);
    if (currentView === 'Day') newDate.setDate(newDate.getDate() - 1);
    else if (currentView === 'Week') newDate.setDate(newDate.getDate() - 7);
    else newDate.setMonth(newDate.getMonth() - 1);
    setCurrentDate(newDate);
  };

  const handleNext = () => {
    const newDate = new Date(currentDate);
    if (currentView === 'Day') newDate.setDate(newDate.getDate() + 1);
    else if (currentView === 'Week') newDate.setDate(newDate.getDate() + 7);
    else newDate.setMonth(newDate.getMonth() + 1);
    setCurrentDate(newDate);
  };

  const handleOpenCreateModal = (dateStr?: string, timeStr?: string) => {
    const defaultBranch = selectedBranchId === 'all' ? (branches[0]?.id || '') : selectedBranchId;
    setFormData({
      id: '',
      customerId: customers[0]?.id || '',
      serviceId: services[0]?.id || '',
      employeeId: employees[0]?.id || '',
      branchId: defaultBranch,
      date: dateStr || localDateKey(new Date()),
      time: timeStr || '09:00',
      duration: services[0]?.duration || 30,
      notes: '',
      status: 'Pending',
      paymentStatus: 'Unpaid',
      paymentMethod: 'Cash',
      paymentAmount: services[0]?.price || 0
    });
    setConflictWarning(null);
    setSelectedRes(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (res: Reservation) => {
    setFormData({
      id: res.id,
      customerId: res.customerId,
      serviceId: res.serviceId,
      employeeId: res.employeeId,
      branchId: res.branchId,
      date: res.date,
      time: res.time,
      duration: res.duration,
      notes: res.notes,
      status: res.status,
      paymentStatus: res.paymentStatus,
      paymentMethod: res.paymentDetails?.method || 'Cash',
      paymentAmount: res.paymentDetails?.amount || 0
    });
    setConflictWarning(null);
    setSelectedRes(res);
    setModalOpen(true);
  };

  // Check schedule conflict whenever dependencies modify
  const checkConflict = async (employeeId: string, date: string, time: string, duration: number, excludeId?: string) => {
    const branch = selectedBranchId === 'all' ? (branches[0]?.id || '') : selectedBranchId;
    const hasOverlap = await db.reservations.checkConflict(
      CLINIC_ID,
      branch,
      employeeId,
      date,
      time,
      duration,
      excludeId
    );
    if (hasOverlap) {
      const emp = employees.find(e => e.id === employeeId);
      const name = emp?.name || t.selectedStaff;
      setConflictWarning(t.scheduleConflict.replace('{name}', name));
    } else {
      setConflictWarning(null);
    }
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    // Auto adjust price if service changes
    if (name === 'serviceId') {
      const srv = services.find(s => s.id === value);
      setFormData(prev => {
        const next = { 
          ...prev, 
          serviceId: value, 
          duration: srv ? srv.duration : prev.duration,
          paymentAmount: srv ? srv.price : prev.paymentAmount
        };
        checkConflict(next.employeeId, next.date, next.time, next.duration, next.id);
        return next;
      });
    } else {
      setFormData(prev => {
        const next = { ...prev, [name]: value };
        if (['employeeId', 'date', 'time', 'duration'].includes(name)) {
          checkConflict(next.employeeId, next.date, next.time, Number(next.duration), next.id);
        }
        return next;
      });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const org = CLINIC_ID;
    const payload = {
      branchId: formData.branchId,
      customerId: formData.customerId,
      serviceId: formData.serviceId,
      employeeId: formData.employeeId,
      date: formData.date,
      time: formData.time,
      duration: Number(formData.duration),
      notes: formData.notes,
      status: formData.status,
      paymentStatus: formData.paymentStatus,
      paymentDetails: {
        method: formData.paymentMethod,
        amount: Number(formData.paymentAmount),
        paidAt: formData.paymentStatus === 'Paid' ? new Date().toISOString() : undefined
      }
    };

    try {
      if (formData.id) {
        // Edit Action
        await db.reservations.update(org, formData.id, payload);
        await dispatchAuditLog("Reservation Updated", `Modified appointment ID ${formData.id} for client.`);
      } else {
        // Create Action
        const newRes = await db.reservations.create(org, payload);
        await dispatchAuditLog("Reservation Created", `Scheduled new appointment ID ${newRes.id}.`);
        
        // Dispatch Notification Alert via Enterprise Notifications Hub
        const cust = customers.find(c => c.id === formData.customerId);
        const srv = services.find(s => s.id === formData.serviceId);
        const emp = employees.find(e => e.id === formData.employeeId);
        
        const customerName = cust?.fullName || t.fallbackClient;
        const serviceName = localName(srv?.name, lang) || t.fallbackService;
        await EnterpriseNotificationHub.dispatchBookingAlert(
          org,
          newRes,
          customerName,
          serviceName,
          emp?.name || t.fallbackDoctor,
          {
            title: t.bookingConfirmedTitle,
            message: `${customerName} — ${serviceName} — ${newRes.date} ${t.at} ${newRes.time}`,
          },
        );
      }
      setModalOpen(false);
      await refreshData();
    } catch (err) {
      setConflictWarning(err instanceof Error ? err.message : t.couldNotSaveAppointment);
    }
  };

  const handleDelete = async () => {
    if (!formData.id) return;
    if (window.confirm(t.confirmDeleteReservation)) {
      const org = CLINIC_ID;
      // Promote from waitlist if applicable
      const matchingWaitlist = waitlist.find(w => 
        w.status === 'Waiting' && w.date === formData.date && w.branchId === formData.branchId
      );

      await db.reservations.delete(org, formData.id);
      await dispatchAuditLog("Reservation Cancelled", `Removed appointment ID ${formData.id}.`);
      
      if (matchingWaitlist) {
        // Create alert for promotion
        const promoteName = customers.find(c => c.id === matchingWaitlist.customerId)?.fullName || t.fallbackClient;
        await db.notifications.create(org, {
          branchId: formData.branchId,
          title: t.waitlistPromotionTitle,
          message: t.waitlistPromotionMessage.replace('{date}', formData.date).replace('{name}', promoteName),
          read: false,
          type: "System"
        });
      }

      setModalOpen(false);
      await refreshData();
    }
  };

  const handleDuplicate = async () => {
    if (!selectedRes) return;
    const org = CLINIC_ID;
    const { id: _id, createdAt: _createdAt, orgId: _orgId, ...cleanPayload } = selectedRes;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    try {
    await db.reservations.create(org, {
      ...cleanPayload,
      date: localDateKey(tomorrow),
      status: 'Pending',
      paymentStatus: 'Unpaid',
      paymentDetails: {
        method: selectedRes.paymentDetails?.method || 'Cash',
        amount: selectedRes.paymentDetails?.amount || 0
      }
    });
    await dispatchAuditLog("Reservation Duplicated", `Duplicated reservation ${selectedRes.id} for tomorrow.`);
    setModalOpen(false);
    await refreshData();
    } catch (err) {
      setConflictWarning(err instanceof Error ? err.message : t.couldNotDuplicateAppointment);
    }
  };

  const getStatusColor = (status: ReservationStatus) => {
    switch (status) {
      case 'Pending': return 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300';
      case 'Confirmed': return 'bg-brand-500/20 border-brand-500/40 text-brand-700';
      case 'Completed': return 'bg-green-500/10 border-green-500/30 text-green-300';
      case 'Cancelled': return 'bg-red-500/10 border-red-500/30 text-red-300';
      case 'NoShow': return 'bg-slate-500/10 border-slate-500/30 text-slate-700';
    }
  };

  // Week Grid Generator
  const getWeekDates = (date: Date) => {
    const startOfWeek = new Date(date);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day; // week starts on Sunday
    startOfWeek.setDate(diff);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      return d;
    });
  };

  const weekDates = getWeekDates(currentDate);
  const workingHours = employees.flatMap((employee) => employee.schedule.filter((day) => day.isWorking));
  const firstHour = workingHours.length ? Math.min(...workingHours.map((day) => Number(day.start.split(':')[0]))) : 8;
  const lastHour = workingHours.length ? Math.max(...workingHours.map((day) => Number(day.end.split(':')[0]))) : 18;
  const hours = Array.from({ length: Math.max(1, lastHour - firstHour) }, (_, index) => `${String(firstHour + index).padStart(2, '0')}:00`);

  const renderAppointment = (res: Reservation) => {
    const cust = customers.find(c => c.id === res.customerId);
    const srv = services.find(s => s.id === res.serviceId);
    const emp = employees.find(e => e.id === res.employeeId);
    return (
      <div
        key={res.id}
        onClick={(e) => {
          e.stopPropagation();
          handleOpenEditModal(res);
        }}
        className={`p-2 rounded-xl border text-[10px] font-medium leading-normal cursor-pointer select-none transition-all hover:scale-[1.02] shadow-md ${getStatusColor(res.status)}`}
      >
        <div className="flex items-center justify-between font-bold">
          <span>{res.time}</span>
          <span className="opacity-80">({res.duration} {t.minutesShort})</span>
        </div>
        <p className="font-extrabold text-slate-900 truncate mt-1">{cust?.fullName || t.walkInClient}</p>
        <p className="opacity-90 truncate mt-0.5">{localName(srv?.name, lang)}</p>
        <div className="flex items-center gap-1 mt-1 opacity-70">
          <span className="h-1 w-1 rounded-full bg-current"></span>
          <span className="truncate">{emp?.name}</span>
        </div>
      </div>
    );
  };

  const monthCells = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const first = new Date(year, month, 1);
    const pad = first.getDay();
    const count = new Date(year, month + 1, 0).getDate();
    const cells: Array<Date | null> = Array.from({ length: pad }, () => null);
    for (let day = 1; day <= count; day += 1) cells.push(new Date(year, month, day));
    return cells;
  };

  return (
    <div className="space-y-6">
      
      {/* Calendar Header Control Row */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-50 border border-slate-200 p-4 rounded-2xl">
        <div className="flex items-center gap-3">
          <button 
            onClick={handlePrev}
            className="p-2 bg-slate-100/60 border border-slate-300/80 rounded-xl text-slate-700 hover:text-slate-900"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-bold text-slate-900 uppercase tracking-wider min-w-[120px] text-center">
            {currentView === 'Week' 
              ? `${weekDates[0].toLocaleDateString(localeTag(lang), {month:'short', day:'numeric'})} - ${weekDates[6].toLocaleDateString(localeTag(lang), {month:'short', day:'numeric', year:'numeric'})}`
              : currentDate.toLocaleDateString(localeTag(lang), {month: 'long', year: 'numeric'})
            }
          </span>
          <button 
            onClick={handleNext}
            className="p-2 bg-slate-100/60 border border-slate-300/80 rounded-xl text-slate-700 hover:text-slate-900"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Filters and Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none"
          >
            <option value="all">{t.allDoctors}</option>
            {employees.map(e => (
              <option key={e.id} value={e.id}>{e.name} ({e.role})</option>
            ))}
          </select>

          <div className="bg-slate-50 border border-slate-200 p-1 rounded-xl flex gap-1">
            {(['Day', 'Week', 'Month'] as const).map(view => (
              <button
                key={view}
                onClick={() => setCurrentView(view)}
                className={`text-xs px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  currentView === view ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-800'
                }`}
              >
                {view === 'Day' ? t.viewDay : view === 'Week' ? t.viewWeek : t.viewMonth}
              </button>
            ))}
          </div>

          <button 
            onClick={() => handleOpenCreateModal()}
            className="btn-primary px-3 py-2 text-xs flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>{t.createReservation}</span>
          </button>
        </div>
      </div>

      {/* Week Calendar Board */}
      {currentView === 'Week' && (
        <div className="panel rounded-2xl border-slate-200 overflow-hidden shadow-2xl">
          {/* Days Names Bar */}
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-100 py-3 text-center">
            {weekDates.map((date, idx) => {
              const isToday = date.toDateString() === demoTodayDate().toDateString();
              return (
                <div key={idx} className="space-y-1 border-r border-slate-100 last:border-0">
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                    {t[WEEKDAY_KEYS[date.getDay()]]}
                  </p>
                  <p className={`text-base font-bold h-7 w-7 flex items-center justify-center mx-auto rounded-full ${
                    isToday ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20' : 'text-slate-800'
                  }`}>
                    {date.getDate()}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Time Slots Board */}
          <div className="h-[480px] overflow-y-auto divide-y divide-slate-900/60">
            {hours.map((timeHour) => (
              <div key={timeHour} className="grid grid-cols-7 min-h-[90px] relative hover:bg-white/10 transition-colors">
                
                {/* Bookings Overlay */}
                {weekDates.map((date, dayIdx) => {
                  const dateStr = localDateKey(date);
                  // Filter reservations matching date and hour
                  const hourRes = filteredReservations.filter(r => 
                    r.date === dateStr && r.time.startsWith(timeHour.substring(0, 3))
                  );

                  return (
                    <div 
                      key={dayIdx} 
                      className="border-r border-slate-100 last:border-0 p-1.5 flex flex-col gap-1.5 relative min-h-[80px]"
                      onClick={() => handleOpenCreateModal(dateStr, timeHour)}
                    >
                      {dayIdx === 0 && <span className="text-[10px] text-slate-400">{timeHour}</span>}
                      {hourRes.map(renderAppointment)}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {currentView === 'Day' && (
        <div className="panel rounded-2xl border-slate-200 overflow-hidden shadow-2xl">
          <div className="border-b border-slate-200 bg-slate-100 px-4 py-3">
            <p className="text-sm font-bold text-slate-800">{currentDate.toLocaleDateString(localeTag(lang), { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          </div>
          <div className="h-[480px] overflow-y-auto divide-y divide-slate-100">
            {hours.map((timeHour) => {
              const dateStr = localDateKey(currentDate);
              const hourRes = filteredReservations.filter((res) => res.date === dateStr && res.time.startsWith(timeHour.substring(0, 2)));
              return (
                <div key={timeHour} className="min-h-[72px] p-2 flex gap-3" onClick={() => handleOpenCreateModal(dateStr, timeHour)}>
                  <span className="text-[10px] text-slate-400 w-12 shrink-0">{timeHour}</span>
                  <div className="flex-1 flex flex-col gap-1.5">
                    {hourRes.length === 0 && <span className="text-[10px] text-slate-300">{t.openSlot}</span>}
                    {hourRes.map(renderAppointment)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {currentView === 'Month' && (
        <div className="panel rounded-2xl border-slate-200 overflow-hidden shadow-2xl">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-100 py-3 text-center text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {MONTH_HEADER_KEYS.map((key) => <div key={key}>{t[key]}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {monthCells().map((date, index) => {
              const dateStr = date ? localDateKey(date) : '';
              const dayRes = date ? filteredReservations.filter((res) => res.date === dateStr) : [];
              return (
                <div key={dateStr || `empty-${index}`} className="min-h-[110px] border-r border-b border-slate-100 p-1.5" onClick={() => date && handleOpenCreateModal(dateStr, hours[0])}>
                  {date && <p className="text-xs font-bold text-slate-700">{date.getDate()}</p>}
                  <div className="space-y-1 mt-1">
                    {dayRes.slice(0, 3).map(renderAppointment)}
                    {dayRes.length > 3 && <p className="text-[10px] text-slate-400">+{dayRes.length - 3}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!DEMO_MODE && <ClinicClosures branches={branches} employees={employees} />}

      {/* Booking Form Dialog Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg p-6 shadow-2xl relative animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-slate-900 mb-4">
              {formData.id ? t.editReservation : t.createReservation}
            </h3>

            {conflictWarning && (
              <div className="mb-4 bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 p-3 rounded-xl flex items-start gap-2.5 text-xs font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0 text-yellow-400 mt-0.5" />
                <span>{conflictWarning}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* Branch */}
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.branch}</label>
                  <select
                    name="branchId"
                    value={formData.branchId}
                    onChange={handleFormChange}
                    className="w-full input-field text-xs"
                  >
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                {/* Client */}
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.customers}</label>
                  <select
                    name="customerId"
                    value={formData.customerId}
                    onChange={handleFormChange}
                    className="w-full input-field text-xs"
                  >
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.fullName}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Service */}
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.service}</label>
                  <select
                    name="serviceId"
                    value={formData.serviceId}
                    onChange={handleFormChange}
                    className="w-full input-field text-xs"
                  >
                    {services.map(s => (
                      <option key={s.id} value={s.id}>{localName(s.name, lang)} ({formatMoney(s.price, settings?.currency || DEFAULT_CURRENCY, lang)})</option>
                    ))}
                  </select>
                </div>
                {/* Employee */}
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.employee}</label>
                  <select
                    name="employeeId"
                    value={formData.employeeId}
                    onChange={handleFormChange}
                    className="w-full input-field text-xs"
                  >
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>{e.name} ({e.role})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                {/* Date */}
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.date}</label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleFormChange}
                    className="w-full input-field text-xs"
                  />
                </div>
                {/* Time */}
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.time}</label>
                  <input
                    type="time"
                    name="time"
                    value={formData.time}
                    onChange={handleFormChange}
                    className="w-full input-field text-xs"
                  />
                </div>
                {/* Duration */}
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.durationShort}</label>
                  <input
                    type="number"
                    name="duration"
                    value={formData.duration}
                    onChange={handleFormChange}
                    className="w-full input-field text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Status */}
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.bookingStatus}</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleFormChange}
                    className="w-full input-field text-xs"
                  >
                    {BOOKING_STATUSES.map((value) => (
                      <option key={value} value={value}>{statusText(t, value)}</option>
                    ))}
                  </select>
                </div>
                {/* Payment Status */}
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.paymentStatus}</label>
                  <select
                    name="paymentStatus"
                    value={formData.paymentStatus}
                    onChange={handleFormChange}
                    className="w-full input-field text-xs"
                  >
                    <option value="Unpaid">{t.paymentUnpaid}</option>
                    <option value="Authorized">{t.paymentAuthorized}</option>
                    <option value="Paid">{t.paymentPaid}</option>
                    <option value="Refunded">{t.paymentRefunded}</option>
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.notes}</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleFormChange}
                  rows={2}
                  className="w-full input-field text-xs"
                />
              </div>

              {/* Modal Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 mt-2">
                <div className="flex gap-2">
                  {formData.id && (
                    <>
                      <button
                        type="button"
                        onClick={handleDuplicate}
                        className="bg-slate-100 border border-slate-300 text-slate-700 hover:text-slate-900 px-3 py-2 rounded-xl text-xs flex items-center gap-1"
                        title={t.duplicate}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{t.duplicate}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDelete}
                        className="bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 px-3 py-2 rounded-xl text-xs flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{t.cancelBooking}</span>
                      </button>
                    </>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="btn-secondary px-4 py-2 text-xs"
                  >
                    {t.close}
                  </button>
                  <button
                    type="submit"
                    className="btn-primary px-4 py-2 text-xs"
                  >
                    {formData.id ? t.saveChanges : t.createBook}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
