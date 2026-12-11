import { create } from 'zustand';

interface GlobalFilterState {
  academicYearId: string;
  dateRange: '7d' | '30d' | '90d' | '1y' | 'all';
  setAcademicYearId: (id: string) => void;
  setDateRange: (range: '7d' | '30d' | '90d' | '1y' | 'all') => void;
}

export const useGlobalFilterStore = create<GlobalFilterState>((set) => ({
  academicYearId: '',
  dateRange: '1y',
  setAcademicYearId: (academicYearId) => set({ academicYearId }),
  setDateRange: (dateRange) => set({ dateRange }),
}));
