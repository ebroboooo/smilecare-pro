import type { 
  Branch, Customer, Service, Employee, EmployeeSchedule, Reservation, 
  Lead, Notification, WaitlistRecord, SystemSettings, AuditLog 
} from '../types';
import { DEFAULT_CURRENCY, demoPrice } from '../config/currency';
import { CLINIC_ID, DEFAULT_PUBLIC_BOOKING_SLUG } from '../types';
import type { 
  ICustomerRepository,
  IReservationRepository,
  IServiceRepository,
  IEmployeeRepository,
  IBranchRepository,
  ILeadRepository,
  INotificationRepository,
  IWaitlistRepository,
  IAuditLogRepository,
  ISettingsRepository,
  CreateCustomerInput,
  CreateReservationInput,
  CreateServiceInput,
  CreateEmployeeInput,
  CreateBranchInput,
  CreateLeadInput,
  CreateNotificationInput,
  CreateWaitlistInput,
  CreateAuditLogInput
} from './interfaces';

// Helper for generating UUIDs
const uuid = () => Math.random().toString(36).substring(2, 9);

// Default seed structures
const DEFAULT_ORG_ID = CLINIC_ID;

// Standard preset data generator
export const getPresetSeeds = (orgId: string = DEFAULT_ORG_ID) => {
  const branches: Branch[] = [
    { id: "br-main", orgId, name: "عيادة سمايل كير - العليا", address: "طريق الملك فهد، حي العليا، الرياض", phone: "+966 11 555 0100", email: "olaya@smilecare.example", timezone: "Asia/Riyadh", isActive: true },
    { id: "br-sub", orgId, name: "عيادة سمايل كير - الملقا", address: "طريق أنس بن مالك، حي الملقا، الرياض", phone: "+966 11 555 0101", email: "malqa@smilecare.example", timezone: "Asia/Riyadh", isActive: true }
  ];

  const customers: Customer[] = [
    { id: "cust-1", orgId, fullName: "نورة العتيبي", phone: "+966 50 555 0111", email: "noura@example.com", notes: "فحص دوري كل 6 أشهر. تفضل مواعيد الصباح.", tags: ["VIP", "Regular"], status: "Active", totalSpending: 1450, createdAt: new Date(Date.now() - 30 * 86400000).toISOString() },
    { id: "cust-2", orgId, fullName: "خالد الدوسري", phone: "+966 55 555 0122", email: "khalid@example.com", notes: "حساسية من اللاتكس.", tags: ["Sensitive"], status: "Active", totalSpending: 680, createdAt: new Date(Date.now() - 15 * 86400000).toISOString() },
    { id: "cust-3", orgId, fullName: "فرح الأميري", phone: "+966 50 555 0133", email: "farah@example.com", notes: "علاج تقويم أسنان جارٍ. تفضل طبيبة.", tags: ["Orthodontics"], status: "Active", totalSpending: 3200, createdAt: new Date(Date.now() - 60 * 86400000).toISOString() },
    { id: "cust-4", orgId, fullName: "فهد القحطاني", phone: "+966 56 555 0144", email: "fahad@example.com", notes: "مريض جديد، الزيارة الأولى قادمة.", tags: ["New Patient"], status: "Active", totalSpending: 0, createdAt: new Date().toISOString() }
  ];

  let services: Service[] = [];
  let employees: Employee[] = [];

  const defaultWeeklySchedule = (): EmployeeSchedule[] => {
    return [0, 1, 2, 3, 4, 5, 6].map(day => ({
      dayOfWeek: day,
      start: "09:00",
      end: "21:00",
      isWorking: day !== 5 && day !== 6,
      breaks: [{ start: "13:00", end: "16:00" }]
    }));
  };

  services = [
    { id: "srv-1", orgId, branchIds: ["br-main", "br-sub"], name: "تنظيف وفحص الأسنان | Cleaning & Exam", description: "تنظيف وتلميع احترافي مع فحص شامل للفم والأسنان.", duration: 45, price: demoPrice('cleaning'), category: "Preventive", status: "Active" },
    { id: "srv-2", orgId, branchIds: ["br-main", "br-sub"], name: "حشو الأسنان | Filling", description: "حشوات تجميلية بلون الأسنان لعلاج التسوس.", duration: 45, price: demoPrice('filling'), category: "Restorative", status: "Active" },
    { id: "srv-3", orgId, branchIds: ["br-main"], name: "علاج العصب | Root Canal", description: "علاج قناة الجذر لإنقاذ السن المصاب أو التالف.", duration: 90, price: demoPrice('rootCanal'), category: "Restorative", status: "Active" },
    { id: "srv-4", orgId, branchIds: ["br-main", "br-sub"], name: "تبييض الأسنان | Whitening", description: "تبييض احترافي داخل العيادة لابتسامة أكثر إشراقاً.", duration: 60, price: demoPrice('whitening'), category: "Cosmetic", status: "Active" },
    { id: "srv-5", orgId, branchIds: ["br-main", "br-sub"], name: "خلع الأسنان | Extraction", description: "خلع بسيط تحت التخدير الموضعي.", duration: 30, price: demoPrice('extraction'), category: "Surgical", status: "Active" },
    { id: "srv-6", orgId, branchIds: ["br-main"], name: "استشارة زراعة الأسنان | Implant Consultation", description: "تقييم شامل وخطة علاج لزراعة الأسنان.", duration: 30, price: demoPrice('implant'), category: "Surgical", status: "Active" },
    { id: "srv-7", orgId, branchIds: ["br-main", "br-sub"], name: "استشارة تقويم الأسنان | Orthodontic Consultation", description: "تقييم خيارات التقويم المعدني والشفاف وتصحيح الإطباق.", duration: 45, price: demoPrice('ortho'), category: "Orthodontics", status: "Active" }
  ];
  employees = [
    { id: "emp-1", orgId, branchIds: ["br-main", "br-sub"], name: "د. سارة النبيل", role: "طبيبة أسنان عامة", email: "sara@smilecare.example", phone: "+966 50 555 0201", status: "Active", schedule: defaultWeeklySchedule() },
    { id: "emp-2", orgId, branchIds: ["br-main"], name: "د. خالد المنصور", role: "أخصائي تقويم الأسنان", email: "khalid@smilecare.example", phone: "+966 50 555 0202", status: "Active", schedule: defaultWeeklySchedule() },
    { id: "emp-3", orgId, branchIds: ["br-main", "br-sub"], name: "د. نور الحسن", role: "طبيبة أسنان أطفال", email: "nour@smilecare.example", phone: "+966 50 555 0203", status: "Active", schedule: defaultWeeklySchedule() }
  ];

  const todayStr = new Date().toISOString().split('T')[0];

  const reservations: Reservation[] = [
    { 
      id: "res-1", orgId, branchId: "br-main", customerId: "cust-1", serviceId: "srv-1", employeeId: "emp-1", 
      date: todayStr, time: "10:00", duration: services[0].duration, notes: "فحص دوري كل ستة أشهر.", status: "Confirmed", 
      paymentStatus: "Paid", paymentDetails: { method: "Card", amount: services[0].price, paidAt: new Date().toISOString() }, 
      createdAt: new Date().toISOString() 
    },
    { 
      id: "res-2", orgId, branchId: "br-main", customerId: "cust-2", serviceId: "srv-3", employeeId: "emp-2", 
      date: todayStr, time: "14:00", duration: services[2].duration, notes: "حساسية من اللاتكس.", status: "Pending", 
      paymentStatus: "Unpaid", paymentDetails: { method: "Cash", amount: services[2].price }, 
      createdAt: new Date().toISOString() 
    },
    { 
      id: "res-3", orgId, branchId: "br-sub", customerId: "cust-3", serviceId: "srv-1", employeeId: "emp-1", 
      date: todayStr, time: "11:30", duration: services[0].duration, notes: "متابعة تقويم بعد التنظيف.", status: "Confirmed", 
      paymentStatus: "Unpaid", paymentDetails: { method: "Cash", amount: services[0].price }, 
      createdAt: new Date().toISOString() 
    }
  ];

  const leads: Lead[] = [
    { id: "lead-1", orgId, branchId: "br-main", fullName: "ريم الشمري", phone: "+966 50 555 0301", email: "reem@example.com", source: "Website Contact Form", status: "New", value: 900, notes: "مهتمة بتبييض الأسنان.", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "lead-2", orgId, branchId: "br-main", fullName: "ياسمين الفاروق", phone: "+966 55 555 0302", email: "yasmin@example.com", source: "Google Search", status: "Contacted", value: 1300, notes: "استفسرت عن سعر علاج العصب.", createdAt: new Date(Date.now() - 3 * 86400000).toISOString(), updatedAt: new Date().toISOString() },
    { id: "lead-3", orgId, branchId: "br-sub", fullName: "عبدالله الحربي", phone: "+966 56 555 0303", email: "abdullah@example.com", source: "Referral", status: "Interested", value: 200, notes: "بحاجة إلى استشارة تقويم.", createdAt: new Date(Date.now() - 5 * 86400000).toISOString(), updatedAt: new Date().toISOString() }
  ];

  const waitlist: WaitlistRecord[] = [
    { id: "wait-1", orgId, branchId: "br-main", customerId: "cust-4", serviceId: "srv-1", employeeId: "emp-1", date: todayStr, timeSlotPreference: "Morning", notes: "يحتاج تنظيفاً قبل السفر", status: "Waiting", createdAt: new Date().toISOString() }
  ];

  const notifications: Notification[] = [
    { id: "not-1", orgId, branchId: "br-main", title: "استفسار مريض جديد", message: "أرسلت ريم الشمري استفساراً عن تبييض الأسنان.", read: false, type: "LeadCreated", createdAt: new Date().toISOString() },
    { id: "not-2", orgId, branchId: "br-sub", title: "تأكيد موعد", message: "أكدت نورة العتيبي موعد تنظيف الأسنان.", read: true, type: "BookingCreated", createdAt: new Date(Date.now() - 4 * 3600000).toISOString() }
  ];

  const auditLogs: AuditLog[] = [
    { id: "log-1", orgId, userId: "usr-admin", userName: "Admin", timestamp: new Date().toISOString(), action: "Demo Data Loaded", details: "SmileCare dental clinic demo dataset initialized" }
  ];

  const settings: SystemSettings = {
    orgId,
    businessName: 'سمايل كير لطب الأسنان',
    publicSlug: DEFAULT_PUBLIC_BOOKING_SLUG,
    address: 'طريق الملك فهد، حي العليا، الرياض',
    phone: '+966 11 555 0100',
    email: 'hello@smilecare.example',
    currency: DEFAULT_CURRENCY,
    language: 'ar',
    isRtl: true,
    timezone: 'Asia/Riyadh',
    activePreset: 'Dental',
    seedVersion: DEMO_SEED_VERSION,
    bookingRules: {
      minNoticeMinutes: 60,
      maxDaysAhead: 90,
      cancelWindowHours: 24,
      slotIntervalMinutes: 30,
    },
    features: {
      waitlistEnabled: true,
      telegramNotifications: false,
      publicBookingEnabled: true,
    }
  };

  return {
    branches,
    customers,
    services,
    employees,
    reservations,
    leads,
    waitlist,
    notifications,
    auditLogs,
    settings
  };
};

