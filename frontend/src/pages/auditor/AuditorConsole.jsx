import { useState } from 'react';
import { web3Service } from '../../services/web3Service';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import { toast } from 'react-hot-toast';
import './AuditorConsole.css';

const AuditorConsole = () => {
  const [searchType, setSearchType] = useState('transaction'); // transaction, block, address
  const [searchValue, setSearchValue] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [verificationHash, setVerificationHash] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);

  const handleSearch = async () => {
    if (!searchValue.trim()) {
      toast.error('Vui lòng nhập giá trị tìm kiếm');
      return;
    }

    setIsSearching(true);
    setSearchResult(null);

    try {
      const web3 = web3Service.getWeb3();
      let result = null;

      if (searchType === 'transaction') {
        const tx = await web3.eth.getTransaction(searchValue);
        const receipt = await web3.eth.getTransactionReceipt(searchValue);
        result = {
          type: 'transaction',
          data: {
            hash: tx.hash,
            from: tx.from,
            to: tx.to,
            value: web3.utils.fromWei(tx.value, 'ether'),
            gas: tx.gas.toString(),
            gasPrice: tx.gasPrice.toString(),
            nonce: tx.nonce.toString(),
            blockNumber: tx.blockNumber,
            blockHash: tx.blockHash,
            status: receipt?.status ? 'Success' : 'Failed',
            gasUsed: receipt?.gasUsed?.toString(),
            confirmations: receipt ? await web3.eth.getBlockNumber() - receipt.blockNumber : 0,
          },
        };
      } else if (searchType === 'block') {
        const block = await web3.eth.getBlock(searchValue);
        result = {
          type: 'block',
          data: {
            number: block.number,
            hash: block.hash,
            parentHash: block.parentHash,
            timestamp: new Date(block.timestamp * 1000).toLocaleString('vi-VN'),
            transactions: block.transactions.length,
            gasUsed: block.gasUsed.toString(),
            gasLimit: block.gasLimit.toString(),
            miner: block.miner,
          },
        };
      } else if (searchType === 'address') {
        const balance = await web3.eth.getBalance(searchValue);
        const txCount = await web3.eth.getTransactionCount(searchValue);
        result = {
          type: 'address',
          data: {
            address: searchValue,
            balance: web3.utils.fromWei(balance, 'ether'),
            transactionCount: txCount.toString(),
          },
        };
      }

      setSearchResult(result);
    } catch (error) {
      toast.error(`Lỗi: ${error.message}`);
      setSearchResult({ error: error.message });
    } finally {
      setIsSearching(false);
    }
  };

  const handleVerify = async () => {
    if (!verificationHash.trim()) {
      toast.error('Vui lòng nhập transaction hash');
      return;
    }

    try {
      const web3 = web3Service.getWeb3();
      const receipt = await web3.eth.getTransactionReceipt(verificationHash);
      
      if (!receipt) {
        setVerificationResult({
          valid: false,
          error: 'Transaction not found',
        });
        return;
      }

      // Verify transaction
      const block = await web3.eth.getBlock(receipt.blockNumber);
      const confirmations = await web3.eth.getBlockNumber() - receipt.blockNumber;

      setVerificationResult({
        valid: receipt.status,
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber.toString(),
        blockHash: receipt.blockHash,
        confirmations: confirmations.toString(),
        gasUsed: receipt.gasUsed.toString(),
        from: receipt.from,
        to: receipt.to,
        timestamp: new Date(block.timestamp * 1000).toLocaleString('vi-VN'),
      });

      toast.success('Xác minh thành công!');
    } catch (error) {
      setVerificationResult({
        valid: false,
        error: error.message,
      });
      toast.error(`Lỗi: ${error.message}`);
    }
  };

  return (
    <div className="auditor-console">
      <div className="console-header">
        <h1>Console Kiểm toán</h1>
        <p className="console-subtitle">Khám phá và xác minh dữ liệu blockchain</p>
      </div>

      {/* Blockchain Explorer */}
      <Card className="explorer-card">
        <h2>Blockchain Explorer</h2>
        <div className="explorer-search">
          <div className="search-type-selector">
            <button
              className={`search-type-btn ${searchType === 'transaction' ? 'active' : ''}`}
              onClick={() => setSearchType('transaction')}
            >
              Transaction
            </button>
            <button
              className={`search-type-btn ${searchType === 'block' ? 'active' : ''}`}
              onClick={() => setSearchType('block')}
            >
              Block
            </button>
            <button
              className={`search-type-btn ${searchType === 'address' ? 'active' : ''}`}
              onClick={() => setSearchType('address')}
            >
              Address
            </button>
          </div>
          <div className="search-input-group">
            <input
              type="text"
              placeholder={
                searchType === 'transaction' ? 'Transaction hash (0x...)' :
                searchType === 'block' ? 'Block number hoặc hash' :
                'Address (0x...)'
              }
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="search-input form-input"
            />
            <Button
              variant="primary"
              onClick={handleSearch}
              disabled={isSearching}
            >
              {isSearching ? 'Đang tìm...' : 'Tìm kiếm'}
            </Button>
          </div>
        </div>

        {isSearching && (
          <div className="search-loading">
            <Skeleton width="100%" height="200px" />
          </div>
        )}

        {searchResult && !searchResult.error && (
          <div className="search-result">
            <h3>Kết quả tìm kiếm</h3>
            <div className="result-content">
              {searchResult.type === 'transaction' && (
                <div className="result-section">
                  <div className="result-item">
                    <strong>Hash:</strong>
                    <code>{searchResult.data.hash}</code>
                  </div>
                  <div className="result-item">
                    <strong>From:</strong>
                    <code>{searchResult.data.from}</code>
                  </div>
                  <div className="result-item">
                    <strong>To:</strong>
                    <code>{searchResult.data.to || 'Contract Creation'}</code>
                  </div>
                  <div className="result-item">
                    <strong>Value:</strong>
                    <span>{searchResult.data.value} ETH</span>
                  </div>
                  <div className="result-item">
                    <strong>Status:</strong>
                    <Badge variant={searchResult.data.status === 'Success' ? 'success' : 'error'}>
                      {searchResult.data.status}
                    </Badge>
                  </div>
                  <div className="result-item">
                    <strong>Block Number:</strong>
                    <span>{searchResult.data.blockNumber}</span>
                  </div>
                  <div className="result-item">
                    <strong>Confirmations:</strong>
                    <span>{searchResult.data.confirmations}</span>
                  </div>
                  <div className="result-item">
                    <strong>Gas Used:</strong>
                    <span>{searchResult.data.gasUsed}</span>
                  </div>
                  <div className="result-actions">
                    <Button
                      variant="outline"
                      size="small"
                      onClick={() => window.open(`https://sepolia.etherscan.io/tx/${searchResult.data.hash}`, '_blank')}
                    >
                      Xem trên Etherscan
                    </Button>
                  </div>
                </div>
              )}

              {searchResult.type === 'block' && (
                <div className="result-section">
                  <div className="result-item">
                    <strong>Block Number:</strong>
                    <span>{searchResult.data.number}</span>
                  </div>
                  <div className="result-item">
                    <strong>Hash:</strong>
                    <code>{searchResult.data.hash}</code>
                  </div>
                  <div className="result-item">
                    <strong>Timestamp:</strong>
                    <span>{searchResult.data.timestamp}</span>
                  </div>
                  <div className="result-item">
                    <strong>Transactions:</strong>
                    <span>{searchResult.data.transactions}</span>
                  </div>
                  <div className="result-item">
                    <strong>Gas Used:</strong>
                    <span>{searchResult.data.gasUsed}</span>
                  </div>
                  <div className="result-item">
                    <strong>Miner:</strong>
                    <code>{searchResult.data.miner}</code>
                  </div>
                </div>
              )}

              {searchResult.type === 'address' && (
                <div className="result-section">
                  <div className="result-item">
                    <strong>Address:</strong>
                    <code>{searchResult.data.address}</code>
                  </div>
                  <div className="result-item">
                    <strong>Balance:</strong>
                    <span>{searchResult.data.balance} ETH</span>
                  </div>
                  <div className="result-item">
                    <strong>Transaction Count:</strong>
                    <span>{searchResult.data.transactionCount}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {searchResult?.error && (
          <Alert variant="error">
            {searchResult.error}
          </Alert>
        )}
      </Card>

      {/* Verification Tool */}
      <Card className="verification-card">
        <h2>Xác minh Tính toàn vẹn</h2>
        <p className="verification-description">
          Xác minh tính hợp lệ của transaction trên blockchain
        </p>
        <div className="verification-form">
          <div className="form-group">
            <label className="form-label">Transaction Hash</label>
            <input
              type="text"
              placeholder="0x..."
              value={verificationHash}
              onChange={(e) => setVerificationHash(e.target.value)}
              className="form-input verification-input"
            />
          </div>
          <Button variant="primary" onClick={handleVerify}>
            Xác minh
          </Button>
        </div>

        {verificationResult && (
          <div className={`verification-result ${verificationResult.valid ? 'valid' : 'invalid'}`}>
            <div className="result-header">
              <div className="result-icon">
                {verificationResult.valid ? '✓' : '✗'}
              </div>
              <h3>{verificationResult.valid ? 'Hợp lệ' : 'Không hợp lệ'}</h3>
            </div>
            {verificationResult.error ? (
              <Alert variant="error">{verificationResult.error}</Alert>
            ) : (
              <div className="result-details">
                <div className="result-item">
                  <strong>Transaction Hash:</strong>
                  <code>{verificationResult.transactionHash}</code>
                </div>
                <div className="result-item">
                  <strong>Block Number:</strong>
                  <span>{verificationResult.blockNumber}</span>
                </div>
                <div className="result-item">
                  <strong>Confirmations:</strong>
                  <span>{verificationResult.confirmations}</span>
                </div>
                <div className="result-item">
                  <strong>Gas Used:</strong>
                  <span>{verificationResult.gasUsed}</span>
                </div>
                <div className="result-item">
                  <strong>Timestamp:</strong>
                  <span>{verificationResult.timestamp}</span>
                </div>
                <div className="result-actions">
                  <Button
                    variant="outline"
                    size="small"
                    onClick={() => window.open(`https://sepolia.etherscan.io/tx/${verificationResult.transactionHash}`, '_blank')}
                  >
                    Xem trên Block Explorer
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Contract Inspector */}
      <Card className="contract-inspector-card">
        <h2>Smart Contract Inspector</h2>
        <div className="contract-info">
          <div className="info-item">
            <strong>VoterRegistry:</strong>
            <code>0x...</code>
          </div>
          <div className="info-item">
            <strong>VotingToken:</strong>
            <code>0x...</code>
          </div>
          <div className="info-item">
            <strong>ElectionFactory:</strong>
            <code>0x...</code>
          </div>
        </div>
        <div className="contract-actions">
          <Button variant="outline" size="small">
            Xem Source Code
          </Button>
          <Button variant="outline" size="small">
            Xem ABI
          </Button>
          <Button variant="outline" size="small">
            Xem Events
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default AuditorConsole;
