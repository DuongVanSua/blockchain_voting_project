import { useState } from 'react';
import { useWallet } from '../../hooks/useWallet';
import Button from '../common/Button';
import Modal from '../common/Modal';
import './WalletConnect.css';

const WalletConnect = () => {
  const {
    connect,
    disconnect,
    account: address,
    isConnected,
    isConnecting
  } = useWallet();

  const [showModal, setShowModal] = useState(false);


  const formatAddress = (addr) => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const handleConnect = async (providerType = 'injected') => {
    try {

      await connect(providerType);
      setShowModal(false);
    } catch (error) {
      console.error('Failed to connect wallet:', error);

    }
  };

  const handleDisconnect = () => {
    disconnect();
    setShowModal(false);
  };


  if (isConnected && address) {
    return (
      <div className="wallet-connected">
        {}
        <span className="status-dot"></span>
        <div className="wallet-address">
          {formatAddress(address)}
        </div>
        <Button
          variant="outline"
          size="small"
          onClick={handleDisconnect}
          className="ml-2"
        >
          Ngắt kết nối
        </Button>
      </div>
    );
  }


  return (
    <>
      <Button
        variant="primary"
        size="small"
        onClick={() => setShowModal(true)}
        disabled={isConnecting}
      >
        {isConnecting ? 'Đang kết nối...' : 'Kết nối ví'}
      </Button>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Kết nối ví"
      >
        <div className="wallet-connect-modal">
          <p className="mb-4 text-gray-600 text-sm">
            Chọn phương thức kết nối ví blockchain của bạn:
          </p>

          <div className="wallet-options">
            {}
            <button
              className="wallet-option"
              onClick={() => handleConnect('injected')}
            >
              <div className="wallet-icon">🦊</div>
              <div className="wallet-info">
                <div className="wallet-name">MetaMask</div>
                <div className="wallet-desc">Kết nối với ví trình duyệt</div>
              </div>
            </button>

            {}
            <button
              className="wallet-option"
              onClick={() => handleConnect('walletconnect')}
            >
              <div className="wallet-icon">🔷</div>
              <div className="wallet-info">
                <div className="wallet-name">WalletConnect</div>
                <div className="wallet-desc">Quét mã QR để kết nối</div>
              </div>
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default WalletConnect;