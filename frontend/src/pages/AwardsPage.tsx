import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { getAwards } from '../services/api';
import { useSession } from '../hooks/useSession';
import type { AwardsResponse, AwardItem } from '../types';
import PageHeader from '../components/PageHeader';
import { SkeletonCard } from '../components/Skeleton';

const AWARD_COLORS = [
  '#FBBF24', '#43E97B', '#6C63FF', '#FF6584', '#38BDF8',
  '#A78BFA', '#34D399', '#FB923C', '#E879F9', '#6EE7B7',
];

function AwardCard({ award, index }: { award: AwardItem; index: number }) {
  const color = AWARD_COLORS[index % AWARD_COLORS.length];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.4, type: 'spring', stiffness: 200 }}
      whileHover={{ y: -4, scale: 1.02, transition: { duration: 0.15 } }}
      className="card p-6 relative text-center overflow-hidden"
    >
      {/* Sparkle BG */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${color}, transparent 70%)`,
        }}
      />

      {/* Trophy emoji */}
      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: index * 0.07 + 0.2, type: 'spring', stiffness: 300 }}
        className="text-4xl mb-3"
      >
        {award.emoji || '🏆'}
      </motion.div>

      {/* Award title */}
      <h3 className="font-bold text-base mb-1" style={{ color }}>
        {award.award_title}
      </h3>

      {/* Recipient */}
      <div
        className="inline-block px-3 py-1 rounded-full text-xs font-semibold mb-3"
        style={{ background: `${color}18`, color, border: `1px solid ${color}30` }}
      >
        👤 {award.participant}
      </div>

      {/* Description */}
      <p className="text-sm leading-relaxed mb-3" style={{ color: 'var(--color-text)' }}>
        {award.award_description}
      </p>

      {/* Reason */}
      <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
        📊 {award.reason}
      </p>

      {/* Disclaimer */}
      <p className="text-xs mt-3 italic" style={{ color: '#8888AA', opacity: 0.5 }}>
        For entertainment only.
      </p>
    </motion.div>
  );
}

export default function AwardsPage() {
  const { sessionId } = useSession();
  const [data, setData] = useState<AwardsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    getAwards(sessionId)
      .then(setData)
      .catch(() => toast.error('Failed to load awards.'))
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <PageHeader title="Wholesome Awards" emoji="🏆" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} rows={4} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Wholesome Awards 🏆"
        emoji=""
        subtitle="Celebrating every participant's unique contribution"
        badge="Entertainment Only"
      />

      {/* Disclaimer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mb-6 p-4 rounded-xl"
        style={{ background: 'rgba(67, 233, 123, 0.05)', border: '1px solid rgba(67, 233, 123, 0.15)' }}
      >
        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          🌟 {data?.disclaimer || 'Generated for entertainment based on observable chat patterns.'}
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {data?.awards?.map((award, i) => (
          <AwardCard key={`${award.participant}-${i}`} award={award} index={i} />
        ))}
      </div>
    </div>
  );
}
