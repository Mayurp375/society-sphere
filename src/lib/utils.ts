
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format, differenceInMinutes, differenceInHours, isSameDay, parseISO } from "date-fns"
import { Attendance } from "./database.types";
import { User, UserRole } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return "N/A";
  try {
    return format(new Date(dateString), "dd MMM yyyy");
  } catch (error) {
    console.error("Error formatting date:", error);
    return dateString;
  }
}

export function calculateDaysLeft(maturityDate: string | null | undefined): number {
  if (!maturityDate) return 0;
  try {
    const today = new Date();
    const maturity = new Date(maturityDate);
    const diffTime = maturity.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  } catch (error) {
    console.error("Error calculating days left:", error);
    return 0;
  }
}

// Calculate total working hours for a day with multiple check-ins/outs
export function calculateTotalWorkingHours(records: Attendance[]): {
  totalMinutes: number;
  firstCheckIn: string | null;
  lastCheckOut: string | null;
} {
  let totalMinutes = 0;
  let firstCheckIn: string | null = null;
  let lastCheckOut: string | null = null;

  if (!records.length) {
    return { totalMinutes, firstCheckIn, lastCheckOut };
  }

  // Sort records chronologically by clock_in time
  const sortedRecords = [...records].sort((a, b) => {
    if (!a.clock_in) return 1;
    if (!b.clock_in) return -1;
    return new Date(a.clock_in).getTime() - new Date(b.clock_in).getTime();
  });

  // Find first check-in and last check-out
  sortedRecords.forEach(record => {
    if (record.clock_in) {
      if (!firstCheckIn || new Date(record.clock_in) < new Date(firstCheckIn)) {
        firstCheckIn = record.clock_in;
      }
    }

    if (record.clock_out) {
      if (!lastCheckOut || new Date(record.clock_out) > new Date(lastCheckOut)) {
        lastCheckOut = record.clock_out;
      }
    }
  });

  // Calculate minutes worked for each check-in/out pair
  sortedRecords.forEach(record => {
    if (record.clock_in && record.clock_out) {
      const minutes = differenceInMinutes(
        new Date(record.clock_out),
        new Date(record.clock_in)
      );

      if (minutes > 0) {
        totalMinutes += minutes;
      }
    }
  });

  return { totalMinutes, firstCheckIn, lastCheckOut };
}

// Format working hours from minutes
export function formatWorkingHours(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

// Group attendance records by date
export function groupAttendanceByDate(
  records: Attendance[]
): Record<string, Attendance[]> {
  return records.reduce((acc, record) => {
    const date = record.date;
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(record);
    return acc;
  }, {} as Record<string, Attendance[]>);
}

export function mapStringToUserRole(role: string): UserRole {
  const roleMap: Record<string, UserRole> = {
    SUPER_ADMIN: UserRole.SUPER_ADMIN,
    ADMIN: UserRole.ADMIN,
    MANAGER: UserRole.MANAGER,
    SCT: UserRole.SCT,
    COMMITTEE: UserRole.COMMITTEE,
    MEMBER: UserRole.MEMBER,
  };

  return roleMap[role] ?? UserRole.MEMBER; // Default fallback
}

export function getLogedInUser() {
  const storedUser = sessionStorage.getItem('user') || localStorage.getItem('user');
  if (storedUser) {
    const userData = JSON.parse(storedUser);
    return userData;
  }
}