export const getEmptySeeds = (orgId: string = DEFAULT_ORG_ID) => {
  const branches: Branch[] = [
    { id: "br-main", orgId, name: "Main Branch", address: "", phone: "", email: "", timezone: "UTC", isActive: true }
  ];

  const settings: SystemSettings = {
    orgId,
    businessName: "My Dental Clinic",
    publicSlug: DEFAULT_PUBLIC_BOOKING_SLUG,
    address: "",
    phone: "",
    email: "",
    currency: DEFAULT_CURRENCY,
    language: "ar",
    isRtl: true,
    timezone: 'Asia/Riyadh',
    bookingRules: {
      minNoticeMinutes: 60,
      maxDaysAhead: 90,
      cancelWindowHours: 24,
      slotIntervalMinutes: 30,
    },
    features: {
      waitlistEnabled: true,
      telegramNotifications: false,
      publicBookingEnabled: true,
    }
  };

  return {
    branches,
    customers: [] as Customer[],
    services: [] as Service[],
    employees: [] as Employee[],
    reservations: [] as Reservation[],
    leads: [] as Lead[],
    waitlist: [] as WaitlistRecord[],
    notifications: [] as Notification[],
    auditLogs: [{
      id: "log-fresh",
      orgId,
      userId: "system",
      userName: "System",
      timestamp: new Date().toISOString(),
      action: "Fresh Start",
      details: "Workspace initialized with empty data"
    }] as AuditLog[],
    settings
  };
};

