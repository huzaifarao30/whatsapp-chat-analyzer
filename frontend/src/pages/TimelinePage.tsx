import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import { getTimeline, getParticipants } from '../services/api';
import { useSession } from '../hooks/useSession';
import type { TimelineResponse, TimelineMessage, ParticipantCard } from '../types';
import PageHeader from '../components/PageHeader';

const MSG_TYPE_COLORS: Record<string, string> = {
  text: 'var(--color-text)',
  link: '#38BDF8',
  media: '#FBBF24',
  deleted: '#F87171',
  system: 'var(--color-text-muted)',
};

const MSG_TYPE_BADGE: Record<string, string> = {
  text: '',
  link: '🔗',
  media: '📎',
  deleted: '🗑',
  system: 'ℹ️',
};

function MessageBubble({ msg, senderColor }: { msg: TimelineMessage; senderColor: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex gap-3 mb-3"
    >
      {/* Avatar */}
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
        style={{ background: `${senderColor}25`, color: senderColor, border: `1px solid ${senderColor}40` }}
      >
        {msg.sender.charAt(0).toUpperCase()}
      </div>

      {/* Message */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-xs font-semibold" style={{ color: senderColor }}>
            {msg.sender}
          </span>
          {MSG_TYPE_BADGE[msg.message_type] && (
            <span className="text-xs">{MSG_TYPE_BADGE[msg.message_type]}</span>
          )}
          <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {new Date(msg.timestamp).toLocaleString()}
          </span>
        </div>
        <div
          className="text-sm px-3 py-2 rounded-xl rounded-tl-sm inline-block max-w-full break-words"
          style={{
            background: msg.message_type === 'deleted'
              ? 'rgba(248, 113, 113, 0.06)'
              : msg.message_type === 'system'
              ? 'rgba(255, 255, 255, 0.02)'
              : 'var(--color-bg-hover)',
            color: MSG_TYPE_COLORS[msg.message_type] || 'var(--color-text)',
            border: '1px solid var(--color-border)',
            fontStyle: msg.message_type === 'deleted' ? 'italic' : 'normal',
            opacity: msg.message_type === 'system' ? 0.6 : 1,
          }}
        >
          {msg.content}
        </div>
      </div>
    </motion.div>
  );
}

const COLORS = ['#6C63FF', '#FF6584', '#43E97B', '#FF9F43', '#38BDF8', '#A78BFA', '#34D399', '#FBBF24'];

export default function TimelinePage() {
  const { sessionId } = useSession();
  const [timeline, setTimeline] = useState<TimelineResponse | null>(null);
  const [participants, setParticipants] = useState<ParticipantCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filterSender, setFilterSender] = useState('');
  const [filterType, setFilterType] = useState('');
  const topRef = useRef<HTMLDivElement>(null);

  const senderColorMap: Record<string, string> = {};
  participants.forEach((p, i) => {
    senderColorMap[p.name] = COLORS[i % COLORS.length];
  });

  useEffect(() => {
    if (!sessionId) return;
    getParticipants(sessionId).then(setParticipants).catch(() => {});
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    setLoading(true);
    getTimeline(sessionId, page, 60, filterSender || undefined, filterType || undefined)
      .then(setTimeline)
      .catch(() => toast.error('Failed to load timeline.'))
      .finally(() => setLoading(false));
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessionId, page, filterSender, filterType]);

  const totalPages = timeline ? Math.ceil(timeline.total / 60) : 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div ref={topRef} />
      <PageHeader
        title="Timeline"
        emoji="💬"
        subtitle={timeline ? `${timeline.total.toLocaleString()} messages` : ''}
        badge="Messages"
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex items-center gap-2">
          <Filter size={14} style={{ color: 'var(--color-text-muted)' }} />
          <select
            value={filterSender}
            onChange={(e) => { setFilterSender(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl text-sm appearance-none"
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            <option value="">All participants</option>
            {participants.map((p) => (
              <option key={p.name} value={p.name}>{p.name}</option>
            ))}
          </select>
        </div>

        <select
          value={filterType}
          onChange={(e) => { setFilterType(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-xl text-sm appearance-none"
          style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            color: 'var(--color-text)',
          }}
        >
          <option value="">All types</option>
          <option value="text">Text</option>
          <option value="media">Media</option>
          <option value="link">Links</option>
          <option value="deleted">Deleted</option>
        </select>
      </div>

      {/* Messages */}
      <div className="card p-6 mb-4">
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <div className="skeleton w-7 h-7 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3 w-32" />
                  <div className="skeleton h-10 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          timeline?.messages.map((msg, i) => (
            <MessageBubble
              key={i}
              msg={msg}
              senderColor={senderColorMap[msg.sender] || '#6C63FF'}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-2 rounded-xl transition-all disabled:opacity-40"
            style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}
          >
            <ChevronLeft size={16} style={{ color: 'var(--color-text)' }} />
          </button>
          <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="p-2 rounded-xl transition-all disabled:opacity-40"
            style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}
          >
            <ChevronRight size={16} style={{ color: 'var(--color-text)' }} />
          </button>
        </div>
      )}
    </div>
  );
}
