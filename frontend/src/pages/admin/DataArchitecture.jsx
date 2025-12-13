import { useState } from 'react';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import './DataArchitecture.css';

const DataArchitecture = () => {
  const [activeTab, setActiveTab] = useState('ipfs');

  const ipfsData = [
    {
      category: 'Election Metadata',
      items: [
        'Title, description, election type',
        'Start time, end time',
        'List of candidates (public info only)',
        'Election settings (vote type, public results)',
        'Banner images',
      ],
      status: 'implemented',
      note: 'Metadata được upload sau khi tạo election',
    },
    {
      category: 'Candidate Information',
      items: [
        'Candidate images',
        'Name, party affiliation',
        'Bio/manifesto',
        'Policies',
      ],
      status: 'implemented',
      note: 'Ảnh và metadata công khai',
    },
    {
      category: 'KYC Documents',
      items: [
        'ID front hash (CCCD mặt trước)',
        'ID back hash (CCCD mặt sau)',
        'Photo hash (ảnh chân dung)',
        'Verification hash (không chứa PII)',
      ],
      status: 'implemented',
      note: 'Chỉ lưu hash, không lưu raw data',
    },
    {
      category: 'Vote Receipts',
      items: [
        'Election address',
        'Candidate ID',
        'Vote hash',
        'Timestamp',
      ],
      status: 'implemented',
      note: 'Không chứa voter address để bảo vệ quyền riêng tư',
    },
    {
      category: 'Election Results Summary',
      items: [
        'Total votes',
        'Vote count per candidate',
        'Finalization timestamp',
        'Contract address',
      ],
      status: 'pending',
      note: 'Sẽ được upload sau khi election kết thúc',
    },
  ];

  const databaseData = [
    {
      category: 'User Accounts',
      items: [
        'Email (encrypted/hashed)',
        'Password hash (bcrypt)',
        'Name, phone',
        'Role (VOTER, ADMIN, etc.)',
        'Wallet address mapping',
        'KYC status',
        'Account status (active/blocked)',
      ],
      status: 'implemented',
      note: 'Dữ liệu nhạy cảm, chỉ lưu DB',
    },
    {
      category: 'Election Records',
      items: [
        'Contract address',
        'Status (UPCOMING, LIVE, CLOSED)',
        'Created by (user ID)',
        'Timestamps',
        'IPFS metadata hash (reference)',
      ],
      status: 'implemented',
      note: 'Metadata nội bộ, IPFS hash để reference',
    },
    {
      category: 'KYC Submissions',
      items: [
        'National ID (CCCD)',
        'Full name, date of birth',
        'Address, email, phone',
        'Document IPFS hashes',
        'Admin notes, rejected reason',
        'Transaction hash',
      ],
      status: 'implemented',
      note: 'Dữ liệu nhạy cảm, chỉ lưu DB',
    },
    {
      category: 'Vote Records',
      items: [
        'User ID, Election ID',
        'Voter address (blockchain)',
        'Candidate ID',
        'Transaction hash',
        'Receipt IPFS hash (reference)',
        'Timestamp',
      ],
      status: 'implemented',
      note: 'Mapping để query nhanh, IPFS hash để verify',
    },
    {
      category: 'Activity Logs',
      items: [
        'User actions',
        'System events',
        'IP address, user agent',
        'Timestamps',
      ],
      status: 'implemented',
      note: 'Audit trail nội bộ',
    },
    {
      category: 'System Configuration',
      items: [
        'System wallet (encrypted)',
        'Contract addresses',
        'System settings',
      ],
      status: 'implemented',
      note: 'Cấu hình hệ thống bảo mật',
    },
  ];

  const blockchainData = [
    {
      category: 'Election Smart Contracts',
      items: [
        'Election configuration',
        'Candidate list',
        'Vote counts',
        'Election state',
      ],
      status: 'implemented',
      note: 'Immutable, transparent',
    },
    {
      category: 'Voter Registry',
      items: [
        'Voter eligibility',
        'KYC approval status',
        'Voter addresses',
      ],
      status: 'implemented',
      note: 'Public registry',
    },
    {
      category: 'Vote Transactions',
      items: [
        'Transaction hashes',
        'Vote hashes (anonymized)',
        'Block numbers',
        'Timestamps',
      ],
      status: 'implemented',
      note: 'Immutable vote records',
    },
  ];

  const sensitiveData = [
    {
      item: 'Email addresses',
      reason: 'Có thể dùng để spam, phishing, deanonymize',
      location: 'Chỉ DB',
    },
    {
      item: 'Phone numbers',
      reason: 'Thông tin cá nhân nhạy cảm',
      location: 'Chỉ DB',
    },
    {
      item: 'National ID (CCCD)',
      reason: 'Thông tin định danh nhạy cảm',
      location: 'Chỉ DB',
    },
    {
      item: 'Raw vote data (voter → candidate)',
      reason: 'Có thể deanonymize voter',
      location: 'Chỉ lưu hash trên blockchain',
    },
    {
      item: 'Voter addresses trong receipts',
      reason: 'Có thể liên kết vote với voter',
      location: 'Đã loại bỏ khỏi IPFS receipts',
    },
    {
      item: 'Password hashes',
      reason: 'Bảo mật tài khoản',
      location: 'Chỉ DB, encrypted',
    },
  ];

  const renderDataList = (data) => {
    return data.map((item, index) => (
      <Card key={index} className="data-category-card">
        <div className="category-header">
          <h4>{item.category}</h4>
          <Badge variant={item.status === 'implemented' ? 'success' : 'warning'}>
            {item.status === 'implemented' ? '✅ Đã triển khai' : '⏳ Đang phát triển'}
          </Badge>
        </div>
        <ul className="data-items-list">
          {item.items.map((dataItem, idx) => (
            <li key={idx}>{dataItem}</li>
          ))}
        </ul>
        {item.note && (
          <p className="category-note">📝 {item.note}</p>
        )}
      </Card>
    ));
  };

  return (
    <div className="data-architecture">
      <div className="page-header">
        <h1>Kiến Trúc Dữ Liệu Hệ Thống</h1>
        <p className="page-subtitle">
          Phân loại và minh bạch về cách dữ liệu được lưu trữ trong hệ thống bầu cử phi tập trung
        </p>
      </div>

      <div className="tabs-container">
        <div className="tabs">
          <Button
            variant={activeTab === 'ipfs' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('ipfs')}
          >
            📦 IPFS (Minh bạch)
          </Button>
          <Button
            variant={activeTab === 'database' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('database')}
          >
            🗄️ Database (Bảo mật)
          </Button>
          <Button
            variant={activeTab === 'blockchain' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('blockchain')}
          >
            ⛓️ Blockchain (Bất biến)
          </Button>
          <Button
            variant={activeTab === 'sensitive' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('sensitive')}
          >
            🔒 Dữ liệu Nhạy cảm
          </Button>
        </div>
      </div>

      <div className="tab-content">
        {activeTab === 'ipfs' && (
          <div>
            <Card className="info-card">
              <h3>📦 Dữ liệu lưu trên IPFS</h3>
              <p>
                IPFS được sử dụng để lưu trữ dữ liệu <strong>minh bạch, công khai, bất biến</strong>.
                Tất cả dữ liệu trên IPFS có thể được truy cập công khai và verify tính toàn vẹn.
              </p>
              <div className="principles">
                <strong>Nguyên tắc:</strong>
                <ul>
                  <li>✅ Chỉ lưu dữ liệu công khai, không nhạy cảm</li>
                  <li>✅ Đảm bảo tính minh bạch và có thể audit</li>
                  <li>✅ Bất biến - không thể sửa đổi sau khi upload</li>
                  <li>✅ Phân tán - không phụ thuộc vào server trung tâm</li>
                </ul>
              </div>
            </Card>
            <div className="data-categories">
              {renderDataList(ipfsData)}
            </div>
          </div>
        )}

        {activeTab === 'database' && (
          <div>
            <Card className="info-card">
              <h3>🗄️ Dữ liệu lưu trên Database</h3>
              <p>
                Database (MySQL) được sử dụng để lưu trữ dữ liệu <strong>bảo mật, nội bộ, query nhanh</strong>.
                Dữ liệu trong database được bảo vệ và chỉ truy cập được qua API với authentication.
              </p>
              <div className="principles">
                <strong>Nguyên tắc:</strong>
                <ul>
                  <li>✅ Lưu dữ liệu nhạy cảm (PII, passwords)</li>
                  <li>✅ Mapping và relationships để query nhanh</li>
                  <li>✅ Session/token management</li>
                  <li>✅ Audit logs và system configuration</li>
                </ul>
              </div>
            </Card>
            <div className="data-categories">
              {renderDataList(databaseData)}
            </div>
          </div>
        )}

        {activeTab === 'blockchain' && (
          <div>
            <Card className="info-card">
              <h3>⛓️ Dữ liệu lưu trên Blockchain</h3>
              <p>
                Blockchain được sử dụng để lưu trữ dữ liệu <strong>bất biến, minh bạch, có thể verify</strong>.
                Tất cả transactions và state changes được ghi lại vĩnh viễn.
              </p>
              <div className="principles">
                <strong>Nguyên tắc:</strong>
                <ul>
                  <li>✅ Immutable records - không thể sửa đổi</li>
                  <li>✅ Transparent - mọi người có thể verify</li>
                  <li>✅ Decentralized - không phụ thuộc vào server</li>
                  <li>✅ Cryptographic proof - có thể verify tính toàn vẹn</li>
                </ul>
              </div>
            </Card>
            <div className="data-categories">
              {renderDataList(blockchainData)}
            </div>
          </div>
        )}

        {activeTab === 'sensitive' && (
          <div>
            <Card className="info-card warning">
              <h3>🔒 Dữ liệu Nhạy cảm - KHÔNG được lưu IPFS</h3>
              <p>
                Các dữ liệu sau đây <strong>KHÔNG BAO GIỜ</strong> được upload lên IPFS vì lý do bảo mật và quyền riêng tư.
              </p>
            </Card>
            <div className="sensitive-data-list">
              {sensitiveData.map((item, index) => (
                <Card key={index} className="sensitive-item-card">
                  <div className="sensitive-header">
                    <h4>❌ {item.item}</h4>
                    <Badge variant="danger">Chỉ DB</Badge>
                  </div>
                  <p className="sensitive-reason">
                    <strong>Lý do:</strong> {item.reason}
                  </p>
                  <p className="sensitive-location">
                    <strong>Vị trí lưu:</strong> {item.location}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>

      <Card className="summary-card">
        <h3>📊 Tổng Kết</h3>
        <div className="summary-grid">
          <div className="summary-item">
            <div className="summary-icon">📦</div>
            <div className="summary-content">
              <h4>IPFS</h4>
              <p>Dữ liệu minh bạch, công khai</p>
              <Badge variant="success">{ipfsData.filter(d => d.status === 'implemented').length}/{ipfsData.length} đã triển khai</Badge>
            </div>
          </div>
          <div className="summary-item">
            <div className="summary-icon">🗄️</div>
            <div className="summary-content">
              <h4>Database</h4>
              <p>Dữ liệu bảo mật, nội bộ</p>
              <Badge variant="success">{databaseData.filter(d => d.status === 'implemented').length}/{databaseData.length} đã triển khai</Badge>
            </div>
          </div>
          <div className="summary-item">
            <div className="summary-icon">⛓️</div>
            <div className="summary-content">
              <h4>Blockchain</h4>
              <p>Dữ liệu bất biến, minh bạch</p>
              <Badge variant="success">{blockchainData.filter(d => d.status === 'implemented').length}/{blockchainData.length} đã triển khai</Badge>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default DataArchitecture;

