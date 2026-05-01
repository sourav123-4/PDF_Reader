import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PdfFile } from '../types';

const STORAGE_KEY = 'pdf_recent_files';

interface PdfStore {
  recentFiles: PdfFile[];
  nightMode: boolean;
  pendingUri: string | null;
  isExternalOpen: boolean;
  loadFiles: () => Promise<void>;
  addOrUpdateFile: (file: PdfFile) => Promise<void>;
  updatePage: (id: string, page: number) => Promise<void>;
  updateTotalPages: (id: string, total: number) => Promise<void>;
  removeFile: (id: string) => Promise<void>;
  toggleNightMode: () => void;
  setPendingUri: (uri: string | null) => void;
  setIsExternalOpen: (val: boolean) => void;
}

const persist = async (files: PdfFile[]) => {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(files));
};

export const usePdfStore = create<PdfStore>((set, get) => ({
  recentFiles: [],
  nightMode: false,
  pendingUri: null,
  isExternalOpen: false,

  loadFiles: async () => {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) set({ recentFiles: JSON.parse(raw) });
  },

  addOrUpdateFile: async (file) => {
    const existing = get().recentFiles.filter((f) => f.id !== file.id);
    const updated = [file, ...existing];
    set({ recentFiles: updated });
    await persist(updated);
  },

  updatePage: async (id, page) => {
    const updated = get().recentFiles.map((f) =>
      f.id === id ? { ...f, currentPage: page } : f
    );
    set({ recentFiles: updated });
    await persist(updated);
  },

  updateTotalPages: async (id, total) => {
    const updated = get().recentFiles.map((f) =>
      f.id === id ? { ...f, totalPages: total } : f
    );
    set({ recentFiles: updated });
    await persist(updated);
  },

  removeFile: async (id) => {
    const updated = get().recentFiles.filter((f) => f.id !== id);
    set({ recentFiles: updated });
    await persist(updated);
  },

  toggleNightMode: () => set((s) => ({ nightMode: !s.nightMode })),
  setPendingUri: (uri) => set({ pendingUri: uri }),
  setIsExternalOpen: (val) => set({ isExternalOpen: val }),
}));
