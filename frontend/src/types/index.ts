// API types matching backend schemas

export interface UploadResponse {
  session_id: string;
  message: string;
  status: string;
  total_messages: number;
  total_participants: number;
  participants: string[];
}

export interface DashboardStats {
  total_messages: number;
  total_participants: number;
  most_active_participant: string;
  least_active_participant: string;
  longest_message_sender: string;
  longest_message_chars: number;
  avg_message_length: number;
  avg_response_time_minutes: number | null;
  total_links: number;
  total_media: number;
  total_deleted: number;
  most_active_day: string;
  most_active_hour: number;
  chat_duration_days: number;
  messages_per_day: number;
  start_date: string;
  end_date: string;
  chat_type: string;
  filename: string;
}

export interface ParticipantCard {
  name: string;
  total_messages: number;
  percentage: number;
  avg_message_length: number;
  longest_message: number;
  total_words: number;
  total_emojis: number;
  total_links: number;
  total_media: number;
  total_deleted: number;
  favorite_emoji: string | null;
  most_used_words: { word: string; count: number }[];
  avg_reply_time_minutes: number | null;
  most_active_hour: number | null;
  most_active_weekday: string | null;
  ai_nickname: string | null;
  personality_summary: string | null;
  top_topics: string[];
}

export interface ChartEntry {
  name: string;
  value: number;
}

export interface HeatmapEntry {
  day: string;
  hour: number;
  count: number;
}

export interface AnalyticsData {
  messages_per_day: ChartEntry[];
  messages_per_hour: ChartEntry[];
  messages_per_weekday: ChartEntry[];
  messages_per_month: ChartEntry[];
  messages_per_participant: ChartEntry[];
  heatmap: HeatmapEntry[];
  emoji_frequency: ChartEntry[];
  word_frequency: ChartEntry[];
  reply_time_comparison: ChartEntry[];
  conversation_starters: ChartEntry[];
}

export interface RoastItem {
  participant: string;
  roast: string;
  emoji: string;
  disclaimer: string;
}

export interface RoastsResponse {
  roasts: RoastItem[];
  group_roast: string;
  disclaimer: string;
}

export interface AwardItem {
  participant: string;
  award_title: string;
  award_description: string;
  emoji: string;
  reason: string;
  disclaimer: string;
}

export interface AwardsResponse {
  awards: AwardItem[];
  disclaimer: string;
}

export interface TimelineMessage {
  timestamp: string;
  sender: string;
  content: string;
  message_type: string;
}

export interface TimelineResponse {
  messages: TimelineMessage[];
  total: number;
  page: number;
  page_size: number;
}

export interface AIInsightResponse {
  group_summary: string;
  personality_analysis: string;
  conversation_highlights: string;
  monthly_summary: string;
  funny_observations: string;
  relationship_dynamics: string;
  disclaimer: string;
}

export interface SearchResult {
  messages: TimelineMessage[];
  total: number;
  query: string;
}

export interface ExportResponse {
  download_url: string;
  filename: string;
  size_bytes: number;
}
