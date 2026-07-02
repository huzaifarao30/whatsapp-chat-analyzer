import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, RefreshCw, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import { getRoasts } from '../services/api';
import { useSession } from '../hooks/useSession';
import type { RoastsResponse, RoastItem } from '../types';
import PageHeader from '../components/PageHeader';
import { SkeletonCard } from '../components/Skeleton';

function RoastCard({ roast, index }: { roast: RoastItem; index: number }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, rotateY: -15 }}
      animate={{ opacity: 1, y: 0, rotateY: 0 }}
      transition={{ delay: index * 0.08, duration: 0.5 }}
      className="relative cursor-pointer"
      onClick={() => setFlipped(!flipped)}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={flipped ? 'back' : 'front'}
          initial={{ opacity: 0, rotateY: 90 }}
          animate={{ opacity: 1, rotateY: 0 }}
          exit={{ opacity: 0, rotateY: -90 }}
          transition={{ duration: 0.25 }}
          className="card p-6 border-l-4"
          style={{
            borderLeftColor: '#FF6584',
            minHeight: 180,
          }}
        >
          {!flipped ? (
            <>
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl"
                  style={{ background: 'rgba(255, 101, 132, 0.1)', border: '1px solid rgba(255, 101, 132, 0.2)' }}
                >
                  {roast.emoji || '🔥'}
                </div>
                <div>
                  <h3 className="font-bold text-sm" style={{ color: 'var(--color-text)' }}>
                    {roast.participant}
                  </h3>
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(255, 101, 132, 0.1)', color: '#FF6584' }}>
                    🔥 Roasted
                  </span>
                </div>
              </div>
              <blockquote className="text-sm leading-relaxed italic" style={{ color: 'var(--color-text)' }}>
                "{roast.roast}"
              </blockquote>
              <p className="text-xs mt-3 flex items-center gap-1" style={{ color: 'var(--color-text-muted)', opacity: 0.6 }}>
                <Info size={10} /> Tap to see disclaimer
              </p>
            </>
          ) : (
            <>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
                ⚠️ {roast.disclaimer}
              </p>
              <p className="text-xs mt-3" style={{ color: '#8888AA' }}>Tap to flip back</p>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

export default function RoastsPage() {
  const { sessionId } = useSession();
  const [data, setData] = useState<RoastsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);

  const fetchRoasts = async (force = false) => {
    if (!sessionId) return;
    if (force) setRegenerating(true);
    else setLoading(true);

    try {
      const result = await getRoasts(sessionId);
      setData(result);
    } catch {
      toast.error('Failed to generate roasts.');
    } finally {
      setLoading(false);
      setRegenerating(false);
    }
  };

  useEffect(() => { fetchRoasts(); }, [sessionId]);

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <PageHeader title="Roast Mode 🔥" emoji="" />
        <div className="mb-4 card p-4 text-center">
          <div className="skeleton h-20" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} rows={3} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
        <PageHeader
          title="Roast Mode"
          emoji="🔥"
          subtitle="AI-powered playful roasts. All in good fun!"
          badge="Entertainment Only"
        />
        <button
          onClick={() => fetchRoasts(true)}
          disabled={regenerating}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all sm:mt-1 shrink-0"
          style={{
            background: 'rgba(255, 101, 132, 0.1)',
            color: '#FF6584',
            border: '1px solid rgba(255, 101, 132, 0.2)',
          }}
        >
          <RefreshCw size={14} className={regenerating ? 'animate-spin' : ''} />
          {regenerating ? 'Roasting...' : 'Re-roast'}
        </button>
      </div>

      {/* Disclaimer banner */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mb-6 p-4 rounded-xl flex items-start gap-3"
        style={{ background: 'rgba(255, 101, 132, 0.05)', border: '1px solid rgba(255, 101, 132, 0.15)' }}
      >
        <Flame size={18} style={{ color: '#FF6584', flexShrink: 0, marginTop: 2 }} />
        <div>
          <p className="text-sm font-semibold mb-1" style={{ color: '#FF6584' }}>
            This is a Roast Zone 🔥
          </p>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            All content is playful, safe, and kind-hearted. Generated for entertainment based on observable chat patterns. Nothing here is factual.
          </p>
        </div>
      </motion.div>

      {/* Group roast */}
      {data?.group_roast && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-6 rounded-2xl"
          style={{
            background: 'linear-gradient(135deg, rgba(108, 99, 255, 0.08), rgba(255, 101, 132, 0.08))',
            border: '1px solid rgba(108, 99, 255, 0.2)',
          }}
        >
          <p className="text-sm font-semibold mb-2" style={{ color: 'var(--color-text-muted)' }}>
            🎭 Group Roast
          </p>
          <p className="text-base italic leading-relaxed" style={{ color: 'var(--color-text)' }}>
            "{data.group_roast}"
          </p>
        </motion.div>
      )}

      {/* Individual roasts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {data?.roasts?.map((roast, i) => (
          <RoastCard key={roast.participant} roast={roast} index={i} />
        ))}
      </div>
    </div>
  );
}
