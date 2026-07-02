import { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, FileText, CheckCircle, Loader2, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { exportReport } from '../services/api';
import { useSession } from '../hooks/useSession';
import PageHeader from '../components/PageHeader';

interface Option {
  key: keyof ExportOptions;
  label: string;
  description: string;
  emoji: string;
}

interface ExportOptions {
  include_roasts: boolean;
  include_awards: boolean;
  include_charts: boolean;
  include_profiles: boolean;
  include_ai_summary: boolean;
}

const OPTIONS: Option[] = [
  { key: 'include_ai_summary', label: 'AI Summary & Insights', description: 'Group summary, highlights, funny observations', emoji: '🤖' },
  { key: 'include_profiles', label: 'Participant Profiles', description: 'Per-person stats, nicknames, top words', emoji: '👥' },
  { key: 'include_awards', label: 'Wholesome Awards', description: 'AI-generated awards for each participant', emoji: '🏆' },
  { key: 'include_roasts', label: 'Roast Section', description: 'Funny, playful roasts for each person', emoji: '🔥' },
  { key: 'include_charts', label: 'Charts & Stats', description: 'Key statistics table', emoji: '📊' },
];

export default function ExportPage() {
  const { sessionId, filename } = useSession();
  const [options, setOptions] = useState<ExportOptions>({
    include_roasts: true,
    include_awards: true,
    include_charts: true,
    include_profiles: true,
    include_ai_summary: true,
  });
  const [loading, setLoading] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const downloadPdfFile = async (url: string, pdfFilename?: string) => {
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('Download failed');

    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = pdfFilename || `${(filename || 'chatroast-report').replace(/\.[^/.]+$/, '')}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);
  };

  const handleDownload = async () => {
    if (!downloadUrl) return;
    try {
      await downloadPdfFile(downloadUrl);
      toast.success('PDF downloaded!');
    } catch {
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const toggle = (key: keyof ExportOptions) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleExport = async () => {
    if (!sessionId) return;
    setLoading(true);
    setDownloadUrl(null);
    try {
      toast.loading('Generating PDF report... This may take 30-60 seconds.', { id: 'export' });
      const result = await exportReport(sessionId, options);
      setDownloadUrl(result.download_url);
      try {
        await downloadPdfFile(result.download_url, result.filename);
        toast.success(`PDF downloaded! (${(result.size_bytes / 1024).toFixed(1)} KB)`, { id: 'export' });
      } catch {
        toast.success(`PDF ready! Click download below. (${(result.size_bytes / 1024).toFixed(1)} KB)`, { id: 'export' });
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to generate PDF.', { id: 'export' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Export PDF Report"
        emoji="📄"
        subtitle="Generate a beautiful, shareable PDF of your analysis"
        badge="Export"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Options Panel */}
        <div>
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-muted)' }}>
            📋 Choose what to include
          </h3>
          <div className="space-y-3">
            {OPTIONS.map(({ key, label, description, emoji }) => (
              <motion.div
                key={key}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => toggle(key)}
                className="card p-4 cursor-pointer"
                style={{
                  borderColor: options[key] ? 'rgba(108, 99, 255, 0.4)' : 'var(--color-border)',
                  background: options[key] ? 'rgba(108, 99, 255, 0.06)' : 'var(--color-bg-card)',
                }}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{emoji}</span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                      {label}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                      {description}
                    </p>
                  </div>
                  <div
                    className="w-5 h-5 rounded-md flex items-center justify-center transition-all"
                    style={{
                      background: options[key] ? 'var(--color-primary)' : 'transparent',
                      border: `2px solid ${options[key] ? 'var(--color-primary)' : 'var(--color-border)'}`,
                    }}
                  >
                    {options[key] && <CheckCircle size={14} color="white" />}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Preview & Export */}
        <div>
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-muted)' }}>
            📥 Export
          </h3>

          {/* Preview card */}
          <div className="card p-6 mb-4">
            <div className="flex items-start gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(108, 99, 255, 0.1)', border: '1px solid rgba(108, 99, 255, 0.2)' }}
              >
                <FileText size={20} style={{ color: 'var(--color-primary)' }} />
              </div>
              <div>
                <p className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>
                  ChatRoast AI Report
                </p>
                <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                  {filename || 'Chat Analysis'}
                </p>
              </div>
            </div>

            <div className="space-y-2 mb-5">
              {OPTIONS.filter((o) => options[o.key]).map(({ label, emoji }) => (
                <div key={label} className="flex items-center gap-2">
                  <span className="text-sm">{emoji}</span>
                  <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{label}</span>
                  <CheckCircle size={12} style={{ color: '#43E97B', marginLeft: 'auto' }} />
                </div>
              ))}
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleExport}
              disabled={loading}
              className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all"
              style={{
                background: loading ? 'rgba(108, 99, 255, 0.4)' : 'linear-gradient(135deg, #6C63FF, #8B5CF6)',
                color: 'white',
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Generating PDF...
                </>
              ) : (
                <>
                  <Zap size={16} />
                  Generate PDF Report
                </>
              )}
            </motion.button>
          </div>

          {/* Download button */}
          {downloadUrl && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="card p-4"
              style={{
                background: 'rgba(67, 233, 123, 0.08)',
                borderColor: 'rgba(67, 233, 123, 0.25)',
              }}
            >
              <div className="flex items-center gap-3 mb-3">
                <CheckCircle size={20} style={{ color: '#43E97B' }} />
                <span className="text-sm font-semibold" style={{ color: '#43E97B' }}>
                  PDF Ready!
                </span>
              </div>
              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-semibold"
                style={{ background: '#43E97B', color: '#0D0D1A' }}
              >
                <Download size={16} />
                Download Report
              </button>
            </motion.div>
          )}

          {/* Note */}
          <p className="text-xs mt-4 leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
            ⚠️ AI-generated content takes 30-60 seconds. The PDF will include a disclaimer
            that all AI content is for entertainment only.
          </p>
        </div>
      </div>
    </div>
  );
}
