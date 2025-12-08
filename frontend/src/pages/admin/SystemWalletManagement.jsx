import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore';
import apiService from '../../services/apiService';
import toast from 'react-hot-toast';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import './SystemWalletManagement.css';

const SystemWalletManagement = () => {
  const navigate = useNavigate();
  const { user } = useAppStore();
  const [wallet, setWallet] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [privateKey, setPrivateKey] = useState(null);
  const [importMode, setImportMode] = useState(false);
  const [importKey, setImportKey] = useState('');

  // Check if user is SUPER_ADMIN
  useEffect(() => {
    if (user?.role !== 'SUPER_ADMIN') {
      toast.error('Chỉ SUPER_ADMIN mới có quyền truy cập trang này');
      navigate('/admin/dashboard');
    }
  }, [user, navigate]);

  // Load wallet info
  useEffect(() => {
    loadWallet();
  }, []);

  const loadWallet = async () => {
    try {
      setIsLoading(true);
      const response = await apiService.getSystemWallet();
      if (response.success || response.wallet_address) {
        setWallet(response);
      } else {
        setWallet(null);
      }
    } catch (error) {
      console.error('Error loading wallet:', error);
      setWallet(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateWallet = async () => {
    try {
      setIsCreating(true);
      const response = await apiService.createSystemWallet();
      
      if (response.success || response.wallet_address) {
        setWallet(response);
        // Show private key only once
        if (response.private_key) {
          setPrivateKey(response.private_key);
          setShowPrivateKey(true);
          toast.success('Ví đã được tạo thành công! Lưu private key ngay bây giờ.');
        } else {
          toast.success('Ví đã được tạo thành công!');
        }
      } else {
        toast.error(response.error || 'Không thể tạo ví');
      }
    } catch (error) {
      console.error('Error creating wallet:', error);
      toast.error(error.message || 'Không thể tạo ví');
    } finally {
      setIsCreating(false);
    }
  };

  const handleImportWallet = async () => {
    if (!importKey || importKey.trim().length === 0) {
      toast.error('Vui lòng nhập private key');
      return;
    }

    try {
      setIsCreating(true);
      const response = await apiService.createSystemWallet({ private_key: importKey.trim() });
      
      if (response.success || response.wallet_address) {
        setWallet(response);
        setImportMode(false);
        setImportKey('');
        // Show private key for confirmation
        if (response.private_key) {
          setPrivateKey(response.private_key);
          setShowPrivateKey(true);
        }
        toast.success('Ví đã được import thành công!');
      } else {
        toast.error(response.error || 'Không thể import ví');
      }
    } catch (error) {
      console.error('Error importing wallet:', error);
      toast.error(error.message || 'Không thể import ví');
    } finally {
      setIsCreating(false);
    }
  };

  const handleGetPrivateKey = async () => {
    try {
      const response = await apiService.getSystemWalletPrivateKey();
      if (response.private_key) {
        setPrivateKey(response.private_key);
        setShowPrivateKey(true);
        toast.success('Đã lấy private key. Lưu giữ cẩn thận!');
      } else {
        toast.error('Không thể lấy private key');
      }
    } catch (error) {
      console.error('Error getting private key:', error);
      toast.error(error.message || 'Không thể lấy private key');
    }
  };

  if (isLoading) {
    return (
      <div className="system-wallet-management">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Đang tải...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="system-wallet-management">
      <div className="page-header">
        <h1>Quản lý Ví Hệ Thống</h1>
        <p className="subtitle">Quản lý ví blockchain cho tài khoản SUPER_ADMIN</p>
      </div>

      {showPrivateKey && privateKey && (
        <Alert type="warning" className="private-key-alert">
          <div className="private-key-display">
            <h3>⚠️ LƯU Ý: Private Key chỉ hiển thị một lần!</h3>
            <p>Vui lòng lưu private key này ở nơi an toàn. Bạn sẽ không thể xem lại sau khi đóng cửa sổ này.</p>
            <div className="private-key-value">
              <code>{privateKey}</code>
              <Button
                variant="outline"
                size="small"
                onClick={() => {
                  if (window.navigator?.clipboard) {
                    window.navigator.clipboard.writeText(privateKey);
                    toast.success('Đã copy private key!');
                  } else {
                    toast.error('Trình duyệt không hỗ trợ copy');
                  }
                }}
              >
                📋 Copy
              </Button>
            </div>
            <Button
              variant="primary"
              onClick={() => {
                setShowPrivateKey(false);
                setPrivateKey(null);
              }}
            >
              Đã lưu, đóng cửa sổ
            </Button>
          </div>
        </Alert>
      )}

      {!wallet ? (
        <Card className="wallet-setup-card">
          <h2>Thiết lập Ví Hệ Thống</h2>
          <p>Bạn chưa có ví hệ thống. Hãy tạo mới hoặc import ví có sẵn.</p>

          {!importMode ? (
            <div className="wallet-actions">
              <Button
                variant="primary"
                onClick={handleCreateWallet}
                disabled={isCreating}
                className="action-button"
              >
                {isCreating ? 'Đang tạo...' : '🔑 Tạo Ví Mới'}
              </Button>
              <Button
                variant="outline"
                onClick={() => setImportMode(true)}
                disabled={isCreating}
                className="action-button"
              >
                📥 Import Ví Có Sẵn
              </Button>
            </div>
          ) : (
            <div className="import-form">
              <Alert type="info">
                Nhập private key của ví bạn muốn import. Private key sẽ được mã hóa và lưu trữ an toàn.
              </Alert>
              <div className="form-group">
                <label>Private Key:</label>
                <input
                  type="password"
                  value={importKey}
                  onChange={(e) => setImportKey(e.target.value)}
                  placeholder="0x..."
                  className="private-key-input"
                />
              </div>
              <div className="form-actions">
                <Button
                  variant="primary"
                  onClick={handleImportWallet}
                  disabled={isCreating || !importKey.trim()}
                >
                  {isCreating ? 'Đang import...' : 'Import Ví'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setImportMode(false);
                    setImportKey('');
                  }}
                  disabled={isCreating}
                >
                  Hủy
                </Button>
              </div>
            </div>
          )}
        </Card>
      ) : (
        <Card className="wallet-info-card">
          <h2>Thông Tin Ví Hệ Thống</h2>
          
          <div className="wallet-details">
            <div className="detail-item">
              <label>Địa chỉ ví:</label>
              <div className="value-with-copy">
                <code>{wallet.wallet_address}</code>
                <Button
                  variant="outline"
                  size="small"
                  onClick={() => {
                    if (window.navigator?.clipboard) {
                      window.navigator.clipboard.writeText(wallet.wallet_address);
                      toast.success('Đã copy địa chỉ ví!');
                    } else {
                      toast.error('Trình duyệt không hỗ trợ copy');
                    }
                  }}
                >
                  📋 Copy
                </Button>
              </div>
            </div>
            
            <div className="detail-item">
              <label>Ngày tạo:</label>
              <span>{new Date(wallet.created_at).toLocaleString('vi-VN')}</span>
            </div>
          </div>

          <Alert type="info" className="wallet-info-alert">
            <p>
              <strong>Ví hệ thống</strong> cho phép bạn tạo cuộc bầu cử mà không cần kết nối MetaMask.
              Private key được mã hóa và lưu trữ an toàn trong hệ thống.
            </p>
          </Alert>

          <div className="wallet-actions">
            <Button
              variant="outline"
              onClick={handleGetPrivateKey}
              className="action-button"
            >
              🔓 Lấy Private Key (Khôi phục)
            </Button>
            <Button
              variant="primary"
              onClick={() => navigate('/admin/elections')}
            >
              Tiếp tục tạo cuộc bầu cử
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};

export default SystemWalletManagement;

