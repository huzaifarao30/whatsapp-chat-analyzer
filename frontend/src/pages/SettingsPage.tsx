import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Key, CheckCircle, AlertCircle, Loader2, ExternalLink, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import PageHeader from '../components/PageHeader';

interface StatusData {
  ai_configured: boolean;
  model: string;
  base_url: string;
  key_preview: string | null;
}

const PROVIDERS = [
  {
    name: 'OpenAI',
    url: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    badge: '💳 Paid',
    color: '#10A37F',
    help: 'platform.openai.com/api-keys',
    helpUrl: 'https://platform.openai.com/api-keys',
    note: '~$0.01–0.05 per analysis. New accounts get free credits.',
  },
  {
    name: 'Groq (Free ⚡)',
    url: 'https://api.groq.com/openai/v1',
    model: 'llama-3.1-8b-instant',
    badge: '🆓 Free',
    color: '#F97316',
    help: 'console.groq.com/keys',
    helpUrl: 'https://console.groq.com/keys',
    note: 'Completely free. Very fast. Sign up takes 30 seconds.',
  },
  {
    name: 'OpenRouter (Free tier)',
    url: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
    badge: '🆓 Free tier',
    color: '#6C63FF',
    help: 'openrouter.ai/keys',
    helpUrl: 'https://openrouter.ai/keys',
    note: 'Free daily credits. Access many models.',
  },
  {
    name: 'Ollama (Local / Private)',
    url: 'http://localhost:11434/v1',
    model: 'llama3.2',
    badge: '🔒 100% Local',
    color: '#43E97B',
    help: 'ollama.com',
    helpUrl: 'https://ollama.com',
    note: 'Runs on your machine. Completely free and private. Requires Ollama installed.',
  },
];

export default function SettingsPage() {
  const [status, setStatus] = useState<StatusData | null>(null);
  const [selectedProvider, setSelectedProvider] = useState(PROVIDERS[1]); // Groq as default
  const [apiKey, setApiKey] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [saving, setSaving] = useState(false);
  const [showCustom, setShowCustom] = useState(false);

  const fetchStatus = async () => {
    try {
      const res = await axios.get('/api/settings/status');
      setStatus(res.data);
    } catch {
      // ignore
    }
  };

  useEffect(() => { fetchStatus(); }, []);

  const handleProviderSelect = (p: typeof PROVIDERS[0]) => {
    setSelectedProvider(p);
    setCustomUrl(p.url);
    setCustomModel(p.model);
  };

  const handleSave = async () => {
    if (!apiKey.trim()) {
      toast.error('Please enter an API key.');
      return;
    }
    setSaving(true);
    try {
      const res = await axios.post('/api/settings/apikey', {
        api_key: apiKey.trim(),
        base_url: (showCustom ? customUrl : selectedProvider.url).trim(),
        model: (showCustom ? customModel : selectedProvider.model).trim(),
      });
      if (res.data.success) {
        toast.success(`✅ ${res.data.message}`);
        setApiKey('');
        fetchStatus();
      } else {
        toast.error(res.data.message);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to save API key.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-2xl">
      <PageHeader
        title="AI Settings"
        emoji="🔑"
        subtitle="Configure your AI provider to enable roasts, awards, and insights"
        badge="Setup"
      />

      {/* Current Status */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 p-4 rounded-xl flex items-center gap-3"
        style={{
          background: status?.ai_configured
            ? 'rgba(67, 233, 123, 0.06)'
            : 'rgba(255, 159, 67, 0.06)',
          border: `1px solid ${status?.ai_configured ? 'rgba(67,233,123,0.2)' : 'rgba(255,159,67,0.2)'}`,
        }}
      >
        {status?.ai_configured
          ? <CheckCircle size={18} style={{ color: '#43E97B' }} />
          : <AlertCircle size={18} style={{ color: '#FF9F43' }} />
        }
        <div>
          <p className="text-sm font-semibold" style={{ color: status?.ai_configured ? '#43E97B' : '#FF9F43' }}>
            {status?.ai_configured ? `AI Active — ${status.model}` : 'AI not configured — roasts & insights are disabled'}
          </p>
          {status?.key_preview && (
            <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
              Key: {status.key_preview}
            </p>
          )}
        </div>
      </motion.div>

      {/* Provider Cards */}
      <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-text-muted)' }}>
        1. Choose your AI provider
      </h3>
      <div className="grid grid-cols-2 gap-3 mb-6">
        {PROVIDERS.map((p) => (
          <motion.div
            key={p.name}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleProviderSelect(p)}
            className="card p-4 cursor-pointer"
            style={{
              borderColor: selectedProvider.name === p.name ? p.color : 'var(--color-border)',
              background: selectedProvider.name === p.name ? `${p.color}08` : 'var(--color-bg-card)',
            }}
          >
            <div className="flex items-start justify-between mb-2">
              <p className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>{p.name}</p>
              <span
                className="text-xs px-2 py-0.5 rounded-full"
                style={{ background: `${p.color}18`, color: p.color, border: `1px solid ${p.color}30` }}
              >
                {p.badge}
              </span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>{p.note}</p>
            <a
              href={p.helpUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 mt-2 text-xs hover:underline"
              style={{ color: p.color }}
            >
              Get key at {p.help} <ExternalLink size={10} />
            </a>
          </motion.div>
        ))}
      </div>

      {/* API Key Input */}
      <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-text-muted)' }}>
        2. Enter your API key
      </h3>
      <div className="card p-5 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <Key size={14} style={{ color: selectedProvider.color }} />
          <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
            {selectedProvider.name} API Key
          </span>
        </div>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          placeholder={selectedProvider.name === 'Ollama (Local / Private)' ? 'ollama' : 'Paste your API key here...'}
          className="w-full px-4 py-3 rounded-xl text-sm mb-3"
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid var(--color-border)',
            color: 'var(--color-text)',
            outline: 'none',
            fontFamily: 'monospace',
          }}
        />

        {/* Custom URL toggle */}
        <button
          onClick={() => setShowCustom(!showCustom)}
          className="flex items-center gap-1 text-xs mb-3"
          style={{ color: 'var(--color-text-muted)' }}
        >
          <ChevronDown size={12} style={{ transform: showCustom ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
          Advanced: custom endpoint / model
        </button>

        <AnimatePresence>
          {showCustom && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-2 mb-3"
            >
              <input
                type="text"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="Base URL (e.g. https://api.openai.com/v1)"
                className="w-full px-3 py-2 rounded-xl text-xs"
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text)',
                  outline: 'none',
                }}
              />
              <input
                type="text"
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                placeholder="Model (e.g. gpt-4o-mini, llama3.2)"
                className="w-full px-3 py-2 rounded-xl text-xs"
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text)',
                  outline: 'none',
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSave}
          disabled={saving || !apiKey.trim()}
          className="w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          style={{ background: `linear-gradient(135deg, ${selectedProvider.color}, ${selectedProvider.color}BB)`, color: 'white' }}
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Key size={14} />}
          {saving ? 'Saving...' : 'Save API Key'}
        </motion.button>
      </div>

      {/* Privacy note */}
      <div
        className="p-4 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--color-border)' }}
      >
        <p className="text-xs leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
          🔒 <strong>Privacy:</strong> Your API key is stored in the server's memory only — it's never written to disk or logged. 
          Your chat data is also kept in memory and deleted when the server restarts. 
          No data is ever sent to third parties except your chosen AI provider (for generating roasts/awards only).
        </p>
      </div>
    </div>
  );
}
