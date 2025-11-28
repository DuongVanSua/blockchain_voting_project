import { useState } from 'react';
import { useWallet } from '../../hooks/useWallet';
import Button from '../common/Button';
import Modal from '../common/Modal';
import './WalletConnect.css';

const WalletConnect = () => {
  const { connect, disconnect, account: address, isConnected, isConnecting } = useWallet();
  const [showModal, setShowModal] = useState(false);

  const handleConnect = async () => {
    try {
      await connect();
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
        <div className="wallet-address">
          {address.slice(0, 6)}...{address.slice(-4)}
        </div>
        <Button variant="outline" size="small" onClick={handleDisconnect}>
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
        size="small"
      >
        <div className="wallet-connect-modal">
          <p>Chọn phương thức kết nối ví:</p>
          <div className="wallet-options">
            <button className="wallet-option" onClick={handleConnect}>
              <span className="wallet-icon">🦊</span>
              <div>
                <div className="wallet-name">MetaMask</div>
                <div className="wallet-desc">Kết nối với MetaMask</div>
              </div>
            </button>
            <button className="wallet-option" onClick={handleConnect}>
              <span className="wallet-icon">🔷</span>
              <div>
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

