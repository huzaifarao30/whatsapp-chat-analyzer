import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, MessageSquare, Zap, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { getParticipants } from '../services/api';
import { useSession } from '../hooks/useSession';
import type { ParticipantCard } from '../types';
import PageHeader from '../components/PageHeader';
import { SkeletonCard } from '../components/Skeleton';

const COLORS = ['#6C63FF', '#FF6584', '#43E97B', '#FF9F43', '#38BDF8', '#A78BFA', '#34D399', '#FBBF24', '#FB923C', '#E879F9'];

function ProfileCard({ participant, index }: { participant: ParticipantCard; index: number }) {
  const color = COLORS[index % COLORS.length];

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.4 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className="card p-6 relative overflow-hidden"
    >
      {/* Background accent */}
      <div
        className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-5 -translate-y-1/2 translate-x-1/2"
        style={{ background: color }}
      />

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold"
            style={{ background: `${color}20`, border: `2px solid ${color}40`, color }}
          >
            {participant.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="font-bold text-sm leading-tight" style={{ color: 'var(--color-text)' }}>
              {participant.name}
            </h3>
            {participant.ai_nickname && (
              <span
                className="text-xs px-2 py-0.5 rounded-full"
                style={{ background: `${color}18`, color, border: `1px solid ${color}30` }}
              >
                {participant.ai_nickname}
              </span>
            )}
          </div>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold" style={{ color }}>
            {participant.percentage}%
          </span>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>of chat</p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        {[
          { label: 'Messages', value: participant.total_messages.toLocaleString(), icon: <MessageSquare size={12} /> },
          { label: 'Avg Length', value: `${participant.avg_message_length}c`, icon: <Zap size={12} /> },
          { label: 'Reply Time', value: participant.avg_reply_time_minutes ? `${participant.avg_reply_time_minutes}m` : '—', icon: <Clock size={12} /> },
        ].map(({ label, value, icon }) => (
          <div
            key={label}
            className="p-2 rounded-lg text-center"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--color-border)' }}
          >
            <div className="flex justify-center mb-1" style={{ color: 'var(--color-text-muted)' }}>{icon}</div>
            <p className="text-sm font-bold" style={{ color: 'var(--color-text)' }}>{value}</p>
            <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{label}</p>
          </div>
        ))}
      </div>

      {/* Activity */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          ⏰ Most active: {participant.most_active_hour != null ? `${participant.most_active_hour}:00` : '—'}
        </span>
        <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          📅 {participant.most_active_weekday || '—'}
        </span>
      </div>

      {/* Favorite emoji */}
      {participant.favorite_emoji && (
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Fav emoji:</span>
          <span className="text-xl">{participant.favorite_emoji}</span>
        </div>
      )}

      {/* Top words */}
      {participant.most_used_words?.length > 0 && (
        <div>
          <p className="text-xs mb-2" style={{ color: 'var(--color-text-muted)' }}>Top words:</p>
          <div className="flex flex-wrap gap-1">
            {participant.most_used_words.slice(0, 6).map((w) => (
              <span
                key={w.word}
                className="px-2 py-0.5 rounded-full text-xs"
                style={{ background: `${color}12`, color, border: `1px solid ${color}25` }}
              >
                {w.word}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* AI Personality */}
      {participant.personality_summary && (
        <div
          className="mt-4 p-3 rounded-lg"
          style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--color-border)' }}
        >
          <div className="flex items-center gap-1 mb-1">
            <Star size={10} style={{ color: '#FBBF24' }} />
            <span className="text-xs font-semibold" style={{ color: '#FBBF24' }}>AI Personality</span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
            {participant.personality_summary}
          </p>
          <p className="text-xs mt-1 italic" style={{ color: '#8888AA', opacity: 0.6 }}>
            For entertainment only.
          </p>
        </div>
      )}
    </motion.div>
  );
}

export default function ParticipantsPage() {
  const { sessionId } = useSession();
  const [participants, setParticipants] = useState<ParticipantCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    getParticipants(sessionId)
      .then(setParticipants)
      .catch(() => toast.error('Failed to load participants.'))
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <PageHeader title="Profiles" emoji="👥" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} rows={5} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Participant Profiles"
        emoji="👥"
        subtitle={`${participants.length} participants analyzed`}
        badge="Profiles"
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {participants.map((p, i) => (
          <ProfileCard key={p.name} participant={p} index={i} />
        ))}
      </div>
    </div>
  );
}
