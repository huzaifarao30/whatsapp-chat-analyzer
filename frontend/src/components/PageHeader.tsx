import { motion } from 'framer-motion';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  emoji?: string;
  badge?: string;
}

export default function PageHeader({ title, subtitle, emoji, badge }: PageHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-8"
    >
      {badge && (
        <span
          className="inline-block px-3 py-1 rounded-full text-xs font-semibold mb-3"
          style={{
            background: 'rgba(108, 99, 255, 0.12)',
            color: 'var(--color-primary)',
            border: '1px solid rgba(108, 99, 255, 0.25)',
          }}
        >
          {badge}
        </span>
      )}
      <h1 className="text-2xl sm:text-3xl font-bold flex flex-wrap items-center gap-2 sm:gap-3" style={{ color: 'var(--color-text)' }}>
        {emoji && <span>{emoji}</span>}
        {title}
      </h1>
      {subtitle && (
        <p className="text-sm mt-1.5 break-words" style={{ color: 'var(--color-text-muted)' }}>
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
