import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import type {
  AcademicYear,
  Announcement,
  AuditLog,
  Course,
  Department,
  Faculty,
  FeeStructure,
  FeeTransaction,
  PaginatedResult,
  Program,
  Student,
  StudentFeeLedger,
  User,
} from '../types';

export function useAcademicYears() {
  return useQuery({
    queryKey: ['academic-years'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: AcademicYear[] }>('/academics/academic-years');
      return data.data;
    },
  });
}

export function useDepartments() {
  return useQuery({
    queryKey: ['departments'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: Department[] }>('/academics/departments');
      return data.data;
    },
  });
}

export function usePrograms(departmentId?: string) {
  return useQuery({
    queryKey: ['programs', departmentId],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: Program[] }>('/academics/programs', {
        params: departmentId ? { departmentId } : undefined,
      });
      return data.data;
    },
  });
}

export function useCourses(filters?: { departmentId?: string; programId?: string }) {
  return useQuery({
    queryKey: ['courses', filters],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: Course[] }>('/academics/courses', {
        params: filters,
      });
      return data.data;
    },
  });
}

export function useDashboard(academicYearId?: string) {
  return useQuery({
    queryKey: ['dashboard', academicYearId],
    staleTime: 60_000,
    queryFn: async () => {
      const { data } = await apiClient.get('/dashboard', {
        params: academicYearId ? { academicYearId } : undefined,
      });
      return data.data;
    },
  });
}

export function useStudents(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: ['students', params],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: PaginatedResult<Student> }>('/students', {
        params,
      });
      return data.data;
    },
  });
}

export function useFaculty(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: ['faculty', params],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: PaginatedResult<Faculty> }>('/faculty', {
        params,
      });
      return data.data;
    },
  });
}

export function useFeeStructures(academicYearId?: string) {
  return useQuery({
    queryKey: ['fee-structures', academicYearId],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: FeeStructure[] }>('/fees/structures', {
        params: academicYearId ? { academicYearId } : undefined,
      });
      return data.data;
    },
  });
}

export function useFeeLedgers(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: ['fee-ledgers', params],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: PaginatedResult<StudentFeeLedger> }>(
        '/fees/ledgers',
        { params }
      );
      return data.data;
    },
  });
}

export function useFeeTransactions(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: ['fee-transactions', params],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: PaginatedResult<FeeTransaction> }>(
        '/fees/transactions',
        { params }
      );
      return data.data;
    },
  });
}

export function useAnnouncements(category?: string) {
  return useQuery({
    queryKey: ['announcements', category],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: Announcement[] }>('/communications', {
        params: category ? { category } : undefined,
      });
      return data.data;
    },
  });
}

export function useUsers(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: ['users', params],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: PaginatedResult<User> }>('/users', { params });
      return data.data;
    },
  });
}

export function useAuditLogs(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: ['audit-logs', params],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: PaginatedResult<AuditLog> }>('/audit', {
        params,
      });
      return data.data;
    },
  });
}
