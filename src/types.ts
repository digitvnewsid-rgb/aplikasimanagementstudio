export type Role = "super_admin" | "admin" | "project_manager" | "finance" | "inventory_staff";

export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  role: Role;
  avatar?: string;
  phone?: string;
  active: boolean;
  lastLogin?: string;
  passwordResetToken?: string;
  passwordResetExpires?: string;
  createdAt: string;
}

export interface LoginAttempt {
  id: string;
  email: string;
  success: boolean;
  ip?: string;
  timestamp: string;
}

export interface Session {
  userId: string;
  token: string;
  expiresAt: string;
  createdAt: string;
}

export interface UserActivity {
  id: string;
  userId: string;
  action: string;
  module: string;
  details?: string;
  timestamp: string;
}

export interface Client {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  address: string;
  createdAt: string;
}

export type EmployeeType = "freelance" | "monthly";
export interface Employee {
  id: string;
  name: string;
  type: EmployeeType;
  position: string;
  rate: number; // freelance: per project/day; monthly: monthly salary
  rateUnit: "per_proyek" | "per_hari" | "per_bulan";
  phone: string;
  active: boolean;
}

export type ProjectStatus = "draft" | "berjalan" | "selesai" | "batal";
export interface ProjectAssignment {
  employeeId: string;
  qty: number; // days or units (for freelance)
  notes?: string;
}
export type ExpenseCategory =
  | "transport"
  | "bahan"
  | "makan"
  | "cemilan"
  | "tool"
  | "sewa_alat"
  | "editor"
  | "musik"
  | "lisensi"
  | "kreatif"
  | "komunikasi"
  | "lain";
export interface ProjectExpense {
  id: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  date: string;
  employeeId?: string; // siapa yang membelikan / menangani
  notes?: string;
}
export interface Project {
  id: string;
  code: string;
  name: string;
  clientId: string;
  value: number; // nilai kontrak
  estimatedCost: number;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  description: string;
  assignments: ProjectAssignment[]; // freelance assignments
  expenses: ProjectExpense[]; // manual project expenses
  createdAt: string;
}

export type InvoiceStatus = "belum_dibayar" | "sebagian" | "lunas" | "jatuh_tempo";
export type InvoiceUnit = "unit" | "hari" | "jam" | "paket" | "bulan" | "meter" | "lembar";
export interface InvoiceLine {
  id: string;
  item: string;
  qty: number;
  unit: InvoiceUnit;
  duration: number; // berapa hari/jam (multiplier)
  price: number; // harga per unit
  ppn: boolean; // kena PPN 11%
  discount: number; // diskon persen (0-100)
}
export interface Invoice {
  id: string;
  number: string;
  projectId: string;
  lines: InvoiceLine[];
  amount: number; // computed from lines
  paid: number;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  notes?: string;
  ppnGlobal?: boolean; // if true, apply PPN to all lines
  discountGlobal?: number; // global discount percent
}

export type TxType = "masuk" | "keluar";
export type TxCategory =
  | "pembayaran_invoice"
  | "biaya_proyek"
  | "biaya_non_proyek"
  | "gaji_bulanan"
  | "gaji_freelance"
  | "modal"
  | "lain_lain";
export interface CashTx {
  id: string;
  date: string;
  type: TxType;
  category: TxCategory;
  amount: number;
  description: string;
  projectId?: string;
  invoiceId?: string;
  employeeId?: string;
}

export type ItemCondition = "baik" | "rusak_ringan" | "rusak_berat" | "hilang";
export interface InventoryItem {
  id: string;
  code: string;
  name: string;
  category: string;
  qty: number; // total
  available: number; // current available
  unitValue: number;
  condition: ItemCondition;
}

export type CheckoutStatus = "dipinjam" | "selesai" | "sebagian_dikembalikan" | "telat";
export interface CheckoutLine {
  itemId: string;
  qty: number;
  returnedQty: number;
  damagedQty: number;
  lostQty: number;
}
export interface Checkout {
  id: string;
  number: string;
  projectId: string;
  picEmployeeId: string;
  checkoutDate: string;
  expectedReturnDate: string;
  actualReturnDate?: string;
  lines: CheckoutLine[];
  status: CheckoutStatus;
  notes?: string;
}
