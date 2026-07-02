import axios from 'axios';
import type {
  UploadResponse,
  DashboardStats,
  ParticipantCard,
  AnalyticsData,
  RoastsResponse,
  AwardsResponse,
  TimelineResponse,
  AIInsightResponse,
  SearchResult,
  ExportResponse,
} from '../types';

const BASE_URL = '/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 120_000, // 2 min for AI endpoints
});

// ── Upload ────────────────────────────────────────────────────────────────────

export const uploadChat = async (file: File): Promise<UploadResponse> => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post<UploadResponse>('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

// ── Dashboard ─────────────────────────────────────────────────────────────────

export const getDashboard = async (sessionId: string): Promise<DashboardStats> => {
  const res = await api.get<DashboardStats>(`/dashboard/${sessionId}`);
  return res.data;
};

// ── Participants ──────────────────────────────────────────────────────────────

export const getParticipants = async (sessionId: string): Promise<ParticipantCard[]> => {
  const res = await api.get<ParticipantCard[]>(`/participants/${sessionId}`);
  return res.data;
};

// ── Analytics ─────────────────────────────────────────────────────────────────

export const getAnalytics = async (sessionId: string): Promise<AnalyticsData> => {
  const res = await api.get<AnalyticsData>(`/analytics/${sessionId}`);
  return res.data;
};

// ── Roasts ────────────────────────────────────────────────────────────────────

export const getRoasts = async (sessionId: string): Promise<RoastsResponse> => {
  const res = await api.get<RoastsResponse>(`/roasts/${sessionId}`);
  return res.data;
};

// ── Awards ────────────────────────────────────────────────────────────────────

export const getAwards = async (sessionId: string): Promise<AwardsResponse> => {
  const res = await api.get<AwardsResponse>(`/awards/${sessionId}`);
  return res.data;
};

// ── Timeline ──────────────────────────────────────────────────────────────────

export const getTimeline = async (
  sessionId: string,
  page: number = 1,
  pageSize: number = 50,
  sender?: string,
  messageType?: string,
): Promise<TimelineResponse> => {
  const params: Record<string, string | number> = { page, page_size: pageSize };
  if (sender) params.sender = sender;
  if (messageType) params.message_type = messageType;
  const res = await api.get<TimelineResponse>(`/timeline/${sessionId}`, { params });
  return res.data;
};

// ── AI Insights ───────────────────────────────────────────────────────────────

export const getInsights = async (sessionId: string): Promise<AIInsightResponse> => {
  const res = await api.get<AIInsightResponse>(`/insights/${sessionId}`);
  return res.data;
};

// ── Search ────────────────────────────────────────────────────────────────────

export const searchMessages = async (
  sessionId: string,
  query: string,
  searchType: string = 'keyword',
  page: number = 1,
): Promise<SearchResult> => {
  const res = await api.get<SearchResult>(`/search/${sessionId}`, {
    params: { q: query, search_type: searchType, page },
  });
  return res.data;
};

// ── Export ────────────────────────────────────────────────────────────────────

export const exportReport = async (
  sessionId: string,
  options: {
    include_roasts?: boolean;
    include_awards?: boolean;
    include_charts?: boolean;
    include_profiles?: boolean;
    include_ai_summary?: boolean;
  },
): Promise<ExportResponse> => {
  const res = await api.post<ExportResponse>(`/export/${sessionId}`, options);
  return res.data;
};

// ── Health ────────────────────────────────────────────────────────────────────

export const healthCheck = async (): Promise<{ status: string }> => {
  const res = await axios.get('/health');
  return res.data;
};

export default api;
