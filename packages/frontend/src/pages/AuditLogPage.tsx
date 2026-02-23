import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { format } from 'date-fns';
import { useAuditLogs } from '../hooks/useAuditLogs';
import { useUsers } from '../hooks/useUsers';
import Card from '../components/ui/Card';
import Table, { type Column } from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import type { AuditLogEntry, AuditAction } from '../types';

const AUDIT_ACTIONS: AuditAction[] = [
  'LOGIN', 'LOGIN_FAILED', 'LOGOUT', 'MFA_SETUP', 'MFA_VERIFY', 'PASSWORD_CHANGE',
  'USER_CREATE', 'USER_UPDATE', 'USER_DEACTIVATE', 'USER_MFA_RESET',
  'CLIENT_VIEW', 'CLIENT_CREATE', 'CLIENT_UPDATE', 'CLIENT_DELETE',
  'CHECKIN_CREATE', 'CHECKIN_CHECKOUT',
  'NOTE_CREATE', 'NOTE_UPDATE', 'NOTE_DELETE',
  'FACESHEET_UPLOAD', 'FACESHEET_VIEW', 'FACESHEET_DOWNLOAD', 'FACESHEET_DELETE',
  'SETTINGS_UPDATE', 'SMS_SENT',
];

export default function AuditLogPage() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [userId, setUserId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const { data, isLoading } = useAuditLogs({
    page,
    limit: 20,
    action: action || undefined,
    userId: userId || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });
  const { data: users } = useUsers();

  const columns: Column<AuditLogEntry>[] = [
    {
      header: 'Timestamp',
      render: (row) => format(new Date(row.createdAt), 'MM/dd/yyyy h:mm:ss a'),
    },
    {
      header: 'User',
      render: (row) => row.user ? `${row.user.firstName} ${row.user.lastName}` : row.userId || 'System',
    },
    {
      header: 'Action',
      render: (row) => (
        <span className="px-2 py-0.5 bg-gray-100 rounded text-xs font-mono">{row.action}</span>
      ),
    },
    {
      header: 'Resource',
      render: (row) => row.resource ? `${row.resource}${row.resourceId ? ` #${row.resourceId.slice(0, 8)}` : ''}` : '-',
    },
    {
      header: 'Details',
      render: (row) =>
        row.details ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setExpandedRow(expandedRow === row.id ? null : row.id);
            }}
            className="flex items-center gap-1 text-xs text-krc-red hover:underline"
          >
            {expandedRow === row.id ? (
              <>
                <ChevronUp className="w-3 h-3" /> Hide
              </>
            ) : (
              <>
                <ChevronDown className="w-3 h-3" /> Show
              </>
            )}
          </button>
        ) : (
          '-'
        ),
    },
    {
      header: 'IP Address',
      render: (row) => <span className="text-xs text-gray-500 font-mono">{row.ipAddress || '-'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-krc-black">Audit Log</h1>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Action</label>
            <select
              value={action}
              onChange={(e) => { setAction(e.target.value); setPage(1); }}
              className="input-field"
            >
              <option value="">All Actions</option>
              {AUDIT_ACTIONS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">User</label>
            <select
              value={userId}
              onChange={(e) => { setUserId(e.target.value); setPage(1); }}
              className="input-field"
            >
              <option value="">All Users</option>
              {users?.map((u) => (
                <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
              className="input-field"
            />
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card>
        <Table columns={columns} data={data?.data ?? []} loading={isLoading} emptyMessage="No audit log entries found" />

        {/* Expanded details */}
        {expandedRow && data?.data && (
          (() => {
            const entry = data.data.find((e) => e.id === expandedRow);
            if (!entry?.details) return null;
            return (
              <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                <pre className="text-xs font-mono whitespace-pre-wrap overflow-auto max-h-48">
                  {JSON.stringify(entry.details, null, 2)}
                </pre>
              </div>
            );
          })()
        )}

        {data?.pagination && <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />}
      </Card>
    </div>
  );
}
