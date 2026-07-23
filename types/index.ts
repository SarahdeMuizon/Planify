export type EmployeeRole = 'employee' | 'admin';

export interface Employee {
  id: number;
  name: string;
  color: string;
  role: EmployeeRole;
  contract_start: string | null;
  contract_end: string | null;
  access_token: string;
  created_at: string;
  hotel_id: number;
}

export type TimeclockType = 'arrival' | 'departure' | 'arrival2' | 'departure2';

export interface TimeclockEntry {
  id: number;
  employee_id: number;
  date: string;         // YYYY-MM-DD
  type: TimeclockType;
  clocked_at: string;   // HH:MM
  created_at: string;
}

export interface ScheduleTemplate {
  id: number;
  employee_id: number;
  day_of_week: number; // 0=Lundi ... 6=Dimanche
  start_time: string | null;
  end_time: string | null;
  start_time2: string | null;
  end_time2: string | null;
}

export interface ScheduleException {
  id: number;
  employee_id: number;
  date: string; // YYYY-MM-DD
  start_time: string | null;
  end_time: string | null;
  start_time2: string | null;
  end_time2: string | null;
  note: string | null;
}

export type LeaveType = 'cp' | 'cm';

export interface DaySchedule {
  start_time: string | null;
  end_time: string | null;
  start_time2: string | null;
  end_time2: string | null;
  is_off: boolean;
  is_exception: boolean;
  is_leave: boolean;          // true for CP or CM
  leave_type: LeaveType | null;
  note?: string | null;
  hours: number;
}

export interface PaidLeave {
  id: number;
  employee_id: number;
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  leave_type: LeaveType;
  note: string | null;
  created_at: string;
}

export interface EmployeeWeek {
  employee: Employee;
  days: Record<string, DaySchedule>;
  totalHours: number;
}

export interface MonthStats {
  employee: Employee;
  totalHours: number;
  weeklyBreakdown: Record<string, number>;
}

// Palette assortie au thème bleu marine → violet foncé de l'app (tons saturés, pas pastel)
export const EMPLOYEE_COLORS = [
  '#818CF8', // indigo
  '#60A5FA', // bleu
  '#38BDF8', // bleu ciel
  '#22D3EE', // cyan
  '#A78BFA', // violet
  '#8B5CF6', // violet profond
  '#C084FC', // mauve
  '#E879F9', // fuchsia
  '#F472B6', // rose vif
  '#A5B4FC', // indigo clair
];

export const DAYS_FR = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const DAYS_FULL_FR = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
