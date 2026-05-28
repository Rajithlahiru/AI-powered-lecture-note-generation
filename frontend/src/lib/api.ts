// TypeScript type declarations for API payloads

export interface User {
  id: number;
  email: string;
  created_at: string;
}

export interface Lecture {
  id: number;
  title: string;
  file_path: string;
  duration: number | null;
  status: "PENDING" | "TRANSCRIBING" | "ANALYZING" | "COMPLETED" | "FAILED";
  user_id: number;
  created_at: string;
  updated_at: string;
}

export interface TranscriptSegment {
  start: number;
  end: number;
  speaker: string;
  text: string;
}

export interface Transcript {
  id: number;
  lecture_id: number;
  full_text: string;
  segments: TranscriptSegment[];
  created_at: string;
}

export interface ProcessingJob {
  id: number;
  lecture_id: number;
  step: "UPLOAD" | "TRANSCRIBE" | "ANALYZE" | "COMPLETED" | "FAILED";
  progress: number;
  error_message: string | null;
  updated_at: string;
}

export interface Topic {
  id: number;
  lecture_id: number;
  title: string;
  content: string;
  start_time: number | null;
  end_time: number | null;
  section_hierarchy: { module: string } | null;
  created_at: string;
}

export interface ExamQuestion {
  question: string;
  answer: string;
}

export interface Flashcard {
  question: string;
  answer: string;
}

export interface Summary {
  id: number;
  lecture_id: number;
  brief_summary: string;
  key_takeaways: string[];
  exam_questions: ExamQuestion[];
  flashcards: Flashcard[];
  created_at: string;
}

export interface GeneratedNote {
  id: number;
  lecture_id: number;
  content: string;
  study_materials: any;
  created_at: string;
}

export interface LectureDetail extends Lecture {
  transcript: Transcript | null;
  generated_notes: GeneratedNote | null;
  topics: Topic[];
  summaries: Summary | null;
  processing_jobs: ProcessingJob[];
}

export interface SearchResult {
  lecture_id: number;
  lecture_title: string;
  match_type: "title" | "transcript" | "notes";
  topic_id: number | null;
  topic_title: string | null;
  matched_text: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
}

// Client API implementation
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TOKEN_KEY = "lecture_generator_token";

class ApiClient {
  private getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(TOKEN_KEY);
  }

  setToken(token: string): void {
    if (typeof window !== "undefined") {
      localStorage.setItem(TOKEN_KEY, token);
    }
  }

  clearToken(): void {
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers = new Headers(options.headers || {});

    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const config = {
      ...options,
      headers,
    };

    const response = await fetch(`${API_URL}/api${endpoint}`, config);

    if (response.status === 401) {
      this.clearToken();
      if (typeof window !== "undefined" && window.location.pathname !== "/login" && window.location.pathname !== "/") {
        window.location.href = "/login";
      }
      throw new Error("Unauthorized session. Please login again.");
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: "Unknown API error occurred" }));
      throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
    }

    if (response.status === 204) {
      return {} as T;
    }

    return response.json();
  }

  // --- Auth endpoints ---
  async login(email: string, password: string): Promise<{ access_token: string }> {
    const params = new URLSearchParams();
    params.append("username", email);
    params.append("password", password);

    const data = await this.request<{ access_token: string }>("/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    this.setToken(data.access_token);
    return data;
  }

  async register(email: string, password: string): Promise<User> {
    return this.request<User>("/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });
  }

  async getMe(): Promise<User> {
    return this.request<User>("/auth/me");
  }

  // --- Lecture endpoints ---
  async getLectures(): Promise<Lecture[]> {
    return this.request<Lecture[]>("/lectures/");
  }

  async uploadLecture(
    title: string,
    file: File,
    onProgress?: (progress: number) => void
  ): Promise<Lecture> {
    const token = this.getToken();
    const formData = new FormData();
    formData.append("title", title);
    formData.append("file", file);

    return new Promise<Lecture>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_URL}/api/lectures/upload`);
      
      if (token) {
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      }

      // Track progress
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const percentComplete = Math.round((event.loaded / event.total) * 100);
          onProgress(percentComplete);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response = JSON.parse(xhr.responseText);
            resolve(response);
          } catch (e) {
            reject(new Error("Failed to parse server upload response."));
          }
        } else {
          try {
            const error = JSON.parse(xhr.responseText);
            reject(new Error(error.detail || `Upload failed with status: ${xhr.status}`));
          } catch (e) {
            reject(new Error(`Upload failed with status: ${xhr.status}`));
          }
        }
      };

      xhr.onerror = () => {
        reject(new Error("Network connection error during upload."));
      };

      xhr.send(formData);
    });
  }

  async getLectureDetails(id: number): Promise<LectureDetail> {
    return this.request<LectureDetail>(`/lectures/${id}`);
  }

  async getLectureStatus(id: number): Promise<ProcessingJob> {
    return this.request<ProcessingJob>(`/lectures/${id}/status`);
  }

  async deleteLecture(id: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/lectures/${id}`, {
      method: "DELETE",
    });
  }

  // --- Notes endpoints ---
  async getNotes(lectureId: number): Promise<GeneratedNote> {
    return this.request<GeneratedNote>(`/notes/${lectureId}`);
  }

  getExportUrl(lectureId: number, format: "markdown" | "pdf"): string {
    const token = this.getToken() || "";
    return `${API_URL}/api/notes/${lectureId}/export?format=${format}&token=${token}`;
  }

  // --- Search endpoints ---
  async search(query: string, lectureId?: number): Promise<SearchResponse> {
    let url = `/search/?query=${encodeURIComponent(query)}`;
    if (lectureId) {
      url += `&lecture_id=${lectureId}`;
    }
    return this.request<SearchResponse>(url);
  }
}

export const api = new ApiClient();