// Mock Engine State Provider
const DEMO_SEED_VERSION = 3;
const DB_STORAGE_KEY = "smilecare_db_store_v2";
const LEGACY_DB_STORAGE_KEY = "smilecare_db_store";
const VERY_LEGACY_DB_STORAGE_KEY = "reserveflow_db_store";

class LocalMockDatabase {
  private key = DB_STORAGE_KEY;
  public data: any;

  constructor() {
    this.load();
  }

  private migrateLegacyStorage() {
    // Old US demo catalogs must not be reused — always prefer a fresh seed.
    localStorage.removeItem(LEGACY_DB_STORAGE_KEY);
    localStorage.removeItem(VERY_LEGACY_DB_STORAGE_KEY);
  }

  public load() {
    this.migrateLegacyStorage();
    const saved = localStorage.getItem(this.key);
    if (saved) {
      try {
        this.data = JSON.parse(saved);
        if (this.isUsableDemoCatalog(this.data)) {
          this.ensureDemoBusinessSlug();
          return;
        }
      } catch (e) {
        console.error("Failed to load local DB state", e);
      }
    }
    // Default to Dental clinic preset
    this.resetPreset("Dental");
  }

  private isUsableDemoCatalog(data: any): boolean {
    return Boolean(
      data?.settings?.seedVersion === DEMO_SEED_VERSION &&
      data?.settings?.currency &&
      data?.settings?.businessName &&
      Array.isArray(data.services) &&
      data.services.length > 0 &&
      Array.isArray(data.employees) &&
      data.employees.length > 0 &&
      Array.isArray(data.branches) &&
      data.branches.length > 0,
    );
  }

