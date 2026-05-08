import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { useApi } from '../hooks/useApi';
import { analyticsApi } from '../services/api';
import StatsCard from '../components/StatsCard';
import ErrorAlert from '../components/ErrorAlert';

const COLORS = ['#6366f1', '#22d3ee', '#f59e0b', '#10b981', '#f43f5e', '#8b5cf6'];

function PageHeader({ onRefresh }) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Overview</h1>
        <p className="text-sm text-gray-500 mt-0.5">Real-time data from BigQuery</p>
      </div>
      <button onClick={onRefresh} className="btn-primary">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        Refresh
      </button>
    </div>
  );
}

export default function Dashboard() {
  const summary = useApi(analyticsApi.getSummary);
  const deptData = useApi(analyticsApi.getEnrollmentByDepartment);
  const trend = useApi(analyticsApi.getEnrollmentTrend);
  const topCourses = useApi(analyticsApi.getTopCourses);

  function refetchAll() {
    summary.refetch();
    deptData.refetch();
    trend.refetch();
    topCourses.refetch();
  }

  const isLoading = summary.loading;

  return (
    <div>
      <PageHeader onRefresh={refetchAll} />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-8">
        <StatsCard
          loading={isLoading}
          title="Total Students"
          value={summary.data?.totalStudents?.toLocaleString() ?? '—'}
          subtitle="All registered students"
          color="indigo"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          }
        />
        <StatsCard
          loading={isLoading}
          title="Total Courses"
          value={summary.data?.totalCourses?.toLocaleString() ?? '—'}
          subtitle="Active courses offered"
          color="violet"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          }
        />
        <StatsCard
          loading={isLoading}
          title="Overall Pass Rate"
          value={summary.data ? `${summary.data.passRate}%` : '—'}
          subtitle="Across all courses"
          color="emerald"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
          }
        />
      </div>

      {summary.error && <ErrorAlert message={summary.error} onRetry={summary.refetch} />}

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        {/* Enrollment Trend */}
        <div className="card">
          <h3 className="font-semibold text-gray-800 mb-4">Enrollment Trend (Last 12 Months)</h3>
          {trend.error ? (
            <ErrorAlert message={trend.error} onRetry={trend.refetch} />
          ) : trend.loading ? (
            <div className="h-56 bg-gray-100 rounded-xl animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trend.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="new_enrollments"
                  name="New Enrollments"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Enrollment by Department */}
        <div className="card">
          <h3 className="font-semibold text-gray-800 mb-4">Students by Department</h3>
          {deptData.error ? (
            <ErrorAlert message={deptData.error} onRetry={deptData.refetch} />
          ) : deptData.loading ? (
            <div className="h-56 bg-gray-100 rounded-xl animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={deptData.data}
                  dataKey="student_count"
                  nameKey="department"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label={({ department, percent }) =>
                    `${department} ${(percent * 100).toFixed(0)}%`
                  }
                  labelLine={false}
                >
                  {deptData.data?.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => [val.toLocaleString(), 'Students']} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Top Performing Courses */}
      <div className="card">
        <h3 className="font-semibold text-gray-800 mb-4">Top 5 Performing Courses (Avg Marks)</h3>
        {topCourses.error ? (
          <ErrorAlert message={topCourses.error} onRetry={topCourses.refetch} />
        ) : topCourses.loading ? (
          <div className="h-48 bg-gray-100 rounded-xl animate-pulse" />
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={topCourses.data} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
              <YAxis dataKey="course_name" type="category" width={160} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="avg_marks" name="Avg Marks" fill="#6366f1" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
