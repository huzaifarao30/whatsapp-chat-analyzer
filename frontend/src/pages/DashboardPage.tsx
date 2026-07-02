import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  MessageSquare, Users, TrendingUp, Clock, Link,
  Image, Trash2, Calendar, Zap, Activity, FileText, Timer
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getDashboard } from '../services/api';
import { useSession } from '../hooks/useSession';
import type { DashboardStats } from '../types';
import StatCard from '../components/StatCard';
import PageHeader from '../components/PageHeader';
import { SkeletonCard } from '../components/Skeleton';

const formatHour = (h: number) => {
  const suffix = h >= 12 ? 'PM' : 'AM';
  const display = h % 12 || 12;
  return `${display}:00 ${suffix}`;
};

export default function DashboardPage() {
  const { sessionId, setParticipantCount, setMessageCount } = useSession();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    setLoading(true);
    getDashboard(sessionId)
      .then((data) => {
        setStats(data);
        setParticipantCount(data.total_participants);
        setMessageCount(data.total_messages);
      })
      .catch(() => toast.error('Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <PageHeader title="Dashboard" emoji="📊" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
          {Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} rows={2} />)}
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const statCards = [
    { label: 'Total Messages', value: stats.total_messages, icon: <MessageSquare size={18} />, color: '#6C63FF' },
    { label: 'Participants', value: stats.total_participants, icon: <Users size={18} />, color: '#FF6584' },
    { label: 'Messages Per Day', value: stats.messages_per_day, icon: <TrendingUp size={18} />, color: '#43E97B' },
    { label: 'Chat Duration', value: stats.chat_duration_days, icon: <Calendar size={18} />, color: '#FF9F43', suffix: 'days' },
    { label: 'Avg Message Length', value: `${stats.avg_message_length}`, icon: <FileText size={18} />, color: '#A78BFA', suffix: 'chars' },
    { label: 'Avg Response Time', value: stats.avg_response_time_minutes ? `${stats.avg_response_time_minutes}` : '—', icon: <Timer size={18} />, color: '#38BDF8', suffix: stats.avg_response_time_minutes ? 'min' : '' },
    { label: 'Links Shared', value: stats.total_links, icon: <Link size={18} />, color: '#34D399' },
    { label: 'Media Shared', value: stats.total_media, icon: <Image size={18} />, color: '#FBBF24' },
    { label: 'Deleted Messages', value: stats.total_deleted, icon: <Trash2 size={18} />, color: '#F87171' },
    { label: 'Most Active Hour', value: formatHour(stats.most_active_hour), icon: <Clock size={18} />, color: '#C084FC' },
    { label: 'Most Active Day', value: stats.most_active_day, icon: <Activity size={18} />, color: '#6EE7B7' },
    { label: 'Longest Message', value: stats.longest_message_chars, icon: <Zap size={18} />, color: '#FB923C', suffix: 'chars' },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Dashboard"
        emoji="📊"
        subtitle={`${stats.filename} · ${stats.chat_type === 'group' ? 'Group Chat' : 'Personal Chat'} · ${stats.start_date} → ${stats.end_date}`}
        badge="Overview"
      />

      {/* Stat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 mb-8">
        {statCards.map((card, i) => (
          <StatCard key={card.label} {...card} delay={i * 0.05} />
        ))}
      </div>

      {/* Highlights */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {/* Most Active */}
        <div className="card p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-muted)' }}>
            🏆 Participation Highlights
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Most Active</span>
              <span
                className="px-3 py-1 rounded-full text-xs font-semibold"
                style={{ background: 'rgba(67, 233, 123, 0.12)', color: '#43E97B', border: '1px solid rgba(67, 233, 123, 0.2)' }}
              >
                {stats.most_active_participant}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Least Active</span>
              <span
                className="px-3 py-1 rounded-full text-xs font-semibold"
                style={{ background: 'rgba(248, 113, 113, 0.12)', color: '#F87171', border: '1px solid rgba(248, 113, 113, 0.2)' }}
              >
                {stats.least_active_participant}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Longest Message By</span>
              <span
                className="px-3 py-1 rounded-full text-xs font-semibold"
                style={{ background: 'rgba(251, 191, 36, 0.12)', color: '#FBBF24', border: '1px solid rgba(251, 191, 36, 0.2)' }}
              >
                {stats.longest_message_sender}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Info */}
        <div className="card p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-muted)' }}>
            ℹ️ Quick Info
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Chat Type', value: stats.chat_type === 'group' ? '👥 Group Chat' : '💬 Personal Chat' },
              { label: 'First Message', value: stats.start_date },
              { label: 'Latest Message', value: stats.end_date },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{label}</span>
                <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