  private ensureDemoBusinessSlug() {
    if (!this.data?.settings) return;
    let dirty = false;
    if (!this.data.settings.publicSlug) {
      this.data.settings.publicSlug = DEFAULT_PUBLIC_BOOKING_SLUG;
      dirty = true;
    }
    if (!this.data.settings.businessName) {
      this.data.settings.businessName = 'سمايل كير لطب الأسنان';
      dirty = true;
    }
    if (!this.data.settings.currency) {
      this.data.settings.currency = DEFAULT_CURRENCY;
      dirty = true;
    }
    if (dirty) this.save();
  }

  public getPublicBookingSlug(): string {
    return this.data?.settings?.publicSlug || DEFAULT_PUBLIC_BOOKING_SLUG;
  }

  public isValidPublicBookingSlug(slug: string): boolean {
    return slug === this.getPublicBookingSlug();
  }

  public save() {
    localStorage.setItem(this.key, JSON.stringify(this.data));
  }

  public resetPreset(_preset?: string) {
    this.data = getPresetSeeds();
    this.save();
  }

  public resetEmpty() {
    this.data = getEmptySeeds();
    this.save();
  }
}

export const mockDbInstance = new LocalMockDatabase();

// Repositories Implementations

export class MockBranchRepository implements IBranchRepository {
  async getAll(_orgId: string): Promise<Branch[]> {
    return mockDbInstance.data.branches;
  }
  async getById(_orgId: string, id: string): Promise<Branch | null> {
    return mockDbInstance.data.branches.find((b: Branch) => b.id === id) || null;
  }
  async create(orgId: string, data: CreateBranchInput): Promise<Branch> {
    const record: Branch = { ...data, orgId, id: `br-${uuid()}` };
    mockDbInstance.data.branches.push(record);
    mockDbInstance.save();
    return record;
  }
  async update(_orgId: string, id: string, data: Partial<Branch>): Promise<Branch> {
    const list = mockDbInstance.data.branches;
    const idx = list.findIndex((b: Branch) => b.id === id);
    if (idx === -1) throw new Error("Branch not found");
    list[idx] = { ...list[idx], ...data };
    mockDbInstance.save();
    return list[idx];
  }
  async delete(_orgId: string, id: string): Promise<boolean> {
    mockDbInstance.data.branches = mockDbInstance.data.branches.filter((b: Branch) => b.id !== id);
    mockDbInstance.data.reservations = mockDbInstance.data.reservations.filter((r: Reservation) => r.branchId !== id);
    mockDbInstance.data.waitlist = mockDbInstance.data.waitlist.filter((w: WaitlistRecord) => w.branchId !== id);
    mockDbInstance.data.leads = mockDbInstance.data.leads.filter((l: Lead) => l.branchId !== id);
    mockDbInstance.save();
    return true;
  }
}

