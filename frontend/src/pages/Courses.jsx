import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { useApi } from '../hooks/useApi';
import { analyticsApi } from '../services/api';
import DataTable from '../components/DataTable';
import ErrorAlert from '../components/ErrorAlert';

const GRADE_COLORS = {
  'A+': '#10b981', A: '#34d399', B: '#6366f1', C: '#f59e0b',
  D: '#f97316', F: '#f43f5e',
};

const COURSE_COLUMNS = [
  { key: 'course_name', header: 'Course Name' },
  { key: 'department', header: 'Department' },
  { key: 'credits', header: 'Credits' },
  { key: 'enrolled', header: 'Enrolled' },
  {
    key: 'avg_marks',
    header: 'Avg Marks',
    render: (val) => (
      <span className="font-medium">{val != null ? val.toFixed(1) : '—'}</span>
    ),
  },
  {
    key: 'pass_rate',
    header: 'Pass Rate',
    render: (val) => {
      if (val == null) return '—';
      const cls = val >= 75 ? 'badge-green' : val >= 50 ? 'badge-blue' : 'badge-red';
      return <span className={cls}>{val.toFixed(1)}%</span>;
    },
  },
  {
    key: 'distinction_rate',
    header: 'Distinction Rate',
    render: (val) =>
      val != null ? (
        <span className="badge-purple">{val.toFixed(1)}%</span>
      ) : (
        '—'
      ),
  },
];

export default function Courses() {
  const performance = useApi(analyticsApi.getCoursePerformance);
  const gradeDist = useApi(analyticsApi.getGradeDistribution);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Course Performance</h1>
        <p className="text-sm text-gray-500 mt-0.5">Pass rates, grade distributions, and subject-wise analytics</p>
      </div>

      {/* Grade Distribution */}
      <div className="card mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">Grade Distribution</h3>
        {gradeDist.error ? (
          <ErrorAlert message={gradeDist.error} onRetry={gradeDist.refetch} />
        ) : gradeDist.loading ? (
          <div className="h-56 bg-gray-100 rounded-xl animate-pulse" />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-center">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={gradeDist.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="grade" tick={{ fontSize: 12, fontWeight: 600 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" radius={[4, 4, 0, 0]}>
                  {gradeDist.data?.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={GRADE_COLORS[entry.grade] || '#6366f1'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={gradeDist.data}
                  dataKey="count"
                  nameKey="grade"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label={({ grade, percent }) => `${grade}: ${(percent * 100).toFixed(0)}%`}
                >
                  {gradeDist.data?.map((entry, i) => (
                    <Cell key={i} fill={GRADE_COLORS[entry.grade] || '#6366f1'} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => [val.toLocaleString(), 'Students']} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Course Table */}
      {performance.error ? (
        <ErrorAlert message={performance.error} onRetry={performance.refetch} />
      ) : (
        <DataTable
          title="All Courses"
          data={performance.data ?? []}
          columns={COURSE_COLUMNS}
          loading={performance.loading}
        />
      )}
    </div>
  );
}
