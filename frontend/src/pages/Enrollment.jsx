import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { useApi } from '../hooks/useApi';
import { analyticsApi } from '../services/api';
import ErrorAlert from '../components/ErrorAlert';

export default function Enrollment() {
  const trend = useApi(analyticsApi.getEnrollmentTrend);
  const byDept = useApi(analyticsApi.getEnrollmentByDepartment);
  const bySemester = useApi(analyticsApi.getEnrollmentBySemester);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Enrollment Analytics</h1>
        <p className="text-sm text-gray-500 mt-0.5">Breakdown of student enrollments across time and departments</p>
      </div>

      {/* Trend Chart */}
      <div className="card mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">Monthly Enrollment Trend</h3>
        {trend.error ? (
          <ErrorAlert message={trend.error} onRetry={trend.refetch} />
        ) : trend.loading ? (
          <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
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
                strokeWidth={2.5}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* By Department */}
        <div className="card">
          <h3 className="font-semibold text-gray-800 mb-4">Enrollment by Department</h3>
          {byDept.error ? (
            <ErrorAlert message={byDept.error} onRetry={byDept.refetch} />
          ) : byDept.loading ? (
            <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byDept.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="department" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="student_count" name="Students" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* By Semester */}
        <div className="card">
          <h3 className="font-semibold text-gray-800 mb-4">Enrollment by Semester</h3>
          {bySemester.error ? (
            <ErrorAlert message={bySemester.error} onRetry={bySemester.refetch} />
          ) : bySemester.loading ? (
            <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={bySemester.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="semester" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="enrolled_students" name="Students" fill="#22d3ee" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