export class MockCustomerRepository implements ICustomerRepository {
  async getAll(_orgId: string): Promise<Customer[]> {
    return mockDbInstance.data.customers;
  }
  async getById(_orgId: string, id: string): Promise<Customer | null> {
    return mockDbInstance.data.customers.find((c: Customer) => c.id === id) || null;
  }
  async create(orgId: string, data: CreateCustomerInput): Promise<Customer> {
    const record: Customer = { ...data, orgId, id: `cust-${uuid()}`, totalSpending: 0, createdAt: new Date().toISOString() };
    mockDbInstance.data.customers.push(record);
    mockDbInstance.save();
    return record;
  }
  async update(_orgId: string, id: string, data: Partial<Customer>): Promise<Customer> {
    const list = mockDbInstance.data.customers;
    const idx = list.findIndex((c: Customer) => c.id === id);
    if (idx === -1) throw new Error("Customer not found");
    list[idx] = { ...list[idx], ...data };
    mockDbInstance.save();
    return list[idx];
  }
  async delete(_orgId: string, id: string): Promise<boolean> {
    mockDbInstance.data.customers = mockDbInstance.data.customers.filter((c: Customer) => c.id !== id);
    // Cascade delete associated reservations to prevent orphaned records
    mockDbInstance.data.reservations = mockDbInstance.data.reservations.filter((r: Reservation) => r.customerId !== id);
    mockDbInstance.save();
    return true;
  }
}

export class MockReservationRepository implements IReservationRepository {
  async getAll(_orgId: string): Promise<Reservation[]> {
    return mockDbInstance.data.reservations;
  }
  async getById(_orgId: string, id: string): Promise<Reservation | null> {
    return mockDbInstance.data.reservations.find((r: Reservation) => r.id === id) || null;
  }
  async create(orgId: string, data: CreateReservationInput): Promise<Reservation> {
    const record: Reservation = { ...data, orgId, id: `res-${uuid()}`, createdAt: new Date().toISOString() };
    mockDbInstance.data.reservations.push(record);
    
    // Update Customer spending if completed
    if (record.status === 'Completed' && record.paymentDetails?.amount) {
      const custRepo = new MockCustomerRepository();
      const c = await custRepo.getById(orgId, record.customerId);
      if (c) {
        await custRepo.update(orgId, c.id, { totalSpending: c.totalSpending + record.paymentDetails.amount });
      }
    }

    mockDbInstance.save();
    return record;
  }
  async update(orgId: string, id: string, data: Partial<Reservation>): Promise<Reservation> {
    const list = mockDbInstance.data.reservations;
    const idx = list.findIndex((r: Reservation) => r.id === id);
    if (idx === -1) throw new Error("Reservation not found");
    const prev = list[idx];
    const updated = { ...prev, ...data };
    list[idx] = updated;

    // Check completed transition to adjust customer spending
    if (data.status === 'Completed' && prev.status !== 'Completed' && updated.paymentDetails?.amount) {
      const custRepo = new MockCustomerRepository();
      const c = await custRepo.getById(orgId, updated.customerId);
      if (c) {
        await custRepo.update(orgId, c.id, { totalSpending: c.totalSpending + updated.paymentDetails.amount });
      }
    }

    mockDbInstance.save();
    return updated;
  }
  async delete(_orgId: string, id: string): Promise<boolean> {
    mockDbInstance.data.reservations = mockDbInstance.data.reservations.filter((r: Reservation) => r.id !== id);
    mockDbInstance.save();
    return true;
  }
  async getByDateRange(_orgId: string, branchId: string, start: string, end: string): Promise<Reservation[]> {
    return mockDbInstance.data.reservations.filter((r: Reservation) => 
      (branchId ? r.branchId === branchId : true) && 
      r.date >= start && 
      r.date <= end
    );
  }
  async checkConflict(_orgId: string, _branchId: string, employeeId: string, date: string, time: string, duration: number, excludeId?: string): Promise<boolean> {
    // Parse target start/end minutes
    const parseTime = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };
    const targetStart = parseTime(time);
    const targetEnd = targetStart + duration;

    // Filter overlapping records for same employee on same date
    const overlaps = mockDbInstance.data.reservations.filter((r: Reservation) => {
      if (r.id === excludeId) return false;
      if (r.employeeId !== employeeId || r.date !== date) return false;
      if (r.status === 'Cancelled') return false;
      
      const start = parseTime(r.time);
      const end = start + r.duration;

      return (targetStart < end && targetEnd > start);
    });

