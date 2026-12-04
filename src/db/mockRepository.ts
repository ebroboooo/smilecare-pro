import type { 
  Branch, Customer, Service, Employee, EmployeeSchedule, Reservation, 
  Lead, Notification, WaitlistRecord, SystemSettings, AuditLog 
} from '../types';
import { DEFAULT_CURRENCY, demoPrice } from '../config/currency';
import { demoTodayKey, demoTodayDate, demoWorkDayKey } from '../config/demoDate';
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
    { id: "cust-1", orgId, fullName: "نورة العتيبي", phone: "+966 50 555 0111", email: "patient1@example.com", notes: "فحص دوري كل 6 أشهر. تفضل مواعيد الصباح.", tags: ["VIP", "Regular"], status: "Active", totalSpending: 1450, createdAt: new Date(Date.now() - 60 * 86400000).toISOString() },
    { id: "cust-2", orgId, fullName: "خالد الدوسري", phone: "+966 55 555 0122", email: "patient2@example.com", notes: "حساسية من اللاتكس.", tags: ["Sensitive"], status: "Active", totalSpending: 680, createdAt: new Date(Date.now() - 45 * 86400000).toISOString() },
    { id: "cust-3", orgId, fullName: "فرح الأميري", phone: "+966 50 555 0133", email: "patient3@example.com", notes: "علاج تقويم أسنان جارٍ. تفضل طبيبة.", tags: ["Orthodontics"], status: "Active", totalSpending: 3200, createdAt: new Date(Date.now() - 90 * 86400000).toISOString() },
    { id: "cust-4", orgId, fullName: "فهد القحطاني", phone: "+966 56 555 0144", email: "patient4@example.com", notes: "مريض جديد.", tags: ["New Patient"], status: "Active", totalSpending: 0, createdAt: new Date(Date.now() - 0 * 86400000).toISOString() },
    { id: "cust-5", orgId, fullName: "ريما الشهري", phone: "+966 50 555 0155", email: "patient5@example.com", notes: "تنظيف كل ستة أشهر.", tags: ["Regular"], status: "Active", totalSpending: 900, createdAt: new Date(Date.now() - 30 * 86400000).toISOString() },
    { id: "cust-6", orgId, fullName: "عبدالله الحربي", phone: "+966 54 555 0166", email: "patient6@example.com", notes: "خطة زراعة أسنان.", tags: ["Implants"], status: "Active", totalSpending: 2400, createdAt: new Date(Date.now() - 75 * 86400000).toISOString() },
    { id: "cust-7", orgId, fullName: "سارة المطيري", phone: "+966 55 555 0177", email: "patient7@example.com", notes: "تبييض أسنان قبل المناسبة.", tags: ["VIP"], status: "Active", totalSpending: 1800, createdAt: new Date(Date.now() - 20 * 86400000).toISOString() },
    { id: "cust-8", orgId, fullName: "محمد الزهراني", phone: "+966 50 555 0188", email: "patient8@example.com", notes: "متابعة حشوات.", tags: ["Regular"], status: "Active", totalSpending: 1100, createdAt: new Date(Date.now() - 40 * 86400000).toISOString() },
    { id: "cust-9", orgId, fullName: "لينا السبيعي", phone: "+966 56 555 0199", email: "patient9@example.com", notes: "طفلة، تحتاج طبيبة أطفال.", tags: ["Kids"], status: "Active", totalSpending: 350, createdAt: new Date(Date.now() - 15 * 86400000).toISOString() },
    { id: "cust-10", orgId, fullName: "يوسف الشمري", phone: "+966 55 555 0210", email: "patient10@example.com", notes: "مراجعة أولى.", tags: ["New Patient"], status: "Active", totalSpending: 0, createdAt: new Date(Date.now() - 1 * 86400000).toISOString() },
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

  const dayStr = (offset: number) => demoWorkDayKey(offset);
  const todayStr = dayStr(0);
  const svcById = (id: string) => services.find(x => x.id === id)!;
  let resSeq = 0;
  const mk = (day: number, time: string, branchId: string, customerId: string, serviceId: string, employeeId: string, status: Reservation['status'], paid: boolean, method: 'Card' | 'Cash' = 'Card'): Reservation => {
    const sv = svcById(serviceId);
    resSeq += 1;
    return {
      id: `res-${resSeq}`, orgId, branchId, customerId, serviceId, employeeId,
      date: dayStr(day), time, duration: sv.duration, notes: "", status,
      paymentStatus: paid ? "Paid" : "Unpaid",
      paymentDetails: paid ? { method, amount: sv.price, paidAt: new Date().toISOString() } : { method, amount: sv.price },
      createdAt: new Date().toISOString()
    } as Reservation;
  };
  const reservations: Reservation[] = [
    mk(0, "09:00", "br-main", "cust-1", "srv-1", "emp-1", "Completed", true),
    mk(0, "09:45", "br-main", "cust-3", "srv-7", "emp-2", "Completed", true, "Cash"),
    mk(0, "10:30", "br-sub", "cust-5", "srv-2", "emp-3", "Completed", true),
    mk(0, "11:30", "br-main", "cust-7", "srv-4", "emp-1", "Confirmed", false),
    mk(0, "12:15", "br-sub", "cust-8", "srv-5", "emp-1", "Confirmed", false, "Cash"),
    mk(0, "16:00", "br-main", "cust-6", "srv-3", "emp-2", "Confirmed", false),
    mk(0, "17:00", "br-sub", "cust-9", "srv-1", "emp-3", "Pending", false),
    mk(0, "18:00", "br-main", "cust-2", "srv-6", "emp-1", "Confirmed", false),
    mk(1, "09:30", "br-main", "cust-4", "srv-1", "emp-1", "Confirmed", false),
    mk(1, "11:00", "br-sub", "cust-10", "srv-7", "emp-1", "Pending", false),
    mk(2, "17:30", "br-main", "cust-1", "srv-2", "emp-1", "Confirmed", false),
    mk(-1, "10:00", "br-main", "cust-1", "srv-1", "emp-1", "Completed", true),
    mk(-1, "12:00", "br-sub", "cust-8", "srv-2", "emp-3", "Completed", true),
    mk(-1, "17:00", "br-main", "cust-7", "srv-4", "emp-1", "Completed", true),
    mk(-2, "09:30", "br-main", "cust-3", "srv-7", "emp-2", "Completed", true, "Cash"),
    mk(-2, "18:30", "br-sub", "cust-5", "srv-1", "emp-1", "Completed", true),
    mk(-2, "19:00", "br-main", "cust-2", "srv-5", "emp-1", "Cancelled", false),
    mk(-3, "10:30", "br-main", "cust-6", "srv-3", "emp-2", "Completed", true),
    mk(-3, "16:30", "br-sub", "cust-9", "srv-1", "emp-3", "Completed", true),
    mk(-4, "11:00", "br-main", "cust-8", "srv-2", "emp-1", "Completed", true, "Cash"),
    mk(-4, "17:30", "br-main", "cust-3", "srv-7", "emp-2", "Completed", true),
    mk(-5, "10:00", "br-sub", "cust-1", "srv-1", "emp-3", "Completed", true),
    mk(-6, "18:00", "br-main", "cust-7", "srv-4", "emp-1", "Completed", true),
    mk(-6, "20:00", "br-sub", "cust-10", "srv-1", "emp-1", "Cancelled", false),
  ];

  const leads: Lead[] = [
    { id: "lead-1", orgId, branchId: "br-main", fullName: "ريم الشمري", phone: "+966 50 555 0301", email: "reem@example.com", source: "Website Contact Form", status: "New", value: 900, notes: "مهتمة بتبييض الأسنان.", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "lead-2", orgId, branchId: "br-main", fullName: "ياسمين الفاروق", phone: "+966 55 555 0302", email: "yasmin@example.com", source: "Google Search", status: "Contacted", value: 1300, notes: "استفسرت عن سعر علاج العصب.", createdAt: new Date(Date.now() - 3 * 86400000).toISOString(), updatedAt: new Date().toISOString() },
    { id: "lead-3", orgId, branchId: "br-sub", fullName: "عبدالله الحربي", phone: "+966 56 555 0303", email: "abdullah@example.com", source: "Referral", status: "Interested", value: 200, notes: "بحاجة إلى استشارة تقويم.", createdAt: new Date(Date.now() - 5 * 86400000).toISOString(), updatedAt: new Date().toISOString() }
  ];

  const waitlist: WaitlistRecord[] = [
    { id: "wait-1", orgId, branchId: "br-main", customerId: "cust-4", serviceId: "srv-1", employeeId: "emp-1", date: todayStr, timeSlotPreference: "Morning", notes: "يحتاج تنظيفاً قبل السفر", status: "Waiting", createdAt: new Date().toISOString() },
    { id: "wait-2", orgId, branchId: "br-sub", customerId: "cust-10", serviceId: "srv-2", employeeId: "emp-3", date: dayStr(1), timeSlotPreference: "Evening", notes: "يفضل موعداً مسائياً", status: "Waiting", createdAt: new Date().toISOString() },
    { id: "wait-3", orgId, branchId: "br-main", customerId: "cust-9", serviceId: "srv-7", employeeId: "emp-2", date: dayStr(2), timeSlotPreference: "Afternoon", notes: "", status: "Waiting", createdAt: new Date().toISOString() }
  ];

  const notifications: Notification[] = [
    { id: "not-1", orgId, branchId: "br-main", title: "استفسار مريض جديد", message: "أرسلت ريم الشمري استفساراً عن تبييض الأسنان.", read: false, type: "LeadCreated", createdAt: new Date().toISOString() },
    { id: "not-2", orgId, branchId: "br-sub", title: "تأكيد موعد", message: "أكدت نورة العتيبي موعد تنظيف الأسنان.", read: true, type: "BookingCreated", createdAt: new Date(Date.now() - 4 * 3600000).toISOString() }
  ];

  const logBase = (() => {
    const d = demoTodayDate();
    // When demo "today" is a shifted working day, anchor the feed to early afternoon of that day.
    if (demoTodayKey() !== new Date().toISOString().split('T')[0]) d.setHours(14, 0, 0, 0);
    else return new Date();
    return d;
  })();
  const ago = (m: number) => new Date(logBase.getTime() - m * 60000).toISOString();
  const auditLogs: AuditLog[] = [
    { id: "log-1", orgId, userId: "usr-admin", userName: "الاستقبال", timestamp: ago(8), action: "Reservation", details: "تم تأكيد موعد نورة العتيبي مع د. سارة النبيل" },
    { id: "log-2", orgId, userId: "usr-admin", userName: "الاستقبال", timestamp: ago(35), action: "Payment", details: "تم استلام دفعة 300 ر.س. من فرح الأميري" },
    { id: "log-3", orgId, userId: "usr-admin", userName: "د. نور الحسن", timestamp: ago(70), action: "Visit", details: "اكتملت زيارة ريما الشهري (حشو الأسنان)" },
    { id: "log-4", orgId, userId: "usr-admin", userName: "الاستقبال", timestamp: ago(140), action: "Waitlist", details: "أُضيف فهد القحطاني إلى قائمة الانتظار" },
    { id: "log-5", orgId, userId: "usr-admin", userName: "النظام", timestamp: ago(220), action: "Booking", details: "حجز جديد من صفحة الحجز العامة: يوسف الشمري" },
    { id: "log-6", orgId, userId: "usr-admin", userName: "الاستقبال", timestamp: ago(330), action: "Reservation", details: "تم إلغاء موعد خالد الدوسري بطلب من المريض" }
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
    seedDay: demoTodayKey(),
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
const DEMO_SEED_VERSION = 4;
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
      data?.settings?.seedDay === demoTodayKey() &&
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
