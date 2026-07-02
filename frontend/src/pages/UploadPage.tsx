import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2, Zap, Shield, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { uploadChat } from '../services/api';
import { useSession } from '../hooks/useSession';

type Status = 'idle' | 'uploading' | 'success' | 'error';

const FEATURES = [
  { icon: BarChart3, label: 'Rich Analytics', desc: 'Charts, heatmaps, word clouds' },
  { icon: Zap, label: 'AI Roasts & Awards', desc: 'Funny & wholesome AI content' },
  { icon: Shield, label: 'Privacy First', desc: 'Processed locally, not stored' },
];

export default function UploadPage() {
  const navigate = useNavigate();
  const { setSessionId, setFilename, setParticipantCount, setMessageCount } = useSession();
  const [status, setStatus] = useState<Status>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setUploadedFile(file);
    setStatus('uploading');
    setProgress(10);

    try {
      // Animate progress
      const progressTimer = setInterval(() => {
        setProgress((p) => Math.min(p + Math.random() * 15, 85));
      }, 400);

      const result = await uploadChat(file);
      clearInterval(progressTimer);
      setProgress(100);
      setStatus('success');

      setSessionId(result.session_id);
      setFilename(file.name);
      setParticipantCount(result.total_participants);
      setMessageCount(result.total_messages);

      toast.success(`🔥 Parsed ${result.total_messages.toLocaleString()} messages!`);

      setTimeout(() => navigate('/dashboard'), 1200);
    } catch (err: any) {
      setStatus('error');
      const msg = err?.response?.data?.detail || 'Failed to process chat. Please check the file format.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  }, [navigate, setSessionId, setFilename, setParticipantCount, setMessageCount]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/plain': ['.txt'] },
    maxFiles: 1,
    disabled: status === 'uploading',
  });

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 animated-bg"
      style={{ background: 'var(--color-bg)' }}
    >
      {/* Background blobs */}
      <div
        className="fixed top-1/4 left-1/4 w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #6C63FF, transparent)' }}
      />
      <div
        className="fixed bottom-1/4 right-1/4 w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #FF6584, transparent)' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-2xl"
      >
        {/* Hero Header */}
        <div className="text-center mb-10">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
            className="text-6xl mb-4"
          >
            🔥
          </motion.div>
          <h1
            className="text-3xl sm:text-4xl font-bold mb-3"
            style={{
              background: 'linear-gradient(135deg, #6C63FF 0%, #FF6584 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            ChatRoast AI
          </h1>
          <p className="text-lg" style={{ color: 'var(--color-text-muted)' }}>
            Upload your WhatsApp chat export to get roasted, awarded, and analyzed 🎭
          </p>
        </div>

        {/* Upload Zone */}
        <div
          {...getRootProps()}
          className={`relative cursor-pointer rounded-2xl transition-all duration-300 ${
            isDragActive ? 'dropzone-active' : ''
          }`}
          style={{
            background: 'var(--color-bg-card)',
            border: `2px dashed ${isDragActive ? 'var(--color-primary)' : 'var(--color-border)'}`,
            minHeight: 260,
          }}
        >
          <input {...getInputProps()} />

          <div className="upload-zone-content flex flex-col items-center justify-center text-center p-6 sm:p-10 min-h-[260px] w-full">
          <AnimatePresence mode="wait">
            {status === 'idle' && (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center w-full"
              >
                <div
                  className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center"
                  style={{ background: 'rgba(108, 99, 255, 0.1)', border: '1px solid rgba(108, 99, 255, 0.2)' }}
                >
                  <Upload size={28} style={{ color: 'var(--color-primary)' }} />
                </div>
                <p className="text-lg font-semibold mb-1" style={{ color: 'var(--color-text)' }}>
                  {isDragActive ? '🎯 Drop it here!' : 'Drop your WhatsApp export here'}
                </p>
                <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
                  or click to browse files
                </p>
                <span
                  className="inline-block px-4 py-1.5 rounded-full text-xs font-medium"
                  style={{
                    background: 'rgba(108, 99, 255, 0.1)',
                    color: 'var(--color-primary)',
                    border: '1px solid rgba(108, 99, 255, 0.2)',
                  }}
                >
                  .txt files only · Max 50MB
                </span>
              </motion.div>
            )}

            {status === 'uploading' && (
              <motion.div
                key="uploading"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center w-full max-w-sm mx-auto"
              >
                <Loader2 size={40} className="mb-4 animate-spin shrink-0" style={{ color: 'var(--color-primary)' }} />
                <p className="text-lg font-semibold mb-4" style={{ color: 'var(--color-text)' }}>
                  Analyzing your chat... 🧠
                </p>
                <div className="w-full">
                  <div
                    className="h-2 rounded-full mb-2 overflow-hidden"
                    style={{ background: 'var(--color-border)' }}
                  >
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: 'linear-gradient(90deg, #6C63FF, #FF6584)' }}
                      initial={{ width: '0%' }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <p className="text-xs text-center" style={{ color: 'var(--color-text-muted)' }}>
                    {progress < 30 ? 'Parsing messages...' : progress < 60 ? 'Computing analytics...' : progress < 90 ? 'Building profiles...' : 'Almost done!'}
                  </p>
                </div>
                {uploadedFile && (
                  <p className="mt-3 text-xs text-center" style={{ color: 'var(--color-text-muted)' }}>
                    <FileText size={12} className="inline mr-1 align-text-bottom" />
                    {uploadedFile.name}
                  </p>
                )}
              </motion.div>
            )}

            {status === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center w-full"
              >
                <CheckCircle size={48} className="mx-auto mb-4" style={{ color: '#43E97B' }} />
                <p className="text-lg font-semibold" style={{ color: 'var(--color-text)' }}>
                  🎉 Chat processed! Redirecting...
                </p>
              </motion.div>
            )}

            {status === 'error' && (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center w-full"
              >
                <AlertCircle size={48} className="mx-auto mb-4" style={{ color: '#FF6584' }} />
                <p className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
                  Oops! Something went wrong
                </p>
                <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
                  {errorMsg}
                </p>
                <button
                  onClick={(e) => { e.stopPropagation(); setStatus('idle'); setErrorMsg(''); }}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
                  style={{ background: 'rgba(255, 101, 132, 0.1)', color: '#FF6584', border: '1px solid rgba(255, 101, 132, 0.3)' }}
                >
                  Try Again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          </div>
        </div>

        {/* How to export instructions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-6 p-4 rounded-xl"
          style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--color-border)' }}
        >
          <p className="text-xs font-semibold mb-2" style={{ color: 'var(--color-text-muted)' }}>
            📱 How to export WhatsApp chat:
          </p>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            Open chat → ⋮ Menu → More → Export Chat → Without Media → Save as .txt
          </p>
        </motion.div>

        {/* Features */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4"
        >
          {FEATURES.map(({ icon: Icon, label, desc }) => (
            <div
              key={label}
              className="p-4 rounded-xl text-center"
              style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}
            >
              <Icon size={20} className="mx-auto mb-2" style={{ color: 'var(--color-primary)' }} />
              <p className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text)' }}>{label}</p>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{desc}</p>
            </div>
          ))}
        </motion.div>

        {/* Disclaimer */}
        <p className="text-center text-xs mt-6" style={{ color: 'var(--color-text-muted)' }}>
          🔒 Your chat is processed locally and never shared. AI content is for entertainment only.
        </p>
      </motion.div>
    </div>
  );
}
