import { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useElectionResults } from '../../hooks/useElectionResults';
import { useElectionManagement } from '../../hooks/useElectionManagement';
import PieChart from '../../components/charts/PieChart';
import BarChart from '../../components/charts/BarChart';
import HeatMap from '../../components/charts/HeatMap';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Skeleton from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import { toast } from 'react-hot-toast';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './ResultsCenter.css';

const ResultsCenter = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const electionAddress = searchParams.get('election');
  const { results, isLoading, refetch } = useElectionResults(electionAddress);
  const { allElections } = useElectionManagement();
  const [selectedElection, setSelectedElection] = useState(electionAddress);
  const [viewMode, setViewMode] = useState('overview'); // overview, detailed, analysis, verification
  const [analysisTab, setAnalysisTab] = useState('overview'); // overview, region, timeline, demographics
  const [verificationHash, setVerificationHash] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  const [isLive, setIsLive] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [voteHistory, setVoteHistory] = useState([]); // Track vote history for timeline

  // Find election info
  const electionInfo = useMemo(() => {
    if (!allElections || !selectedElection) return null;
    return allElections.find(e => 
      (e.electionAddress || e.address) === selectedElection
    );
  }, [allElections, selectedElection]);

  // Check if election is still live
  useEffect(() => {
    if (!electionInfo) {
      setIsLive(false);
      return;
    }
    const now = new Date().getTime() / 1000;
    const startTime = electionInfo.startTime || 0;
    const endTime = electionInfo.endTime || 0;
    setIsLive(now >= startTime && now <= endTime);
  }, [electionInfo]);

  // Real-time polling for live elections
  useEffect(() => {
    if (!isLive || !autoRefresh || !selectedElection) return;

    const interval = window.setInterval(() => {
      refetch();
      // Track vote count changes for timeline
      if (results?.totalVotes) {
        setVoteHistory(prev => {
          const newEntry = {
            timestamp: new Date().toISOString(),
            totalVotes: results.totalVotes,
            candidates: results.candidates?.map(c => ({
              candidateId: c.candidateId,
              voteCount: c.voteCount,
            })) || [],
          };
          // Keep last 50 entries
          return [...prev.slice(-49), newEntry];
        });
      }
    }, 10000); // Poll every 10 seconds

    return () => window.clearInterval(interval);
  }, [isLive, autoRefresh, selectedElection, refetch, results]);

  // Get winner
  const winner = useMemo(() => {
    if (!results || !results.candidates || results.candidates.length === 0) return null;
    return results.candidates.reduce((prev, current) => 
      (prev.voteCount > current.voteCount) ? prev : current
    );
  }, [results]);

  // Prepare chart data
  const pieChartData = useMemo(() => {
    if (!results || !results.candidates) return [];
    return results.candidates.map(c => ({
      name: c.name,
      value: c.voteCount || 0,
    }));
  }, [results]);

  const barChartData = useMemo(() => {
    if (!results || !results.candidates) return [];
    return results.candidates
      .sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0))
      .map(c => ({
        name: c.name,
        votes: c.voteCount || 0,
        percentage: c.percentage || 0,
      }));
  }, [results]);

  // Timeline data for analysis
  const timelineData = useMemo(() => {
    if (!voteHistory || voteHistory.length === 0) return [];
    
    return voteHistory.map(entry => {
      const data = {
        time: new Date(entry.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        total: entry.totalVotes,
      };
      
      // Add vote count for each candidate
      entry.candidates?.forEach(candidate => {
        const candidateName = results?.candidates?.find(c => c.candidateId === candidate.candidateId)?.name || `Candidate ${candidate.candidateId}`;
        data[candidateName] = candidate.voteCount;
      });
      
      return data;
    });
  }, [voteHistory, results]);

  // Mock region data for heatmap (in production, fetch from backend)
  const regionData = useMemo(() => {
    const regions = [
      { id: 'hanoi', name: 'Hà Nội' },
      { id: 'hcm', name: 'TP.HCM' },
      { id: 'danang', name: 'Đà Nẵng' },
      { id: 'cantho', name: 'Cần Thơ' },
      { id: 'haiphong', name: 'Hải Phòng' },
      { id: 'hue', name: 'Huế' },
      { id: 'nhatrang', name: 'Nha Trang' },
      { id: 'dalat', name: 'Đà Lạt' },
    ];
    
    // Distribute votes randomly across regions (mock data)
    const totalVotes = results?.totalVotes || 0;
    return regions.map(region => ({
      regionId: region.id,
      votes: Math.floor(totalVotes * (0.1 + Math.random() * 0.15)), // 10-25% of total votes per region
    }));
  }, [results]);

  const handleElectionChange = (address) => {
    setSelectedElection(address);
    setSearchParams({ election: address });
    setVoteHistory([]); // Reset vote history
  };

  const handleVerify = async () => {
    if (!verificationHash.trim()) {
      toast.error('Vui lòng nhập transaction hash');
      return;
    }

    try {
      // Verify transaction on blockchain
      // In production, this would call backend API or directly query blockchain
      const web3Service = await import('../../services/web3Service').then(m => m.default);
      const web3 = web3Service.getWeb3();
      
      if (!web3) {
        toast.error('Không thể kết nối đến blockchain');
        return;
      }

      const receipt = await web3.eth.getTransactionReceipt(verificationHash);
      
      if (receipt && receipt.status) {
        const block = await web3.eth.getBlock(receipt.blockNumber);
        const confirmations = await web3.eth.getBlockNumber() - receipt.blockNumber;
        
        setVerificationResult({
          valid: true,
          transactionHash: verificationHash,
          blockNumber: receipt.blockNumber.toString(),
          timestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
          confirmations,
        });
        toast.success('Xác minh thành công!');
      } else {
        setVerificationResult({
          valid: false,
          transactionHash: verificationHash,
          error: 'Transaction không hợp lệ hoặc chưa được xác nhận',
        });
        toast.error('Transaction không hợp lệ');
      }
    } catch (error) {
      setVerificationResult({
        valid: false,
        transactionHash: verificationHash,
        error: error.message || 'Không thể xác minh transaction',
      });
      toast.error(`Lỗi xác minh: ${error.message || 'Không thể xác minh'}`);
    }
  };

  // Export to PDF
  const handleExportPDF = useCallback(() => {
    if (!results || !electionInfo) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    let yPos = margin;

    // Title
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('KẾT QUẢ BẦU CỬ', pageWidth / 2, yPos, { align: 'center' });
    yPos += 10;

    // Election info
    doc.setFontSize(14);
    doc.setFont('helvetica', 'normal');
    doc.text(`Cuộc bầu cử: ${electionInfo.title || electionInfo.name || 'N/A'}`, margin, yPos);
    yPos += 8;
    doc.text(`Tổng số phiếu: ${results.totalVotes || 0}`, margin, yPos);
    yPos += 8;
    doc.text(`Số ứng viên: ${results.candidates?.length || 0}`, margin, yPos);
    yPos += 15;

    // Results table
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Kết quả chi tiết:', margin, yPos);
    yPos += 10;

    const tableData = results.candidates
      ?.sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0))
      .map((c, index) => [
        index + 1,
        c.name,
        c.voteCount || 0,
        `${(c.percentage || 0).toFixed(2)}%`,
      ]) || [];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    
    // Table header
    doc.setFont('helvetica', 'bold');
    doc.text('Hạng', margin, yPos);
    doc.text('Ứng viên', margin + 20, yPos);
    doc.text('Số phiếu', margin + 100, yPos);
    doc.text('Tỷ lệ', margin + 140, yPos);
    yPos += 8;

    // Table rows
    doc.setFont('helvetica', 'normal');
    tableData.forEach((row) => {
      if (yPos > doc.internal.pageSize.getHeight() - 30) {
        doc.addPage();
        yPos = margin;
      }
      doc.text(row[0].toString(), margin, yPos);
      doc.text(row[1], margin + 20, yPos);
      doc.text(row[2].toString(), margin + 100, yPos);
      doc.text(row[3], margin + 140, yPos);
      yPos += 7;
    });

    // Footer
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.text(
      `Xuất ngày: ${new Date().toLocaleString('vi-VN')}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    );

    doc.save(`ket-qua-bau-cu-${electionInfo.title || 'election'}-${Date.now()}.pdf`);
    toast.success('Đã tải về PDF!');
  }, [results, electionInfo]);

  // Export to Excel
  const handleExportExcel = useCallback(() => {
    if (!results || !electionInfo) return;

    const workbook = XLSX.utils.book_new();

    // Results sheet
    const resultsData = [
      ['KẾT QUẢ BẦU CỬ'],
      ['Cuộc bầu cử:', electionInfo.title || electionInfo.name || 'N/A'],
      ['Tổng số phiếu:', results.totalVotes || 0],
      ['Số ứng viên:', results.candidates?.length || 0],
      [],
      ['Hạng', 'Ứng viên', 'Đảng phái', 'Số phiếu', 'Tỷ lệ %'],
      ...(results.candidates
        ?.sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0))
        .map((c, index) => [
          index + 1,
          c.name,
          c.party || 'Độc lập',
          c.voteCount || 0,
          (c.percentage || 0).toFixed(2),
        ]) || []),
    ];

    const resultsSheet = XLSX.utils.aoa_to_sheet(resultsData);
    XLSX.utils.book_append_sheet(workbook, resultsSheet, 'Kết quả');

    // Timeline sheet (if available)
    if (timelineData.length > 0) {
      const timelineSheet = XLSX.utils.json_to_sheet(timelineData);
      XLSX.utils.book_append_sheet(workbook, timelineSheet, 'Timeline');
    }

    XLSX.writeFile(workbook, `ket-qua-bau-cu-${electionInfo.title || 'election'}-${Date.now()}.xlsx`);
    toast.success('Đã tải về Excel!');
  }, [results, electionInfo, timelineData]);

  if (isLoading) {
    return (
      <div className="results-center">
        <div className="results-loading">
          <Skeleton width="100%" height="200px" />
          <Skeleton width="100%" height="400px" />
        </div>
      </div>
    );
  }

  if (!selectedElection) {
    return (
      <div className="results-center">
        <EmptyState
            icon=""
          title="Chưa chọn cuộc bầu cử"
          description="Vui lòng chọn một cuộc bầu cử để xem kết quả."
        />
      </div>
    );
  }

  if (!results) {
    return (
      <div className="results-center">
        <EmptyState
            icon=""
          title="Chưa có kết quả"
          description="Cuộc bầu cử này chưa có kết quả hoặc chưa kết thúc."
        />
      </div>
    );
  }

  return (
    <div className="results-center">
      {/* Header */}
      <div className="results-header">
        <div>
          <h1>Kết quả Bầu cử</h1>
          {electionInfo && (
            <p className="election-title">{electionInfo.title || electionInfo.name}</p>
          )}
        </div>
        <div className="header-actions">
          {isLive && (
            <>
              <Badge variant="success">Đang diễn ra</Badge>
              <label className="auto-refresh-toggle">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                />
                <span>Tự động làm mới</span>
              </label>
            </>
          )}
          {!isLive && (
            <Badge variant="neutral">Đã kết thúc</Badge>
          )}
          <Button variant="outline" size="small" onClick={() => refetch()}>
            Làm mới
          </Button>
          <div className="export-buttons">
            <Button variant="outline" size="small" onClick={handleExportPDF}>
              📄 PDF
            </Button>
            <Button variant="outline" size="small" onClick={handleExportExcel}>
              📊 Excel
            </Button>
          </div>
        </div>
      </div>

      {/* Election Selector */}
      {allElections && allElections.length > 1 && (
        <Card className="election-selector">
          <label>Chọn cuộc bầu cử:</label>
          <select
            value={selectedElection || ''}
            onChange={(e) => handleElectionChange(e.target.value)}
            className="election-select"
          >
            <option value="">-- Chọn cuộc bầu cử --</option>
            {allElections.map(election => (
              <option 
                key={election.electionAddress || election.address} 
                value={election.electionAddress || election.address}
              >
                {election.title || election.name || 'Cuộc bầu cử'}
              </option>
            ))}
          </select>
        </Card>
      )}

      {/* Tabs */}
      <div className="results-tabs">
        <button
          className={`tab-button ${viewMode === 'overview' ? 'active' : ''}`}
          onClick={() => setViewMode('overview')}
        >
          Tổng quan
        </button>
        <button
          className={`tab-button ${viewMode === 'detailed' ? 'active' : ''}`}
          onClick={() => setViewMode('detailed')}
        >
          Chi tiết
        </button>
        <button
          className={`tab-button ${viewMode === 'analysis' ? 'active' : ''}`}
          onClick={() => setViewMode('analysis')}
        >
          Phân tích
        </button>
        <button
          className={`tab-button ${viewMode === 'verification' ? 'active' : ''}`}
          onClick={() => setViewMode('verification')}
        >
          Xác minh
        </button>
      </div>

      {/* Overview Tab */}
      {viewMode === 'overview' && (
        <>
          {/* Stats Cards */}
          <div className="stats-grid">
            <Card className="stat-card">
              <div className="stat-label">Tổng số phiếu</div>
              <div className="stat-value">{results.totalVotes || 0}</div>
              {isLive && <div className="stat-badge">Live</div>}
            </Card>
            <Card className="stat-card">
              <div className="stat-label">Tỷ lệ bỏ phiếu</div>
              <div className="stat-value">
                {electionInfo?.totalVoters 
                  ? `${((results.totalVotes || 0) / electionInfo.totalVoters * 100).toFixed(1)}%`
                  : 'N/A'
                }
              </div>
            </Card>
            <Card className="stat-card">
              <div className="stat-label">Số ứng viên</div>
              <div className="stat-value">{results.candidates?.length || 0}</div>
            </Card>
          </div>

          {/* Winner Section */}
          {winner && (
            <Card className="winner-card">
              <div className="winner-badge">👑</div>
              <h2>Người chiến thắng</h2>
              <div className="winner-info">
                {winner.image && (
                  <img src={winner.image} alt={winner.name} className="winner-image" />
                )}
                <div className="winner-details">
                  <h3>{winner.name}</h3>
                  <p className="winner-party">{winner.party || 'Độc lập'}</p>
                  <div className="winner-stats">
                    <div className="winner-stat">
                      <span className="stat-label">Số phiếu:</span>
                      <span className="stat-value">{winner.voteCount || 0}</span>
                    </div>
                    <div className="winner-stat">
                      <span className="stat-label">Tỷ lệ:</span>
                      <span className="stat-value">{(winner.percentage || 0).toFixed(2)}%</span>
                    </div>
                  </div>
                  <div className="winner-progress">
                    <div 
                      className="progress-bar-fill"
                      style={{ width: `${winner.percentage || 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Charts */}
          <div className="charts-grid">
            <Card className="chart-card">
              <h3>Phân bố phiếu bầu</h3>
              <PieChart data={pieChartData} />
            </Card>
            <Card className="chart-card">
              <h3>So sánh số phiếu</h3>
              <BarChart data={barChartData} dataKey="votes" xKey="name" />
            </Card>
          </div>
        </>
      )}

      {/* Detailed Tab */}
      {viewMode === 'detailed' && (
        <Card className="detailed-results">
          <h2>Kết quả chi tiết</h2>
          <div className="results-table">
            <div className="table-header">
              <div className="table-col rank-col">Hạng</div>
              <div className="table-col name-col">Ứng viên</div>
              <div className="table-col votes-col">Số phiếu</div>
              <div className="table-col percentage-col">Tỷ lệ</div>
              <div className="table-col chart-col">Biểu đồ</div>
            </div>
            {results.candidates
              ?.sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0))
              .map((candidate, index) => (
                <div key={candidate.candidateId} className="table-row">
                  <div className="table-col rank-col">
                    {index === 0 && <span className="medal">🥇</span>}
                    {index === 1 && <span className="medal">🥈</span>}
                    {index === 2 && <span className="medal">🥉</span>}
                    {index >= 3 && <span className="rank-number">#{index + 1}</span>}
                  </div>
                  <div className="table-col name-col">
                    <div className="candidate-name-row">
                      {candidate.image && (
                        <img src={candidate.image} alt={candidate.name} className="candidate-thumb" />
                      )}
                      <div>
                        <div className="candidate-name">{candidate.name}</div>
                        <div className="candidate-party">{candidate.party || 'Độc lập'}</div>
                      </div>
                    </div>
                  </div>
                  <div className="table-col votes-col">
                    <strong>{candidate.voteCount || 0}</strong> phiếu
                  </div>
                  <div className="table-col percentage-col">
                    <strong>{(candidate.percentage || 0).toFixed(2)}%</strong>
                  </div>
                  <div className="table-col chart-col">
                    <div className="mini-bar-chart">
                      <div 
                        className="mini-bar-fill"
                        style={{ width: `${candidate.percentage || 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </Card>
      )}

      {/* Analysis Tab */}
      {viewMode === 'analysis' && (
        <div className="analysis-container">
          {/* Analysis Sub-tabs */}
          <div className="analysis-tabs">
            <button
              className={`analysis-tab ${analysisTab === 'overview' ? 'active' : ''}`}
              onClick={() => setAnalysisTab('overview')}
            >
              Tổng quan
            </button>
            <button
              className={`analysis-tab ${analysisTab === 'region' ? 'active' : ''}`}
              onClick={() => setAnalysisTab('region')}
            >
              Theo khu vực
            </button>
            <button
              className={`analysis-tab ${analysisTab === 'timeline' ? 'active' : ''}`}
              onClick={() => setAnalysisTab('timeline')}
            >
              Theo thời gian
            </button>
            <button
              className={`analysis-tab ${analysisTab === 'demographics' ? 'active' : ''}`}
              onClick={() => setAnalysisTab('demographics')}
            >
              Nhân khẩu học
            </button>
          </div>

          {/* Overview Analysis */}
          {analysisTab === 'overview' && (
            <div className="analysis-content">
              <Card>
                <h3>Phân tích tổng quan</h3>
                <div className="analysis-stats">
                  <div className="analysis-stat">
                    <div className="analysis-stat-label">Tỷ lệ tham gia</div>
                    <div className="analysis-stat-value">
                      {electionInfo?.totalVoters 
                        ? `${((results.totalVotes || 0) / electionInfo.totalVoters * 100).toFixed(1)}%`
                        : 'N/A'
                      }
                    </div>
                  </div>
                  <div className="analysis-stat">
                    <div className="analysis-stat-label">Số phiếu/giờ (trung bình)</div>
                    <div className="analysis-stat-value">
                      {voteHistory.length > 1
                        ? Math.round((results.totalVotes || 0) / Math.max(voteHistory.length, 1))
                        : 'N/A'
                      }
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Region Analysis */}
          {analysisTab === 'region' && (
            <Card className="analysis-content">
              <h3>Phân bố theo khu vực</h3>
              <HeatMap
                data={regionData}
                regions={[
                  { id: 'hanoi', name: 'Hà Nội' },
                  { id: 'hcm', name: 'TP.HCM' },
                  { id: 'danang', name: 'Đà Nẵng' },
                  { id: 'cantho', name: 'Cần Thơ' },
                  { id: 'haiphong', name: 'Hải Phòng' },
                  { id: 'hue', name: 'Huế' },
                  { id: 'nhatrang', name: 'Nha Trang' },
                  { id: 'dalat', name: 'Đà Lạt' },
                ]}
                onRegionClick={(region, data) => {
                  toast.info(`${region.name}: ${data.votes} phiếu`);
                }}
              />
            </Card>
          )}

          {/* Timeline Analysis */}
          {analysisTab === 'timeline' && (
            <Card className="analysis-content">
              <h3>Biểu đồ theo thời gian</h3>
              {timelineData.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={timelineData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="total" stroke="#2563eb" strokeWidth={2} name="Tổng số phiếu" />
                    {results.candidates?.slice(0, 5).map((candidate, index) => {
                      const colors = ['#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
                      return (
                        <Line
                          key={candidate.candidateId}
                          type="monotone"
                          dataKey={candidate.name}
                          stroke={colors[index % colors.length]}
                          strokeWidth={2}
                          name={candidate.name}
                        />
                      );
                    })}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState
                  icon="📈"
                  title="Chưa có dữ liệu timeline"
                  description="Dữ liệu timeline sẽ được cập nhật khi cuộc bầu cử đang diễn ra."
                />
              )}
            </Card>
          )}

          {/* Demographics Analysis */}
          {analysisTab === 'demographics' && (
            <Card className="analysis-content">
              <h3>Phân tích nhân khẩu học</h3>
              <EmptyState
                icon=""
                title="Dữ liệu nhân khẩu học"
                description="Tính năng này sẽ hiển thị phân tích theo độ tuổi, giới tính khi có dữ liệu."
              />
            </Card>
          )}
        </div>
      )}

      {/* Verification Tab */}
      {viewMode === 'verification' && (
        <Card className="verification-card">
          <h2>Xác minh Giao dịch</h2>
          <p className="verification-description">
            Nhập transaction hash để xác minh tính hợp lệ của phiếu bầu trên blockchain.
          </p>

          <div className="verification-form">
            <div className="form-group">
              <label className="form-label">Transaction Hash</label>
              <input
                type="text"
                value={verificationHash}
                onChange={(e) => setVerificationHash(e.target.value)}
                placeholder="0x..."
                className="form-input verification-input"
              />
            </div>
            <Button variant="primary" onClick={handleVerify}>
              Xác minh
            </Button>
          </div>

          {verificationResult && (
            <div className={`verification-result ${verificationResult.valid ? 'valid' : 'invalid'}`}>
              <div className="result-icon">
                {verificationResult.valid ? '' : ''}
              </div>
              <div className="result-content">
                <h3>{verificationResult.valid ? 'Hợp lệ' : 'Không hợp lệ'}</h3>
                <div className="result-details">
                  <div className="result-item">
                    <span className="result-label">Transaction Hash:</span>
                    <span className="result-value">{verificationResult.transactionHash}</span>
                  </div>
                  <div className="result-item">
                    <span className="result-label">Block Number:</span>
                    <span className="result-value">{verificationResult.blockNumber}</span>
                  </div>
                  <div className="result-item">
                    <span className="result-label">Confirmations:</span>
                    <span className="result-value">{verificationResult.confirmations}</span>
                  </div>
                  <div className="result-item">
                    <span className="result-label">Thời gian:</span>
                    <span className="result-value">
                      {new Date(verificationResult.timestamp).toLocaleString('vi-VN')}
                    </span>
                  </div>
                </div>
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

          <div className="verification-info">
            <h4>Thông tin về xác minh</h4>
            <ul>
              <li>Mọi giao dịch trên blockchain đều có thể được xác minh công khai</li>
              <li>Transaction hash là mã định danh duy nhất cho mỗi phiếu bầu</li>
              <li>Bạn có thể sử dụng block explorer để xem chi tiết giao dịch</li>
            </ul>
          </div>
        </Card>
      )}
    </div>
  );
};

export default ResultsCenter;
