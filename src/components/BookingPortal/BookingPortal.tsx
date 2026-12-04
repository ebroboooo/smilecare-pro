import { formatMoney, formatDate, formatTime , localName } from '../../utils/locale';
import { DEFAULT_CURRENCY } from '../../config/currency';
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { db } from '../../db';
import { CLINIC_ID } from '../../types';
import { DEMO_MODE } from '../../db';
import { mockDbInstance } from '../../db/mockRepository';
import { BusinessNotFound } from './BusinessNotFound';
import { PublicBooking } from './PublicBooking';
import {
  getAvailableSlots, validateBookingForm, isPastDate, type BookingFormErrors
} from '../../utils/bookingValidation';
import { openBookingWhatsApp } from '../../utils/whatsappConfirm';
import { translations, type Language } from '../../utils/translations';
import { applyDocumentLanguage, readPublicLanguage } from '../../utils/publicLanguage';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import {
  Building, Briefcase, Stethoscope, Calendar as CalIcon,
  Smile, CheckCircle, Clock, ArrowRight, ArrowLeft
} from 'lucide-react';

export const BookingPortal: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  if (!DEMO_MODE) return <PublicBooking slug={slug || ''} />;
  return <DemoBookingPortal />;
};

const nextWorkingDayIso = (): string => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  do {
    date.setDate(date.getDate() + 1);
  } while (date.getDay() === 0 || date.getDay() === 6);
  return date.toISOString().split('T')[0];
};

