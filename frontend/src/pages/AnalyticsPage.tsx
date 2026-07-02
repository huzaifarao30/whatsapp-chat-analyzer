import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';
import toast from 'react-hot-toast';
import { getAnalytics } from '../services/api';
import { useSession } from '../hooks/useSession';
import type { AnalyticsData } from '../types';
import PageHeader from '../components/PageHeader';
import { SkeletonChart } from '../components/Skeleton';

const COLORS = ['#6C63FF', '#FF6584', '#43E97B', '#FF9F43', '#38BDF8', '#A78BFA', '#34D399', '#FBBF24'];

const WEEKDAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const ChartCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="card p-6"
  >
    <h3 className="text-sm font-semibold mb-5" style={{ color: 'var(--color-text-muted)' }}>
      {title}
    </h3>
    {children}
  </motion.div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="px-3 py-2 rounded-xl text-sm"
      style={{ background: '#16162A', border: '1px solid #2A2A45' }}
    >
      <p className="font-medium mb-1" style={{ color: '#E8E8F0' }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
        </p>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  const { sessionId } = useSession();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    getAnalytics(sessionId)
      .then(setData)
      .catch(() => toast.error('Failed to load analytics.'))
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <PageHeader title="Analytics" emoji="📈" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonChart key={i} />)}
        </div>
      </div>
    );
  }

  if (!data) return null;

  // Sort weekday data
  const weekdayData = [...(data.messages_per_weekday || [])].sort(
    (a, b) => WEEKDAY_ORDER.indexOf(a.name) - WEEKDAY_ORDER.indexOf(b.name)
  );

  // Heatmap data
  const heatmapDays = WEEKDAY_ORDER;
  const heatmapHours = Array.from({ length: 24 }, (_, i) => i);
  const heatmapMap: Record<string, number> = {};
  data.heatmap?.forEach((h) => {
    heatmapMap[`${h.day}-${h.hour}`] = h.count;
  });
  const maxHeat = Math.max(...(data.heatmap?.map((h) => h.count) || [1]));

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader title="Analytics" emoji="📈" subtitle="Deep dive into your chat patterns" badge="Charts" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Messages Per Day */}
        <ChartCard title="📅 Messages Over Time">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data.messages_per_day?.slice(-90)}>
              <defs>
                <linearGradient id="colorMsg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6C63FF" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6C63FF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A2A45" />
              <XAxis dataKey="name" tick={{ fill: '#8888AA', fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fill: '#8888AA', fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="value" stroke="#6C63FF" strokeWidth={2} fill="url(#colorMsg)" name="Messages" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Messages Per Hour */}
        <ChartCard title="⏰ Hourly Activity">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.messages_per_hour}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A2A45" />
              <XAxis dataKey="name" tick={{ fill: '#8888AA', fontSize: 9 }} tickLine={false} axisLine={false} interval={2} />
              <YAxis tick={{ fill: '#8888AA', fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" fill="#FF6584" radius={[4, 4, 0, 0]} name="Messages" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Messages Per Weekday */}
        <ChartCard title="📆 Day of Week Activity">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weekdayData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A2A45" />
              <XAxis dataKey="name" tick={{ fill: '#8888AA', fontSize: 9 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: '#8888AA', fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} name="Messages">
                {weekdayData.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Participant Distribution */}
        <ChartCard title="👥 Message Distribution">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={data.messages_per_participant?.slice(0, 8)}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={3}
                dataKey="value"
                nameKey="name"
              >
                {data.messages_per_participant?.slice(0, 8).map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                iconType="circle"
                iconSize={8}
                formatter={(value) => (
                  <span style={{ color: '#8888AA', fontSize: 11 }}>
                    {String(value).length > 12 ? String(value).substring(0, 12) + '…' : value}
                  </span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Monthly Activity */}
        <ChartCard title="📊 Monthly Messages">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.messages_per_month}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A2A45" />
              <XAxis dataKey="name" tick={{ fill: '#8888AA', fontSize: 9 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: '#8888AA', fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" fill="#43E97B" radius={[4, 4, 0, 0]} name="Messages" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Reply Time Comparison */}
        {data.reply_time_comparison?.length > 0 && (
          <ChartCard title="⚡ Average Reply Time (minutes)">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.reply_time_comparison} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A45" />
                <XAxis type="number" tick={{ fill: '#8888AA', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fill: '#8888AA', fontSize: 10 }} tickLine={false} axisLine={false} width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" fill="#FF9F43" radius={[0, 4, 4, 0]} name="Avg Reply (min)" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* Emoji Frequency */}
        {data.emoji_frequency?.length > 0 && (
          <ChartCard title="😊 Top Emojis Used">
            <div className="flex flex-wrap gap-3">
              {data.emoji_frequency.slice(0, 16).map((e, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex flex-col items-center p-3 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--color-border)' }}
                >
                  <span className="text-2xl">{e.name}</span>
                  <span className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
                    {e.value.toLocaleString()}
                  </span>
                </motion.div>
              ))}
            </div>
          </ChartCard>
        )}

        {/* Word Frequency */}
        {data.word_frequency?.length > 0 && (
          <ChartCard title="🗣 Top Words">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.word_frequency.slice(0, 15)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A45" />
                <XAxis type="number" tick={{ fill: '#8888AA', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fill: '#8888AA', fontSize: 10 }} tickLine={false} axisLine={false} width={70} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" fill="#A78BFA" radius={[0, 4, 4, 0]} name="Count" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* Activity Heatmap */}
        <div className="card p-6 lg:col-span-2">
          <h3 className="text-sm font-semibold mb-5" style={{ color: 'var(--color-text-muted)' }}>
            🗓 Activity Heatmap (Day × Hour)
          </h3>
          <div className="overflow-x-auto">
            <div className="min-w-max">
              {/* Hour labels */}
              <div className="flex mb-1 ml-20">
                {heatmapHours.map((h) => (
                  <div key={h} className="w-6 text-center text-xs" style={{ color: '#8888AA' }}>
                    {h % 4 === 0 ? h : ''}
                  </div>
                ))}
              </div>
              {heatmapDays.map((day) => (
                <div key={day} className="flex items-center mb-1">
                  <span className="text-xs w-20 flex-shrink-0" style={{ color: '#8888AA' }}>
                    {day.slice(0, 3)}
                  </span>
                  {heatmapHours.map((hour) => {
                    const count = heatmapMap[`${day}-${hour}`] || 0;
                    const intensity = maxHeat > 0 ? count / maxHeat : 0;
                    return (
                      <div
                        key={hour}
                        title={`${day} ${hour}:00 — ${count} messages`}
                        className="w-6 h-5 rounded-sm mr-0.5 cursor-pointer transition-all hover:scale-110"
                        style={{
                          background: intensity > 0
                            ? `rgba(108, 99, 255, ${0.1 + intensity * 0.9})`
                            : '#16162A',
                          border: intensity > 0.7 ? '1px solid rgba(108, 99, 255, 0.5)' : 'none',
                        }}
                      />
                    );
                  })}
                </div>
              ))}
              {/* Legend */}
              <div className="flex items-center gap-2 mt-2 ml-20">
                <span className="text-xs" style={{ color: '#8888AA' }}>Less</span>
                {[0.1, 0.3, 0.5, 0.7, 0.9].map((v) => (
                  <div
                    key={v}
                    className="w-5 h-4 rounded-sm"
                    style={{ background: `rgba(108, 99, 255, ${v})` }}
                  />
                ))}
                <span className="text-xs" style={{ color: '#8888AA' }}>More</span>
              </div>
            </div>
          </div>
        </div>

        {/* Conversation Starters */}
        {data.conversation_starters?.length > 0 && (
          <ChartCard title="🚀 Conversation Starters">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.conversation_starters}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A45" />
                <XAxis dataKey="name" tick={{ fill: '#8888AA', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#8888AA', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" fill="#38BDF8" radius={[4, 4, 0, 0]} name="Conversations Started" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>
    </div>
  );
}