    return overlaps.length > 0;
  }
}

export class MockServiceRepository implements IServiceRepository {
  async getAll(_orgId: string): Promise<Service[]> {
    return mockDbInstance.data.services;
  }
  async getById(_orgId: string, id: string): Promise<Service | null> {
    return mockDbInstance.data.services.find((s: Service) => s.id === id) || null;
  }
  async create(orgId: string, data: CreateServiceInput): Promise<Service> {
    const record: Service = { ...data, orgId, id: `srv-${uuid()}` };
    mockDbInstance.data.services.push(record);
    mockDbInstance.save();
    return record;
  }
  async update(_orgId: string, id: string, data: Partial<Service>): Promise<Service> {
    const list = mockDbInstance.data.services;
    const idx = list.findIndex((s: Service) => s.id === id);
    if (idx === -1) throw new Error("Service not found");
    list[idx] = { ...list[idx], ...data };
    mockDbInstance.save();
    return list[idx];
  }
  async delete(_orgId: string, id: string): Promise<boolean> {
    mockDbInstance.data.services = mockDbInstance.data.services.filter((s: Service) => s.id !== id);
    mockDbInstance.data.reservations = mockDbInstance.data.reservations.filter((r: Reservation) => r.serviceId !== id);
    mockDbInstance.data.waitlist = mockDbInstance.data.waitlist.filter((w: WaitlistRecord) => w.serviceId !== id);
    mockDbInstance.save();
    return true;
  }
}

export class MockEmployeeRepository implements IEmployeeRepository {
  async getAll(_orgId: string): Promise<Employee[]> {
    return mockDbInstance.data.employees;
  }
  async getById(_orgId: string, id: string): Promise<Employee | null> {
    return mockDbInstance.data.employees.find((e: Employee) => e.id === id) || null;
  }
  async create(orgId: string, data: CreateEmployeeInput): Promise<Employee> {
    const record: Employee = { ...data, orgId, id: `emp-${uuid()}` };
    mockDbInstance.data.employees.push(record);
    mockDbInstance.save();
    return record;
  }
  async update(_orgId: string, id: string, data: Partial<Employee>): Promise<Employee> {
    const list = mockDbInstance.data.employees;
    const idx = list.findIndex((e: Employee) => e.id === id);
    if (idx === -1) throw new Error("Employee not found");
    list[idx] = { ...list[idx], ...data };
    mockDbInstance.save();
    return list[idx];
  }
  async delete(_orgId: string, id: string): Promise<boolean> {
    mockDbInstance.data.employees = mockDbInstance.data.employees.filter((e: Employee) => e.id !== id);
    mockDbInstance.data.reservations = mockDbInstance.data.reservations.filter((r: Reservation) => r.employeeId !== id);
    mockDbInstance.data.waitlist = mockDbInstance.data.waitlist.filter((w: WaitlistRecord) => w.employeeId !== id);
    mockDbInstance.save();
    return true;
  }
}

export class MockLeadRepository implements ILeadRepository {
  async getAll(_orgId: string): Promise<Lead[]> {
    return mockDbInstance.data.leads;
  }
  async getById(_orgId: string, id: string): Promise<Lead | null> {
    return mockDbInstance.data.leads.find((l: Lead) => l.id === id) || null;
  }
  async create(orgId: string, data: CreateLeadInput): Promise<Lead> {
    const record: Lead = { 
      ...data, 
      orgId,
      id: `lead-${uuid()}`, 
      createdAt: new Date().toISOString(), 
      updatedAt: new Date().toISOString() 
    };
    mockDbInstance.data.leads.push(record);
    mockDbInstance.save();
    return record;
  }
  async update(_orgId: string, id: string, data: Partial<Lead>): Promise<Lead> {
    const list = mockDbInstance.data.leads;
    const idx = list.findIndex((l: Lead) => l.id === id);
    if (idx === -1) throw new Error("Lead not found");
    list[idx] = { ...list[idx], ...data, updatedAt: new Date().toISOString() };
    mockDbInstance.save();
    return list[idx];
  }
  async delete(_orgId: string, id: string): Promise<boolean> {
    mockDbInstance.data.leads = mockDbInstance.data.leads.filter((l: Lead) => l.id !== id);
    mockDbInstance.save();
    return true;
  }
}

