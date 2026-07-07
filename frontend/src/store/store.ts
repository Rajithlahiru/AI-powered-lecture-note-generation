import { create } from "zustand";
import { api, User, Lecture, LectureDetail, SearchResult } from "../lib/api";

interface AppState {
  user: User | null;
  isAuthenticated: boolean;
  lectures: Lecture[];
  activeLecture: LectureDetail | null;
  searchResults: SearchResult[];
  searchQuery: string;
  loading: boolean;
  error: string | null;

  // Authentication actions
  setUser: (user: User | null) => void;
  loginUser: (email: string, password: string) => Promise<void>;
  registerUser: (email: string, password: string) => Promise<void>;
  logoutUser: () => void;
  checkAuth: () => Promise<void>;

  // Lectures actions
  fetchLectures: () => Promise<void>;
  fetchLectureDetails: (id: number) => Promise<void>;
  deleteLecture: (id: number) => Promise<void>;
  addLectureToList: (lecture: Lecture) => void;
  updateLectureStatusInList: (id: number, status: Lecture["status"]) => void;

  // Search actions
  setSearchQuery: (query: string) => void;
  executeSearch: (query: string, lectureId?: number) => Promise<void>;
  clearSearch: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  lectures: [],
  activeLecture: null,
  searchResults: [],
  searchQuery: "",
  loading: false,
  error: null,

  setUser: (user) => set({ user, isAuthenticated: !!user }),

  loginUser: async (email, password) => {
    set({ loading: true, error: null });
    try {
      await api.login(email, password);
      const user = await api.getMe();
      set({ user, isAuthenticated: true, loading: false });
    } catch (err: any) {
      set({ error: err.message || "Failed to login", loading: false });
      throw err;
    }
  },

  registerUser: async (email, password) => {
    set({ loading: true, error: null });
    try {
      await api.register(email, password);
      // Automatically login after registration
      await api.login(email, password);
      const user = await api.getMe();
      set({ user, isAuthenticated: true, loading: false });
    } catch (err: any) {
      set({ error: err.message || "Registration failed", loading: false });
      throw err;
    }
  },

  logoutUser: () => {
    api.clearToken();
    set({ user: null, isAuthenticated: false, lectures: [], activeLecture: null, searchResults: [] });
  },

  checkAuth: async () => {
    if (!api.isAuthenticated()) {
      set({ user: null, isAuthenticated: false });
      return;
    }
    try {
      const user = await api.getMe();
      set({ user, isAuthenticated: true });
    } catch (err) {
      api.clearToken();
      set({ user: null, isAuthenticated: false });
    }
  },

  fetchLectures: async () => {
    set({ loading: true, error: null });
    try {
      const lectures = await api.getLectures();
      set({ lectures, loading: false });
    } catch (err: any) {
      set({ error: err.message || "Failed to load lectures", loading: false });
    }
  },

  fetchLectureDetails: async (id) => {
    set({ loading: true, error: null });
    try {
      const activeLecture = await api.getLectureDetails(id);
      set({ activeLecture, loading: false });
    } catch (err: any) {
      set({ error: err.message || "Failed to load lecture details", loading: false });
      throw err;
    }
  },

  deleteLecture: async (id) => {
    try {
      await api.deleteLecture(id);
      set((state) => ({
        lectures: state.lectures.filter((l) => l.id !== id),
        activeLecture: state.activeLecture?.id === id ? null : state.activeLecture,
      }));
    } catch (err: any) {
      set({ error: err.message || "Failed to delete lecture" });
      throw err;
    }
  },

  addLectureToList: (lecture) => {
    set((state) => ({
      lectures: [lecture, ...state.lectures],
    }));
  },

  updateLectureStatusInList: (id, status) => {
    set((state) => ({
      lectures: state.lectures.map((l) => (l.id === id ? { ...l, status } : l)),
      activeLecture: state.activeLecture?.id === id ? { ...state.activeLecture, status } : state.activeLecture,
    }));
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  executeSearch: async (query, lectureId) => {
    if (!query.trim()) {
      set({ searchResults: [], searchQuery: "" });
      return;
    }
    set({ loading: true, error: null, searchQuery: query });
    try {
      const response = await api.search(query, lectureId);
      set({ searchResults: response.results, loading: false });
    } catch (err: any) {
      set({ error: err.message || "Search failed", loading: false });
    }
  },

  clearSearch: () => set({ searchResults: [], searchQuery: "" }),
}));