const DemoBookingPortal: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { branches, services, employees, reservations, settings, refreshData, isLoading } = useApp();

  const lang: Language = settings?.language === 'ar' ? 'ar' : (readPublicLanguage() ?? 'en');
  const t = translations[lang];

  const [step, setStep] = useState(1);
  const [selBranch, setSelBranch] = useState('');
  const [selService, setSelService] = useState('');
  const [selEmployee, setSelEmployee] = useState('');
  const [selDate, setSelDate] = useState(nextWorkingDayIso);
  const [selTime, setSelTime] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientNotes, setClientNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [receiptNumber, setReceiptNumber] = useState('');
  const [errors, setErrors] = useState<BookingFormErrors>({});

  useEffect(() => {
    applyDocumentLanguage(lang);
  }, [lang]);

  useEffect(() => {
    if (branches.length > 0 && !selBranch) setSelBranch(branches[0].id);
    if (services.length > 0 && !selService) setSelService(services[0].id);
    if (employees.length > 0 && !selEmployee) setSelEmployee(employees[0].id);
  }, [branches, services, employees, selBranch, selService, selEmployee]);

  const activeService = services.find(s => s.id === selService);
  const activeEmployee = employees.find(e => e.id === selEmployee);
  const activeBranch = branches.find(b => b.id === selBranch);
  const currency = settings?.currency || DEFAULT_CURRENCY;
  const todayStr = new Date().toISOString().split('T')[0];

  const availableDoctors = useMemo(() =>
    employees.filter(e => e.status === 'Active' && e.branchIds.includes(selBranch)),
    [employees, selBranch]
  );

  const availableServices = useMemo(() =>
    services.filter(s => s.status === 'Active' && s.branchIds.includes(selBranch)),
    [services, selBranch]
  );

  const availableSlots = useMemo(() => {
    if (!activeEmployee || !activeService || !selDate || isPastDate(selDate)) return [];
    return getAvailableSlots(activeEmployee, selDate, activeService.duration, reservations);
  }, [activeEmployee, activeService, selDate, reservations]);

  useEffect(() => {
    if (availableSlots.length > 0 && !availableSlots.includes(selTime)) {
      setSelTime(availableSlots[0]);
    } else if (availableSlots.length === 0) {
      setSelTime('');
    }
  }, [availableSlots, selTime]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <LoadingSpinner size="lg" label={t.loadingBooking} />
      </div>
    );
  }

  const slugOk = DEMO_MODE ? mockDbInstance.isValidPublicBookingSlug(slug || '') : settings?.publicSlug === slug;
  if (!slug || !slugOk) {
    return <BusinessNotFound slug={slug} />;
  }

  const validateStep1 = (): boolean => {
    const errs: BookingFormErrors = {};
    if (!selBranch) errs.branch = t.bookingErrSelectBranch;
    if (!selService) errs.service = t.bookingErrSelectService;
    if (!selEmployee) errs.doctor = t.bookingErrSelectDoctor;
    if (!selDate) errs.date = t.bookingErrSelectDate;
    else if (isPastDate(selDate)) errs.date = t.bookingErrPastDate;
    if (!selTime) {
      errs.time = availableSlots.length === 0 ? t.bookingErrNoSlots : t.bookingErrSelectTime;
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = (): boolean => {
    const errs = validateBookingForm(
      { doctorId: selEmployee, serviceId: selService, date: selDate, time: selTime, name: clientName, phone: clientPhone, email: clientEmail },
      activeEmployee, activeService?.duration || 30, reservations, t
    );
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep2()) return;

    setIsProcessing(true);
    const org = CLINIC_ID;

    const hasConflict = await db.reservations.checkConflict(org, selBranch, selEmployee, selDate, selTime, activeService?.duration || 30);
    if (hasConflict) {
      setErrors({ time: t.bookingErrConflict });
      setIsProcessing(false);
      return;
    }

    const patient = await db.customers.create(org, {
      fullName: clientName, phone: clientPhone, email: clientEmail,
      notes: t.bookingPortalSubtitle, tags: ['Portal-Booking'], status: 'Active'
    });

    const booking = await db.reservations.create(org, {
      branchId: selBranch, customerId: patient.id, serviceId: selService, employeeId: selEmployee,
      date: selDate, time: selTime, duration: activeService?.duration || 30, notes: clientNotes,
      status: 'Pending',
      paymentStatus: 'Unpaid',
      paymentDetails: {
        method: 'Cash',
        amount: activeService?.price || 0,
      }
    });

    await db.notifications.create(org, {
      branchId: selBranch,
      title: t.bookingConfirmedTitle,
      message: `${clientName} — ${localName(activeService?.name, lang) || t.fallbackService} — ${selDate} ${t.at} ${selTime}`,
      read: false, type: 'BookingCreated'
    });

    openBookingWhatsApp(clientPhone, {
      businessName: settings?.businessName || 'SmileCare Dental Clinic',
      patientName: clientName,
      serviceName: localName(activeService?.name, lang) || 'Appointment',
      doctorName: activeEmployee?.name || 'Doctor',
      branchName: activeBranch?.name,
      date: selDate,
      time: selTime,
      reference: booking.id,
    });

    setReceiptNumber(booking.id);
    setIsProcessing(false);
    setStep(4);
    await refreshData();
  };

  const stepLabels = [t.bookingStep1, t.bookingStep2, t.bookingStep3];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 py-8 px-4" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="max-w-2xl w-full mx-auto space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 mb-2">
            <div className="bg-brand-600 p-2 rounded-xl text-white"><Smile className="h-5 w-5" /></div>
          </Link>
          <h2 className="text-2xl md:text-3xl font-display font-bold text-slate-900">
            {settings?.businessName || 'SmileCare Dental Clinic'}
          </h2>
          <p className="text-sm text-slate-500">{t.bookingPortalSubtitle}</p>
        </div>

        <div className="panel p-6 md:p-8 shadow-elevated">
          {step < 4 && (
            <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-4">
              {stepLabels.map((label, i) => (
                <div key={label} className="flex items-center gap-2">
                  <span className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    step === i + 1 ? 'bg-brand-600 text-white' : step > i + 1 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
                  }`}>{i + 1}</span>
                  <span className={`text-xs font-semibold hidden sm:inline ${step === i + 1 ? 'text-slate-900' : 'text-slate-400'}`}>{label}</span>
                </div>
              ))}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5 flex items-center gap-1">
                    <Building className="h-3.5 w-3.5" /> {t.branch}
                  </label>
                  <select value={selBranch} onChange={(e) => { setSelBranch(e.target.value); setSelService(''); setSelEmployee(''); }} className="input-field">
                    {branches.filter(b => b.isActive).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5 flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5" /> {t.service}
                  </label>
                  <select value={selService} onChange={(e) => setSelService(e.target.value)} className="input-field">
                    {availableServices.map(s => <option key={s.id} value={s.id}>{localName(s.name, lang)} — {formatMoney(s.price, currency, lang)}</option>)}
                  </select>
                  {errors.service && <p className="text-xs text-red-500 mt-1">{errors.service}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5 flex items-center gap-1">
                    <Stethoscope className="h-3.5 w-3.5" /> {t.doctor}
                  </label>
                  <select value={selEmployee} onChange={(e) => setSelEmployee(e.target.value)} className="input-field">
                    {availableDoctors.map(e => <option key={e.id} value={e.id}>{e.name} — {e.role}</option>)}
                  </select>
                  {errors.doctor && <p className="text-xs text-red-500 mt-1">{errors.doctor}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5 flex items-center gap-1">
                    <CalIcon className="h-3.5 w-3.5" /> {t.date}
                  </label>
                  <input type="date" value={selDate} min={todayStr} onChange={(e) => setSelDate(e.target.value)} className="input-field" />
                  {errors.date && <p className="text-xs text-red-500 mt-1">{errors.date}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {t.bookingAvailableSlots}
                </label>
                {availableSlots.length === 0 ? (
                  <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-xl p-3">
                    {t.bookingNoSlotsTryOther}
                  </p>
                ) : (
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                    {availableSlots.map(time => (
                      <button key={time} type="button" onClick={() => setSelTime(time)}
                        className={`text-xs py-2.5 rounded-xl font-semibold border transition-all ${
                          selTime === time ? 'bg-brand-600 border-brand-600 text-white shadow-sm' : 'bg-white border-slate-200 text-slate-700 hover:border-brand-300'
                        }`}>{time}</button>
                    ))}
                  </div>
                )}
                {errors.time && <p className="text-xs text-red-500 mt-1">{errors.time}</p>}
              </div>

              {activeService && (
                <div className="p-4 bg-brand-50 border border-brand-100 rounded-xl flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">{localName(activeService.name, lang)}</h4>
                    <p className="text-xs text-slate-500">{activeService.duration} {t.minutesShort} · {activeEmployee?.name}</p>
                  </div>
                  <span className="text-lg font-bold text-brand-700">{formatMoney(activeService.price, currency, lang)}</span>
                </div>
              )}

              <button onClick={() => { if (validateStep1()) setStep(2); }} className="btn-primary w-full py-3">
                {t.confirm} <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h3 className="font-semibold text-slate-900">{t.yourDetails}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">{t.landingFullName} *</label>
                  <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} className="input-field" placeholder={t.landingFullName} />
                  {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">{t.landingPhone} *</label>
                  <input type="tel" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} className="input-field" placeholder="+966 5X XXX XXXX" />
                  {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">{t.landingEmail} *</label>
                <input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} className="input-field" placeholder={t.landingEmail} />
                {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">{t.bookingNotesOptional}</label>
                <textarea value={clientNotes} onChange={(e) => setClientNotes(e.target.value)} rows={3} className="input-field resize-y" placeholder={t.notePlaceholder} />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="btn-secondary flex-1"><ArrowLeft className="h-4 w-4" /> {t.back}</button>
                <button onClick={() => { if (validateStep2()) setStep(3); }} className="btn-primary flex-[2]">{t.continueToPayment}</button>
              </div>
            </div>
          )}

          {step === 3 && (
            <form onSubmit={handleCheckout} className="space-y-5">
              <h3 className="font-semibold text-slate-900">{t.bookingConfirmPay}</h3>
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">{localName(activeService?.name, lang)}</span><span className="font-semibold">{formatMoney(activeService?.price ?? 0, currency, lang)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">{t.doctor}</span><span>{activeEmployee?.name}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">{t.bookingDateAndTime}</span><span className="font-semibold text-brand-700">{formatDate(selDate, lang)} {t.at} {formatTime(selTime, lang)}</span></div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-bold"><span>{t.bookingTotal}</span><span className="text-brand-700">{formatMoney(activeService?.price ?? 0, currency, lang)}</span></div>
              </div>

              <p className="text-sm text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-3">{t.landingPay}</p>

              <div className="flex gap-3">
                <button type="button" onClick={() => setStep(2)} className="btn-secondary flex-1">{t.back}</button>
                <button type="submit" disabled={isProcessing} className="btn-primary flex-[2]">
                  {isProcessing ? t.bookingProcessing : t.confirmAppointment}
                </button>
              </div>
            </form>
          )}

          {step === 4 && (
            <div className="text-center space-y-5 py-4 animate-fade-in">
              <div className="h-16 w-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-xl font-display font-bold text-slate-900">{t.bookingConfirmedTitle}</h3>
                <p className="text-sm text-slate-500 mt-1">{t.bookingConfirmedSubtitle}</p>
              </div>
              <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl max-w-sm mx-auto text-start text-sm space-y-2">
                <div className="flex justify-between"><span className="text-slate-500">{t.landingReference}</span><span className="font-mono font-bold uppercase">{receiptNumber}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">{t.clinic}</span><span>{activeBranch?.name}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">{t.bookingDateAndTime}</span><span className="font-semibold text-brand-700">{formatDate(selDate, lang)} {t.at} {formatTime(selTime, lang)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">{t.doctor}</span><span>{activeEmployee?.name}</span></div>
                <div className="flex justify-between border-t border-slate-200 pt-2"><span className="text-slate-500">{t.paymentStatus}</span><span className="font-semibold text-emerald-600">{t.payAtClinic}</span></div>
              </div>
              <p className="text-sm text-slate-600 max-w-sm mx-auto">{t.whatsappConfirmHint}</p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => openBookingWhatsApp(clientPhone, {
                  businessName: settings?.businessName || 'SmileCare Dental Clinic',
                  patientName: clientName,
                  serviceName: localName(activeService?.name, lang) || 'Appointment',
                  doctorName: activeEmployee?.name || 'Doctor',
                  branchName: activeBranch?.name,
                  date: selDate,
                  time: selTime,
                  reference: receiptNumber,
                })}
              >
                {t.whatsappOpenConfirm}
              </button>
              <button onClick={() => { setStep(1); setErrors({}); }} className="btn-secondary">{t.bookAnother}</button>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-slate-400">{t.poweredBy}</p>
      </div>
    </div>
  );
};