export class MockNotificationRepository implements INotificationRepository {
  async getAll(_orgId: string): Promise<Notification[]> {
    return mockDbInstance.data.notifications;
  }
  async getById(_orgId: string, id: string): Promise<Notification | null> {
    return mockDbInstance.data.notifications.find((n: Notification) => n.id === id) || null;
  }
  async create(orgId: string, data: CreateNotificationInput): Promise<Notification> {
    const record: Notification = { ...data, orgId, id: `not-${uuid()}`, createdAt: new Date().toISOString() };
    mockDbInstance.data.notifications.unshift(record); // Prepend so it is newest first
    mockDbInstance.save();
    return record;
  }
  async update(_orgId: string, id: string, data: Partial<Notification>): Promise<Notification> {
    const list = mockDbInstance.data.notifications;
    const idx = list.findIndex((n: Notification) => n.id === id);
    if (idx === -1) throw new Error("Notification not found");
    list[idx] = { ...list[idx], ...data };
    mockDbInstance.save();
    return list[idx];
  }
  async delete(_orgId: string, id: string): Promise<boolean> {
    mockDbInstance.data.notifications = mockDbInstance.data.notifications.filter((n: Notification) => n.id !== id);
    mockDbInstance.save();
    return true;
  }
  async getUnreadCount(_orgId: string): Promise<number> {
    return mockDbInstance.data.notifications.filter((n: Notification) => !n.read).length;
  }
  async markAllAsRead(_orgId: string): Promise<void> {
    mockDbInstance.data.notifications.forEach((n: Notification) => { n.read = true; });
    mockDbInstance.save();
  }
}

export class MockWaitlistRepository implements IWaitlistRepository {
  async getAll(_orgId: string): Promise<WaitlistRecord[]> {
    return mockDbInstance.data.waitlist;
  }
  async getById(_orgId: string, id: string): Promise<WaitlistRecord | null> {
    return mockDbInstance.data.waitlist.find((w: WaitlistRecord) => w.id === id) || null;
  }
  async create(orgId: string, data: CreateWaitlistInput): Promise<WaitlistRecord> {
    const record: WaitlistRecord = { ...data, orgId, id: `wait-${uuid()}`, createdAt: new Date().toISOString() };
    mockDbInstance.data.waitlist.push(record);
    mockDbInstance.save();
    return record;
  }
  async update(_orgId: string, id: string, data: Partial<WaitlistRecord>): Promise<WaitlistRecord> {
    const list = mockDbInstance.data.waitlist;
    const idx = list.findIndex((w: WaitlistRecord) => w.id === id);
    if (idx === -1) throw new Error("Waitlist record not found");
    list[idx] = { ...list[idx], ...data };
    mockDbInstance.save();
    return list[idx];
  }
  async delete(_orgId: string, id: string): Promise<boolean> {
    mockDbInstance.data.waitlist = mockDbInstance.data.waitlist.filter((w: WaitlistRecord) => w.id !== id);
    mockDbInstance.save();
    return true;
  }
  async getWaiting(_orgId: string, branchId: string): Promise<WaitlistRecord[]> {
    return mockDbInstance.data.waitlist.filter((w: WaitlistRecord) => 
      w.status === 'Waiting' && (branchId ? w.branchId === branchId : true)
    );
  }
}

export class MockAuditLogRepository implements IAuditLogRepository {
  async getAll(_orgId: string): Promise<AuditLog[]> {
    return mockDbInstance.data.auditLogs;
  }
  async create(orgId: string, log: CreateAuditLogInput): Promise<AuditLog> {
    const record: AuditLog = { ...log, orgId, id: `log-${uuid()}`, timestamp: new Date().toISOString() };
    mockDbInstance.data.auditLogs.unshift(record);
    mockDbInstance.save();
    return record;
  }
}

export class MockSettingsRepository implements ISettingsRepository {
  async get(_orgId: string): Promise<SystemSettings> {
    return mockDbInstance.data.settings;
  }
  async update(_orgId: string, settings: Partial<SystemSettings>): Promise<SystemSettings> {
    mockDbInstance.data.settings = { ...mockDbInstance.data.settings, ...settings };
    mockDbInstance.save();
    return mockDbInstance.data.settings;
  }
}
