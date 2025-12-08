import { useState, useMemo, useEffect } from 'react';
import { useUsers } from '../../hooks/useUsers';
import { useKYCAdmin } from '../../hooks/useKYCAdmin';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import Checkbox from '../../components/common/Checkbox';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import Skeleton from '../../components/common/Skeleton';
import { toast } from 'react-hot-toast';
import * as XLSX from 'xlsx';
import './UserManagement.css';

const UserManagement = () => {
  // Fetch users from backend API
  const [filters, setFilters] = useState({
    page: 1,
    limit: 100,
    role: null,
    kyc_status: null,
    search: '',
    is_active: null,
    is_blocked: null,
  });

  const {
    users,
    total,
    isLoading: isLoadingUsers,
    error: usersError,
    refetch: refetchUsers,
    blockUser,
    unblockUser,
    isBlocking,
    isUnblocking,
  } = useUsers(filters);

  const {
    pendingKYC,
    isLoadingPending,
    approveKYC,
    rejectKYC,
    isApproving,
    isRejecting,
  } = useKYCAdmin();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kycFilter, setKycFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState({ start: '', end: '' });
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [showUserDetail, setShowUserDetail] = useState(null);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showActivityLogs, setShowActivityLogs] = useState(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Update filters when search/filter changes
  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      search: searchTerm || undefined,
      role: roleFilter !== 'all' ? roleFilter : undefined,
      kyc_status: kycFilter !== 'all' ? kycFilter : undefined,
      is_active: statusFilter === 'active' ? true : statusFilter === 'blocked' ? false : undefined,
      is_blocked: statusFilter === 'blocked' ? true : undefined,
    }));
  }, [searchTerm, statusFilter, kycFilter, roleFilter]);

  // Filter users (client-side filtering for date range only)
  const filteredUsers = useMemo(() => {
    let result = users;

    // Date range filter (client-side)
    if (dateRangeFilter.start || dateRangeFilter.end) {
      result = result.filter(user => {
        const userDate = user.created_at ? new Date(user.created_at) : null;
        if (!userDate) return false;

        if (dateRangeFilter.start) {
          const startDate = new Date(dateRangeFilter.start);
          startDate.setHours(0, 0, 0, 0);
          if (userDate < startDate) return false;
        }
        if (dateRangeFilter.end) {
          const endDate = new Date(dateRangeFilter.end);
          endDate.setHours(23, 59, 59, 999);
          if (userDate > endDate) return false;
        }
        return true;
      });
    }

    return result;
  }, [users, dateRangeFilter]);

  const handleSelectUser = (userId) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === filteredUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredUsers.map(u => u.id));
    }
  };

  const handleBulkApprove = async () => {
    try {
      const kycToApprove = selectedUsers
        .map(userId => {
          const kyc = pendingKYC.find(k => k.user_id === userId);
          return kyc ? { kycId: kyc.id, userId } : null;
        })
        .filter(Boolean);

      await Promise.all(
        kycToApprove.map(({ kycId }) => approveKYC({ kycId, adminNotes: 'Bulk approval' }))
      );

      toast.success(`Đã phê duyệt ${kycToApprove.length} KYC`);
      setSelectedUsers([]);
      setShowBulkActions(false);
    } catch (error) {
      toast.error(`Lỗi: ${error.message}`);
    }
  };

  const handleBulkReject = async () => {
    try {
      const kycToReject = selectedUsers
        .map(userId => {
          const kyc = pendingKYC.find(k => k.user_id === userId);
          return kyc ? { kycId: kyc.id, userId } : null;
        })
        .filter(Boolean);

      await Promise.all(
        kycToReject.map(({ kycId }) =>
          rejectKYC({ kycId, reason: 'Bulk rejection', adminNotes: 'Bulk rejection' })
        )
      );

      toast.success(`Đã từ chối ${kycToReject.length} KYC`);
      setSelectedUsers([]);
      setShowBulkActions(false);
    } catch (error) {
      toast.error(`Lỗi: ${error.message}`);
    }
  };

  const handleBulkBlock = async () => {
    try {
      await Promise.all(selectedUsers.map(userId => blockUser(userId)));
      toast.success(`Đã khóa ${selectedUsers.length} người dùng`);
      setSelectedUsers([]);
      setShowBulkActions(false);
    } catch (error) {
      toast.error(`Lỗi: ${error.message}`);
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    const csvData = filteredUsers.map(user => ({
      ID: user.id,
      'Tên': user.name || 'N/A',
      'Email': user.email || 'N/A',
      'Số điện thoại': user.phone || 'N/A',
      'Vai trò': user.role || 'USER',
      'Trạng thái': user.is_active && !user.is_blocked ? 'Hoạt động' : user.is_blocked ? 'Đã khóa' : 'Không hoạt động',
      'KYC Status': user.kyc_status || 'NONE',
      'Địa chỉ ví': user.wallet_address || 'Chưa có',
      'Ngày đăng ký': user.created_at || 'N/A',
    }));

    const headers = Object.keys(csvData[0] || {});
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
    ].join('\n');

    const blob = new window.Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users-export-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    toast.success('Đã xuất CSV!');
  };

  // Export to Excel
  const handleExportExcel = () => {
    const excelData = filteredUsers.map(user => ({
      ID: user.id,
      'Tên': user.name || 'N/A',
      'Email': user.email || 'N/A',
      'Số điện thoại': user.phone || 'N/A',
      'Vai trò': user.role || 'USER',
      'Trạng thái': user.is_active && !user.is_blocked ? 'Hoạt động' : user.is_blocked ? 'Đã khóa' : 'Không hoạt động',
      'KYC Status': user.kyc_status || 'NONE',
      'Địa chỉ ví': user.wallet_address || 'Chưa có',
      'Ngày đăng ký': user.created_at || 'N/A',
    }));

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Users');
    XLSX.writeFile(workbook, `users-export-${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('Đã xuất Excel!');
  };

  // Get user activity logs (mock data - in production, fetch from backend API)
  const getUserActivityLogs = (userId) => {
    const user = users.find(u => u.id === userId);
    if (!user) return [];

    const logs = [
      {
        id: 1,
        action: 'Đăng ký tài khoản',
        timestamp: user.created_at || new Date().toISOString(),
        details: 'Người dùng đã đăng ký tài khoản mới',
      },
      {
        id: 2,
        action: 'Nộp hồ sơ KYC',
        timestamp: user.created_at ? new Date(new Date(user.created_at).getTime() + 3600000).toISOString() : new Date().toISOString(),
        details: 'Đã nộp hồ sơ xác thực danh tính',
      },
    ];

    if (user.kyc_status === 'APPROVED') {
      logs.push({
        id: 3,
        action: 'KYC được phê duyệt',
        timestamp: user.created_at ? new Date(new Date(user.created_at).getTime() + 7200000).toISOString() : new Date().toISOString(),
        details: 'Hồ sơ KYC đã được phê duyệt bởi admin',
      });
    } else if (user.kyc_status === 'REJECTED') {
      logs.push({
        id: 3,
        action: 'KYC bị từ chối',
        timestamp: user.created_at ? new Date(new Date(user.created_at).getTime() + 7200000).toISOString() : new Date().toISOString(),
        details: 'Hồ sơ KYC đã bị từ chối',
      });
    }

    if (user.wallet_address) {
      logs.push({
        id: 4,
        action: 'Tạo ví blockchain',
        timestamp: user.created_at ? new Date(new Date(user.created_at).getTime() + 10800000).toISOString() : new Date().toISOString(),
        details: `Địa chỉ ví: ${user.wallet_address}`,
      });
    }

    return logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  };

  const getKYCBadge = (kycStatus) => {
    const badges = {
      APPROVED: { variant: 'success', label: 'Đã phê duyệt' },
      PENDING: { variant: 'warning', label: 'Chờ phê duyệt' },
      REJECTED: { variant: 'error', label: 'Từ chối' },
      NONE: { variant: 'neutral', label: 'Chưa có' },
    };
    return badges[kycStatus] || { variant: 'neutral', label: kycStatus || 'NONE' };
  };

  return (
    <div className="user-management">
      <div className="page-header">
        <h1>Quản lý Người dùng</h1>
        <div className="header-actions">
          <div className="header-stats">
            {isLoadingUsers ? (
              <>
                <Skeleton width="80px" height="24px" style={{ display: 'inline-block', marginRight: '8px' }} />
                <Skeleton width="100px" height="24px" style={{ display: 'inline-block', marginRight: '8px' }} />
                <Skeleton width="90px" height="24px" style={{ display: 'inline-block' }} />
              </>
            ) : (
              <>
                <Badge variant="primary">Tổng: {total || users.length}</Badge>
                <Badge variant="warning">
                  Chờ duyệt: {isLoadingPending ? '...' : pendingKYC.length}
                </Badge>
                <Badge variant="info">Đã lọc: {filteredUsers.length}</Badge>
              </>
            )}
          </div>
          <div className="export-buttons">
            <Button
              variant="outline"
              size="small"
              onClick={handleExportCSV}
              disabled={filteredUsers.length === 0}
            >
              CSV
            </Button>
            <Button
              variant="outline"
              size="small"
              onClick={handleExportExcel}
              disabled={filteredUsers.length === 0}
            >
              Excel
            </Button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card className="filters-card">
        <div className="filters-header">
          <h3>Bộ lọc</h3>
          <Button
            variant="outline"
            size="small"
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
          >
            {showAdvancedFilters ? 'Ẩn' : 'Hiện'} bộ lọc nâng cao
          </Button>
        </div>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Tìm kiếm</label>
            <input
              type="text"
              placeholder="Tên, email, ID, số điện thoại, địa chỉ ví..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input search-input"
            />
          </div>
          <Select
            label="Trạng thái"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'active', label: 'Hoạt động' },
              { value: 'blocked', label: 'Đã khóa' },
            ]}
          />
          <Select
            label="KYC"
            value={kycFilter}
            onChange={(e) => setKycFilter(e.target.value)}
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'APPROVED', label: 'Đã phê duyệt' },
              { value: 'PENDING', label: 'Chờ phê duyệt' },
              { value: 'REJECTED', label: 'Từ chối' },
            ]}
          />
          <Select
            label="Vai trò"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'VOTER', label: 'Cử tri' },
              { value: 'ADMIN', label: 'Quản trị' },
              { value: 'AUDITOR', label: 'Kiểm toán' },
            ]}
          />
        </div>

        {/* Advanced Filters */}
        {showAdvancedFilters && (
          <div className="advanced-filters">
            <h4>Bộ lọc nâng cao</h4>
            <div className="advanced-filters-grid">
              <div className="form-group">
                <label className="form-label">Ngày đăng ký từ</label>
                <input
                  type="date"
                  value={dateRangeFilter.start}
                  onChange={(e) => setDateRangeFilter({ ...dateRangeFilter, start: e.target.value })}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Ngày đăng ký đến</label>
                <input
                  type="date"
                  value={dateRangeFilter.end}
                  onChange={(e) => setDateRangeFilter({ ...dateRangeFilter, end: e.target.value })}
                  className="form-input"
                />
              </div>
              <div className="filter-actions">
                <Button
                  variant="outline"
                  size="small"
                  onClick={() => {
                    setDateRangeFilter({ start: '', end: '' });
                    setSearchTerm('');
                    setStatusFilter('all');
                    setKycFilter('all');
                    setRoleFilter('all');
                  }}
                >
                  Xóa tất cả bộ lọc
                </Button>
              </div>
            </div>
          </div>
        )}

        {selectedUsers.length > 0 && (
          <div className="bulk-actions-bar">
            <span>{selectedUsers.length} người dùng đã chọn</span>
            <div className="bulk-buttons">
              <Button
                variant="outline"
                size="small"
                onClick={() => setShowBulkActions(true)}
              >
                Thao tác hàng loạt
              </Button>
              <Button
                variant="outline"
                size="small"
                onClick={() => setSelectedUsers([])}
              >
                Bỏ chọn
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Users Table */}
      <Card className="users-table-card">
        {isLoadingUsers ? (
          <div className="table-loading">
            <div className="loading-header">
              <Skeleton width="100%" height="40px" />
            </div>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="loading-row">
                <Skeleton width="30px" height="40px" />
                <Skeleton width="60px" height="40px" />
                <Skeleton width="150px" height="40px" />
                <Skeleton width="200px" height="40px" />
                <Skeleton width="100px" height="40px" />
                <Skeleton width="100px" height="40px" />
                <Skeleton width="100px" height="40px" />
                <Skeleton width="150px" height="40px" />
                <Skeleton width="200px" height="40px" />
              </div>
            ))}
            <div className="loading-message">
              <p>Đang tải dữ liệu người dùng...</p>
            </div>
          </div>
        ) : usersError ? (
          <div className="table-error">
            <EmptyState
              title="Lỗi tải dữ liệu"
              description={usersError.message || 'Không thể tải danh sách người dùng. Vui lòng thử lại.'}
            >
              <Button
                variant="primary"
                onClick={() => refetchUsers()}
                style={{ marginTop: '16px' }}
              >
                Thử lại
              </Button>
            </EmptyState>
          </div>
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            title="Không tìm thấy người dùng"
            description="Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm."
          />
        ) : (
          <div className="table-container">
            <table className="users-table">
              <thead>
                <tr>
                  <th>
                    <Checkbox
                      checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                      onChange={handleSelectAll}
                      disabled={isLoadingUsers}
                    />
                  </th>
                  <th>ID</th>
                  <th>Tên</th>
                  <th>Email</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th>KYC</th>
                  <th>Địa chỉ ví</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  return (
                    <tr key={user.id}>
                      <td>
                        <Checkbox
                          checked={selectedUsers.includes(user.id)}
                          onChange={() => handleSelectUser(user.id)}
                        />
                      </td>
                      <td>{user.id}</td>
                      <td>
                        <div className="user-name-cell">
                          {user.name || 'N/A'}
                        </div>
                      </td>
                      <td>{user.email || 'N/A'}</td>
                      <td>
                        <Badge variant="primary">{user.role || 'USER'}</Badge>
                      </td>
                      <td>
                        <Badge variant={user.is_active && !user.is_blocked ? 'success' : 'error'}>
                          {user.is_active && !user.is_blocked ? 'Hoạt động' : user.is_blocked ? 'Đã khóa' : 'Không hoạt động'}
                        </Badge>
                      </td>
                      <td>
                        <Badge variant={getKYCBadge(user.kyc_status).variant}>
                          {getKYCBadge(user.kyc_status).label}
                        </Badge>
                      </td>
                      <td className="wallet-address">
                        {user.wallet_address 
                          ? `${user.wallet_address.slice(0, 6)}...${user.wallet_address.slice(-4)}`
                          : 'Chưa có'
                        }
                      </td>
                      <td>
                        <div className="action-buttons">
                          <Button
                            variant="outline"
                            size="small"
                            onClick={() => setShowUserDetail(user)}
                          >
                            Chi tiết
                          </Button>
                          <Button
                            variant="outline"
                            size="small"
                            onClick={() => setShowActivityLogs(user.id)}
                          >
                            Lịch sử
                          </Button>
                          {user.kyc_status === 'PENDING' && (() => {
                            const kyc = pendingKYC.find(k => k.user_id === user.id);
                            return kyc ? (
                              <>
                                <Button
                                  variant="outline"
                                  size="small"
                                  onClick={async () => {
                                    try {
                                      await approveKYC({ kycId: kyc.id, adminNotes: 'Approved from user management' });
                                    } catch (error) {
                                      toast.error(`Lỗi: ${error.message}`);
                                    }
                                  }}
                                  disabled={isApproving}
                                >
                                  {isApproving ? 'Đang xử lý...' : 'Duyệt'}
                                </Button>
                                <Button
                                  variant="outline"
                                  size="small"
                                  onClick={async () => {
                                    try {
                                      await rejectKYC({ kycId: kyc.id, reason: 'Rejected from user management', adminNotes: 'Rejected from user management' });
                                    } catch (error) {
                                      toast.error(`Lỗi: ${error.message}`);
                                    }
                                  }}
                                  disabled={isRejecting}
                                >
                                  {isRejecting ? 'Đang xử lý...' : 'Từ chối'}
                                </Button>
                              </>
                            ) : null;
                          })()}
                          <Button
                            variant="outline"
                            size="small"
                            onClick={async () => {
                              try {
                                if (user.is_blocked) {
                                  await unblockUser(user.id);
                                } else {
                                  await blockUser(user.id);
                                }
                              } catch (error) {
                                toast.error(`Lỗi: ${error.message}`);
                              }
                            }}
                            disabled={isBlocking || isUnblocking}
                          >
                            {(isBlocking || isUnblocking) ? 'Đang xử lý...' : (user.is_blocked ? 'Mở khóa' : 'Khóa')}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* User Detail Modal */}
      <Modal
        isOpen={!!showUserDetail}
        onClose={() => setShowUserDetail(null)}
        title="Chi tiết người dùng"
        size="large"
      >
        {showUserDetail && (
          <div className="user-detail">
            <div className="detail-section">
              <h3>Thông tin cá nhân</h3>
              <div className="detail-grid">
                <div className="detail-item">
                  <strong>ID:</strong> {showUserDetail.id}
                </div>
                <div className="detail-item">
                  <strong>Tên:</strong> {showUserDetail.name || 'N/A'}
                </div>
                <div className="detail-item">
                  <strong>Email:</strong> {showUserDetail.email || 'N/A'}
                </div>
                <div className="detail-item">
                  <strong>Số điện thoại:</strong> {showUserDetail.phone || 'N/A'}
                </div>
                <div className="detail-item">
                  <strong>Vai trò:</strong> {showUserDetail.role || 'USER'}
                </div>
                <div className="detail-item">
                  <strong>Trạng thái:</strong> {showUserDetail.is_active && !showUserDetail.is_blocked ? 'Hoạt động' : showUserDetail.is_blocked ? 'Đã khóa' : 'Không hoạt động'}
                </div>
              </div>
            </div>

            <div className="detail-section">
              <h3>KYC</h3>
              <div className="detail-grid">
                <div className="detail-item">
                  <strong>Trạng thái KYC:</strong>
                  <Badge variant={getKYCBadge(showUserDetail.kyc_status).variant}>
                    {getKYCBadge(showUserDetail.kyc_status).label}
                  </Badge>
                </div>
                {showUserDetail.kycDocuments && (
                  <div className="detail-item full-width">
                    <strong>Tài liệu KYC:</strong>
                    <div className="kyc-documents">
                      {showUserDetail.kycDocuments.map((doc, idx) => (
                        <a key={idx} href={doc.url} target="_blank" rel="noopener noreferrer">
                          {doc.name}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="detail-section">
              <h3>Blockchain</h3>
              <div className="detail-grid">
                <div className="detail-item full-width">
                  <strong>Địa chỉ ví:</strong>
                  <code className="wallet-code">
                    {showUserDetail.wallet_address || 'Chưa có'}
                  </code>
                </div>
              </div>
            </div>

            <div className="modal-actions">
              {showUserDetail.kyc_status === 'PENDING' && (() => {
                const kyc = pendingKYC.find(k => k.user_id === showUserDetail.id);
                return kyc ? (
                  <>
                    <Button
                      variant="primary"
                      onClick={async () => {
                        try {
                          await approveKYC({ kycId: kyc.id, adminNotes: 'Approved from user detail' });
                          setShowUserDetail(null);
                        } catch (error) {
                          toast.error(`Lỗi: ${error.message}`);
                        }
                      }}
                      disabled={isApproving}
                    >
                      {isApproving ? 'Đang xử lý...' : 'Phê duyệt KYC'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={async () => {
                        try {
                          await rejectKYC({ kycId: kyc.id, reason: 'Rejected from user detail', adminNotes: 'Rejected from user detail' });
                          setShowUserDetail(null);
                        } catch (error) {
                          toast.error(`Lỗi: ${error.message}`);
                        }
                      }}
                      disabled={isRejecting}
                    >
                      {isRejecting ? 'Đang xử lý...' : 'Từ chối KYC'}
                    </Button>
                  </>
                ) : null;
              })()}
              <Button
                variant="outline"
                onClick={() => setShowUserDetail(null)}
              >
                Đóng
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Bulk Actions Modal */}
      <Modal
        isOpen={showBulkActions}
        onClose={() => setShowBulkActions(false)}
        title="Thao tác hàng loạt"
        size="small"
      >
        <div className="bulk-actions-modal">
          <p>Bạn đã chọn <strong>{selectedUsers.length}</strong> người dùng.</p>
          <div className="bulk-actions-list">
            <Button
              variant="primary"
              onClick={handleBulkApprove}
              className="bulk-action-btn"
            >
              Phê duyệt KYC hàng loạt
            </Button>
            <Button
              variant="outline"
              onClick={handleBulkReject}
              className="bulk-action-btn"
            >
              Từ chối KYC hàng loạt
            </Button>
            <Button
              variant="outline"
              onClick={handleBulkBlock}
              className="bulk-action-btn"
            >
              Khóa tài khoản hàng loạt
            </Button>
          </div>
        </div>
      </Modal>

      {/* Activity Logs Modal */}
      <Modal
        isOpen={!!showActivityLogs}
        onClose={() => setShowActivityLogs(null)}
        title="Lịch sử hoạt động"
        size="medium"
      >
        {showActivityLogs && (
          <div className="activity-logs">
            {getUserActivityLogs(showActivityLogs).length === 0 ? (
              <EmptyState
                title="Chưa có hoạt động"
                description="Người dùng này chưa có hoạt động nào được ghi nhận."
              />
            ) : (
              <div className="activity-logs-list">
                {getUserActivityLogs(showActivityLogs).map((log) => (
                  <div key={log.id} className="activity-log-item">
                    <div className="log-icon"></div>
                    <div className="log-content">
                      <div className="log-action">{log.action}</div>
                      <div className="log-details">{log.details}</div>
                      <div className="log-timestamp">
                        {new Date(log.timestamp).toLocaleString('vi-VN')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default UserManagement;
