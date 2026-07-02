import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { getInsights } from '../services/api';
import { useSession } from '../hooks/useSession';
import type { AIInsightResponse } from '../types';
import PageHeader from '../components/PageHeader';
import { SkeletonCard } from '../components/Skeleton';

interface InsightSectionProps {
  emoji: string;
  title: string;
  content: string;
  color: string;
  delay?: number;
}

function InsightSection({ emoji, title, content, color, delay = 0 }: InsightSectionProps) {
  if (!content || content.startsWith('[AI content unavailable')) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="card p-6"
    >
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">{emoji}</span>
        <h3 className="font-semibold text-sm" style={{ color }}>
          {title}
        </h3>
      </div>
      <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--color-text)' }}>
        {content}
      </p>
    </motion.div>
  );
}

export default function InsightsPage() {
  const { sessionId } = useSession();
  const [data, setData] = useState<AIInsightResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchInsights = async () => {
    if (!sessionId) return;
    setLoading(true);
    try {
      const result = await getInsights(sessionId);
      setData(result);
    } catch {
      toast.error('Failed to generate insights. Check your API key.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchInsights(); }, [sessionId]);

  const sections = data ? [
    { emoji: '📖', title: 'Group Summary', content: data.group_summary, color: '#6C63FF' },
    { emoji: '🌟', title: 'Conversation Highlights', content: data.conversation_highlights, color: '#FBBF24' },
    { emoji: '😄', title: 'Funny Observations', content: data.funny_observations, color: '#FF6584' },
    { emoji: '🤝', title: 'Group Dynamics', content: data.relationship_dynamics, color: '#43E97B' },
    { emoji: '📅', title: 'Monthly Summary', content: data.monthly_summary, color: '#38BDF8' },
    { emoji: '🧠', title: 'Personality Analysis', content: data.personality_analysis, color: '#A78BFA' },
  ] : [];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
        <PageHeader
          title="AI Insights"
          emoji="🤖"
          subtitle="AI-generated analysis of your chat. For entertainment only."
          badge="AI Generated"
        />
        <button
          onClick={fetchInsights}
          disabled={loading}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all sm:mt-1 shrink-0"
          style={{
            background: 'rgba(108, 99, 255, 0.1)',
            color: 'var(--color-primary)',
            border: '1px solid rgba(108, 99, 255, 0.2)',
          }}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Generating...' : 'Regenerate'}
        </button>
      </div>

      {/* Disclaimer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mb-6 p-4 rounded-xl flex items-start gap-3"
        style={{ background: 'rgba(108, 99, 255, 0.05)', border: '1px solid rgba(108, 99, 255, 0.15)' }}
      >
        <Brain size={18} style={{ color: 'var(--color-primary)', flexShrink: 0, marginTop: 2 }} />
        <div>
          <p className="text-sm font-semibold mb-1" style={{ color: 'var(--color-primary)' }}>
            AI Entertainment Disclaimer
          </p>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {data?.disclaimer || 'All AI-generated content is for entertainment based on observable chat patterns. Not factual psychological analysis.'}
          </p>
        </div>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} rows={4} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {sections.map(({ emoji, title, content, color }, i) => (
            <InsightSection
              key={title}
              emoji={emoji}
              title={title}
              content={content}
              color={color}
              delay={i * 0.1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
