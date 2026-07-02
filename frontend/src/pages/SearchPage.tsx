import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { searchMessages } from '../services/api';
import { useSession } from '../hooks/useSession';
import type { SearchResult } from '../types';
import PageHeader from '../components/PageHeader';

const SEARCH_TYPES = [
  { value: 'keyword', label: '🔍 Keyword' },
  { value: 'user', label: '👤 User' },
  { value: 'emoji', label: '😊 Emoji' },
  { value: 'date', label: '📅 Date' },
];

function HighlightText({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark
            key={i}
            style={{ background: 'rgba(108, 99, 255, 0.3)', color: 'var(--color-text)', borderRadius: 3 }}
          >
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
}

export default function SearchPage() {
  const { sessionId } = useSession();
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState('keyword');
  const [results, setResults] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);

  const handleSearch = async (p = 1) => {
    if (!sessionId || !query.trim()) return;
    setLoading(true);
    setPage(p);
    try {
      const res = await searchMessages(sessionId, query.trim(), searchType, p);
      setResults(res);
    } catch {
      toast.error('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader title="Search" emoji="🔍" subtitle="Search through your chat messages" badge="Search" />

      {/* Search Bar */}
      <div className="flex flex-col gap-3 mb-6">
        <div className="flex flex-wrap gap-2">
          {SEARCH_TYPES.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setSearchType(value)}
              className="px-3 py-2 rounded-xl text-xs font-medium transition-all"
              style={{
                background: searchType === value ? 'var(--color-primary)' : 'var(--color-bg-card)',
                color: searchType === value ? 'white' : 'var(--color-text-muted)',
                border: `1px solid ${searchType === value ? 'var(--color-primary)' : 'var(--color-border)'}`,
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 flex gap-2">
          <div className="flex-1 relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--color-text-muted)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch(1)}
              placeholder={`Search by ${searchType}...`}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm"
              style={{
                background: 'var(--color-bg-card)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text)',
                outline: 'none',
              }}
            />
          </div>
          <button
            onClick={() => handleSearch(1)}
            disabled={loading || !query.trim()}
            className="px-4 py-2 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
            style={{ background: 'var(--color-primary)', color: 'white' }}
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : 'Search'}
          </button>
        </div>
      </div>

      {/* Results */}
      <AnimatePresence mode="wait">
        {results && (
          <motion.div
            key={query + page}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                Found <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>{results.total.toLocaleString()}</span> results for "{results.query}"
              </p>
            </div>

            {results.messages.length === 0 ? (
              <div className="card p-12 text-center">
                <p className="text-4xl mb-3">🔍</p>
                <p className="font-semibold" style={{ color: 'var(--color-text)' }}>No results found</p>
                <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>Try different keywords</p>
              </div>
            ) : (
              <div className="space-y-3">
                {results.messages.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.02 }}
                    className="card p-4"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs font-semibold" style={{ color: 'var(--color-primary)' }}>
                        {msg.sender}
                      </span>
                      <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                        {new Date(msg.timestamp).toLocaleString()}
                      </span>
                      {msg.message_type !== 'text' && (
                        <span
                          className="px-2 py-0.5 rounded-full text-xs"
                          style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--color-text-muted)' }}
                        >
                          {msg.message_type}
                        </span>
                      )}
                    </div>
                    <p className="text-sm" style={{ color: 'var(--color-text)' }}>
                      <HighlightText text={msg.content} query={query} />
                    </p>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {results.total > 20 && (
              <div className="flex items-center justify-center gap-4 mt-6">
                <button
                  onClick={() => handleSearch(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 rounded-xl text-sm disabled:opacity-40"
                  style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
                >
                  Previous
                </button>
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  Page {page} of {Math.ceil(results.total / 20)}
                </span>
                <button
                  onClick={() => handleSearch(page + 1)}
                  disabled={page >= Math.ceil(results.total / 20)}
                  className="px-4 py-2 rounded-xl text-sm disabled:opacity-40"
                  style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
                >
                  Next
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {!results && !loading && (
        <div className="card p-16 text-center">
          <p className="text-4xl mb-3">🔍</p>
          <p className="font-semibold" style={{ color: 'var(--color-text)' }}>Start Searching</p>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Search by keyword, user, emoji, or date
          </p>
        </div>
      )}
    </div>
  );
}
