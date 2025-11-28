import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useElectionManagement } from '../../hooks/useElectionManagement';
import { ipfsService } from '../../services/ipfsService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Textarea from '../../components/common/Textarea';
import Select from '../../components/common/Select';
import FileUpload from '../../components/common/FileUpload';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import Badge from '../../components/common/Badge';
import ProgressBar from '../../components/common/ProgressBar';
import ElectionTimeline from '../../components/features/admin/ElectionTimeline';
import { toast } from 'react-hot-toast';
import './AdminElectionManagement.css';

const AdminElectionManagement = () => {
  const navigate = useNavigate();
  const { createElection, isCreatingElection } = useElectionManagement();
  const [currentStep, setCurrentStep] = useState(1);
  const [showCandidateModal, setShowCandidateModal] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [draggedCandidate, setDraggedCandidate] = useState(null);
  const [deploymentProgress, setDeploymentProgress] = useState({
    isDeploying: false,
    step: '',
    progress: 0,
    contractAddress: null,
  });

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    electionType: 'PRESIDENTIAL',
    startTime: '',
    endTime: '',
    candidates: [],
    bannerImage: null,
    settings: {
      allowPublicResults: true,
      allowAudit: true,
      voteType: 'SINGLE_CHOICE',
    },
  });

  const [candidateForm, setCandidateForm] = useState({
    name: '',
    party: '',
    age: '',
    bio: '',
    image: null,
    policies: [],
  });

  const handleInputChange = (field) => (e) => {
    setFormData({ ...formData, [field]: e.target.value });
  };

  const handleSettingsChange = (field) => (e) => {
    setFormData({
      ...formData,
      settings: {
        ...formData.settings,
        [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
      },
    });
  };

  const handleAddCandidate = () => {
    if (!candidateForm.name) {
      toast.error('Vui lòng nhập tên ứng viên');
      return;
    }

    const candidate = {
      id: Date.now(),
      name: candidateForm.name,
      party: candidateForm.party || 'Độc lập',
      age: candidateForm.age,
      bio: candidateForm.bio,
      image: candidateForm.image,
      policies: candidateForm.policies,
    };

    if (editingCandidate) {
      const updated = formData.candidates.map(c =>
        c.id === editingCandidate.id ? candidate : c
      );
      setFormData({ ...formData, candidates: updated });
      setEditingCandidate(null);
    } else {
      setFormData({ ...formData, candidates: [...formData.candidates, candidate] });
    }

    setCandidateForm({
      name: '',
      party: '',
      age: '',
      bio: '',
      image: null,
      policies: [],
    });
    setShowCandidateModal(false);
    toast.success(editingCandidate ? 'Cập nhật ứng viên thành công' : 'Thêm ứng viên thành công');
  };

  const handleEditCandidate = (candidate) => {
    setCandidateForm({
      name: candidate.name,
      party: candidate.party,
      age: candidate.age,
      bio: candidate.bio,
      image: candidate.image,
      policies: candidate.policies || [],
    });
    setEditingCandidate(candidate);
    setShowCandidateModal(true);
  };

  const handleRemoveCandidate = (id) => {
    setFormData({
      ...formData,
      candidates: formData.candidates.filter(c => c.id !== id),
    });
    toast.success('Đã xóa ứng viên');
  };

  // Drag and drop handlers
  const handleDragStart = (e, index) => {
    setDraggedCandidate(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, dropIndex) => {
    e.preventDefault();
    if (draggedCandidate === null || draggedCandidate === dropIndex) {
      setDraggedCandidate(null);
      return;
    }

    const newCandidates = [...formData.candidates];
    const draggedItem = newCandidates[draggedCandidate];
    newCandidates.splice(draggedCandidate, 1);
    newCandidates.splice(dropIndex, 0, draggedItem);

    setFormData({ ...formData, candidates: newCandidates });
    setDraggedCandidate(null);
    toast.success('Đã sắp xếp lại ứng viên');
  };

  const handleDragEnd = () => {
    setDraggedCandidate(null);
  };

  const handleNext = () => {
    // Validation
    if (currentStep === 1) {
      if (!formData.title || !formData.description) {
        toast.error('Vui lòng điền đầy đủ thông tin');
        return;
      }
    } else if (currentStep === 2) {
      if (!formData.startTime || !formData.endTime) {
        toast.error('Vui lòng chọn thời gian');
        return;
      }
      const start = new Date(formData.startTime).getTime() / 1000;
      const end = new Date(formData.endTime).getTime() / 1000;
      if (end <= start) {
        toast.error('Thời gian kết thúc phải sau thời gian bắt đầu');
        return;
      }
    } else if (currentStep === 3) {
      if (formData.candidates.length < 2) {
        toast.error('Cần ít nhất 2 ứng viên');
        return;
      }
    }

    setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleSubmit = async () => {
    try {
      setDeploymentProgress({
        isDeploying: true,
        step: 'Đang tải lên banner...',
        progress: 10,
        contractAddress: null,
      });

      // Upload banner if exists
      let bannerHash = null;
      if (formData.bannerImage) {
        setDeploymentProgress(prev => ({ ...prev, step: 'Đang tải lên banner...', progress: 20 }));
        const uploadResult = await ipfsService.uploadFile(formData.bannerImage);
        if (uploadResult.success) {
          bannerHash = uploadResult.hash;
        }
      }

      // Upload candidate images
      setDeploymentProgress(prev => ({ ...prev, step: 'Đang tải lên ảnh ứng viên...', progress: 30 }));
      const candidatesWithImages = await Promise.all(
        formData.candidates.map(async (candidate, index) => {
          let imageHash = null;
          if (candidate.image) {
            const uploadResult = await ipfsService.uploadFile(candidate.image);
            if (uploadResult.success) {
              imageHash = uploadResult.hash;
            }
          }
          setDeploymentProgress(prev => ({
            ...prev,
            progress: 30 + ((index + 1) / formData.candidates.length) * 20,
          }));
          return {
            name: candidate.name,
            party: candidate.party,
            age: candidate.age,
            bio: candidate.bio,
            imageHash,
            policies: candidate.policies,
          };
        })
      );

      // Convert times to Unix timestamp
      const startTime = Math.floor(new Date(formData.startTime).getTime() / 1000);
      const endTime = Math.floor(new Date(formData.endTime).getTime() / 1000);

      // Create election
      setDeploymentProgress(prev => ({ ...prev, step: 'Đang compile smart contract...', progress: 60 }));
      
      await new Promise(resolve => window.setTimeout(resolve, 1000)); // Simulate compilation

      setDeploymentProgress(prev => ({ ...prev, step: 'Đang deploy lên blockchain...', progress: 70 }));

      createElection({
        title: formData.title,
        description: formData.description,
        electionType: formData.electionType,
        startTime,
        endTime,
        candidates: candidatesWithImages,
        bannerHash,
        settings: formData.settings,
      }, {
        onSuccess: (result) => {
          setDeploymentProgress(prev => ({
            ...prev,
            step: 'Đang chờ xác nhận...',
            progress: 90,
            contractAddress: result?.contractAddress || '0x...',
          }));

          window.setTimeout(() => {
            setDeploymentProgress(prev => ({
              ...prev,
              step: 'Hoàn tất!',
              progress: 100,
            }));

            window.setTimeout(() => {
              toast.success('Tạo cuộc bầu cử thành công!');
              navigate('/admin/dashboard');
            }, 1500);
          }, 2000);
        },
        onError: (error) => {
          setDeploymentProgress({
            isDeploying: false,
            step: 'Lỗi',
            progress: 0,
            contractAddress: null,
          });
          toast.error(`Lỗi: ${error.message}`);
        },
      });
    } catch (error) {
      setDeploymentProgress({
        isDeploying: false,
        step: 'Lỗi',
        progress: 0,
        contractAddress: null,
      });
      toast.error(`Lỗi: ${error.message}`);
    }
  };

  return (
    <div className="admin-election-management">
      <div className="page-header">
        <h1>Quản lý Cuộc Bầu cử</h1>
        <div className="header-actions">
          <Button
            variant={showPreview ? 'primary' : 'outline'}
            size="small"
            onClick={() => setShowPreview(!showPreview)}
          >
            {showPreview ? 'Ẩn Preview' : 'Xem Preview'}
          </Button>
          <Button variant="outline" onClick={() => navigate('/admin/dashboard')}>
            ← Về Dashboard
          </Button>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="form-progress">
        <div className={`progress-step ${currentStep >= 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>
          <div className="step-number">1</div>
          <div className="step-label">Thông tin cơ bản</div>
        </div>
        <div className="progress-line" />
        <div className={`progress-step ${currentStep >= 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}>
          <div className="step-number">2</div>
          <div className="step-label">Thời gian</div>
        </div>
        <div className="progress-line" />
        <div className={`progress-step ${currentStep >= 3 ? 'active' : ''} ${currentStep > 3 ? 'completed' : ''}`}>
          <div className="step-number">3</div>
          <div className="step-label">Ứng viên</div>
        </div>
        <div className="progress-line" />
        <div className={`progress-step ${currentStep >= 4 ? 'active' : ''}`}>
          <div className="step-number">4</div>
          <div className="step-label">Cài đặt</div>
        </div>
      </div>

      <div className={`form-container ${showPreview ? 'with-preview' : ''}`}>
        <Card className="form-card">
        {/* Step 1: Basic Info */}
        {currentStep === 1 && (
          <div className="form-step">
            <h2>Thông tin cơ bản</h2>
            <Input
              label="Tên cuộc bầu cử"
              value={formData.title}
              onChange={handleInputChange('title')}
              placeholder="Ví dụ: Bầu cử Tổng thống 2024"
              required
            />
            <Textarea
              label="Mô tả"
              value={formData.description}
              onChange={handleInputChange('description')}
              placeholder="Mô tả chi tiết về cuộc bầu cử..."
              rows={6}
              required
            />
            <Select
              label="Loại bầu cử"
              value={formData.electionType}
              onChange={(e) => setFormData({ ...formData, electionType: e.target.value })}
              options={[
                { value: 'PRESIDENTIAL', label: 'Bầu cử Tổng thống' },
                { value: 'PARLIAMENT', label: 'Bầu cử Quốc hội' },
                { value: 'LOCAL', label: 'Bầu cử Địa phương' },
              ]}
            />
            <FileUpload
              label="Banner (tùy chọn)"
              accept="image/*"
              onFileChange={(file) => setFormData({ ...formData, bannerImage: file })}
            />
          </div>
        )}

        {/* Step 2: Time Settings */}
        {currentStep === 2 && (
          <div className="form-step">
            <h2>Cài đặt thời gian</h2>
            <div className="time-settings-grid">
              <div className="time-inputs">
                <Input
                  label="Thời gian bắt đầu"
                  type="datetime-local"
                  value={formData.startTime}
                  onChange={handleInputChange('startTime')}
                  required
                />
                <Input
                  label="Thời gian kết thúc"
                  type="datetime-local"
                  value={formData.endTime}
                  onChange={handleInputChange('endTime')}
                  required
                />
                <Alert variant="info">
                  <strong>Lưu ý:</strong> Sau khi triển khai, thời gian không thể thay đổi.
                </Alert>
              </div>
              <div className="timeline-preview">
                <ElectionTimeline
                  startTime={formData.startTime}
                  endTime={formData.endTime}
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Candidates */}
        {currentStep === 3 && (
          <div className="form-step">
            <div className="step-header">
              <h2>Ứng viên</h2>
              <Button
                variant="primary"
                onClick={() => {
                  setEditingCandidate(null);
                  setCandidateForm({
                    name: '',
                    party: '',
                    age: '',
                    bio: '',
                    image: null,
                    policies: [],
                  });
                  setShowCandidateModal(true);
                }}
              >
                + Thêm ứng viên
              </Button>
            </div>

            {formData.candidates.length === 0 ? (
              <Alert variant="warning">
                Chưa có ứng viên nào. Vui lòng thêm ít nhất 2 ứng viên.
              </Alert>
            ) : (
              <div className="candidates-list">
                <Alert variant="info" style={{ marginBottom: '16px' }}>
                  💡 Kéo thả để sắp xếp lại thứ tự ứng viên
                </Alert>
                {formData.candidates.map((candidate, index) => (
                  <div
                    key={candidate.id}
                    className={`candidate-item ${draggedCandidate === index ? 'dragging' : ''}`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, index)}
                    onDragEnd={handleDragEnd}
                  >
                    <div className="candidate-drag-handle">☰</div>
                    <div className="candidate-info">
                      {candidate.image && (
                        <img 
                          src={candidate.image instanceof window.File ? window.URL.createObjectURL(candidate.image) : candidate.image} 
                          alt={candidate.name} 
                          className="candidate-thumb" 
                        />
                      )}
                      <div>
                        <h4>
                          {candidate.name}
                          <span className="candidate-order">#{index + 1}</span>
                        </h4>
                        <p>{candidate.party}</p>
                      </div>
                    </div>
                    <div className="candidate-actions">
                      <Button
                        variant="outline"
                        size="small"
                        onClick={() => handleEditCandidate(candidate)}
                      >
                        Sửa
                      </Button>
                      <Button
                        variant="outline"
                        size="small"
                        onClick={() => handleRemoveCandidate(candidate.id)}
                      >
                        Xóa
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 4: Settings */}
        {currentStep === 4 && (
          <div className="form-step">
            <h2>Cài đặt nâng cao</h2>
            <div className="settings-group">
              <h3>Loại bỏ phiếu</h3>
              <Select
                label=""
                value={formData.settings.voteType}
                onChange={handleSettingsChange('voteType')}
                options={[
                  { value: 'SINGLE_CHOICE', label: 'Chọn một ứng viên' },
                  { value: 'MULTIPLE_CHOICE', label: 'Chọn nhiều ứng viên' },
                  { value: 'RANKED_CHOICE', label: 'Xếp hạng ứng viên' },
                ]}
              />
            </div>
            <div className="settings-group">
              <h3>Quyền riêng tư</h3>
              <div className="switch-group">
                <label className="switch-label">
                  <input
                    type="checkbox"
                    checked={formData.settings.allowPublicResults}
                    onChange={handleSettingsChange('allowPublicResults')}
                  />
                  <span>Công khai kết quả real-time</span>
                </label>
                <label className="switch-label">
                  <input
                    type="checkbox"
                    checked={formData.settings.allowAudit}
                    onChange={handleSettingsChange('allowAudit')}
                  />
                  <span>Cho phép kiểm toán công khai</span>
                </label>
              </div>
            </div>

            {/* Review Summary */}
            <div className="review-summary">
              <h3>Tóm tắt</h3>
              <div className="summary-item">
                <strong>Tên:</strong> {formData.title}
              </div>
              <div className="summary-item">
                <strong>Loại:</strong> {formData.electionType}
              </div>
              <div className="summary-item">
                <strong>Thời gian:</strong> {formData.startTime} - {formData.endTime}
              </div>
              <div className="summary-item">
                <strong>Số ứng viên:</strong> {formData.candidates.length}
              </div>
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div className="form-actions">
          {currentStep > 1 && (
            <Button variant="outline" onClick={handleBack}>
              ← Quay lại
            </Button>
          )}
          <div className="actions-right">
            {currentStep < 4 ? (
              <Button variant="primary" onClick={handleNext}>
                Tiếp tục →
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={handleSubmit}
                disabled={isCreatingElection}
              >
                {isCreatingElection ? 'Đang tạo...' : 'Tạo cuộc bầu cử'}
              </Button>
            )}
          </div>
        </div>
        </Card>

        {/* Preview Panel */}
        {showPreview && (
          <Card className="preview-card">
            <div className="preview-header">
              <h3>Preview Cuộc Bầu cử</h3>
              <Badge variant="info">Xem trước</Badge>
            </div>
            <div className="preview-content">
              {formData.bannerImage && (
                <img
                  src={formData.bannerImage instanceof window.File ? window.URL.createObjectURL(formData.bannerImage) : formData.bannerImage}
                  alt="Banner"
                  className="preview-banner"
                />
              )}
              <h2 className="preview-title">{formData.title || 'Tên cuộc bầu cử'}</h2>
              <p className="preview-description">{formData.description || 'Mô tả cuộc bầu cử...'}</p>
              <div className="preview-candidates">
                <h4>Ứng viên ({formData.candidates.length})</h4>
                <div className="preview-candidates-grid">
                  {formData.candidates.map((candidate, index) => (
                    <div key={candidate.id} className="preview-candidate-card">
                      {candidate.image && (
                        <img
                          src={candidate.image instanceof window.File ? window.URL.createObjectURL(candidate.image) : candidate.image}
                          alt={candidate.name}
                          className="preview-candidate-image"
                        />
                      )}
                      <div className="preview-candidate-info">
                        <h5>{candidate.name}</h5>
                        <p>{candidate.party || 'Độc lập'}</p>
                        <span className="preview-candidate-order">#{index + 1}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {formData.startTime && formData.endTime && (
                <div className="preview-timeline">
                  <ElectionTimeline
                    startTime={formData.startTime}
                    endTime={formData.endTime}
                  />
                </div>
              )}
            </div>
          </Card>
        )}
      </div>

      {/* Deployment Progress Modal */}
      <Modal
        isOpen={deploymentProgress.isDeploying}
        onClose={() => {}}
        title="Đang triển khai cuộc bầu cử"
        size="medium"
      >
        <div className="deployment-progress">
          <ProgressBar value={deploymentProgress.progress} />
          <p className="deployment-step">{deploymentProgress.step}</p>
          {deploymentProgress.contractAddress && (
            <div className="deployment-address">
              <strong>Contract Address:</strong>
              <code>{deploymentProgress.contractAddress}</code>
            </div>
          )}
        </div>
      </Modal>

      {/* Candidate Modal */}
      <Modal
        isOpen={showCandidateModal}
        onClose={() => {
          setShowCandidateModal(false);
          setEditingCandidate(null);
        }}
        title={editingCandidate ? 'Sửa ứng viên' : 'Thêm ứng viên'}
        size="medium"
      >
        <div className="candidate-form">
          <Input
            label="Tên ứng viên"
            value={candidateForm.name}
            onChange={(e) => setCandidateForm({ ...candidateForm, name: e.target.value })}
            required
          />
          <Input
            label="Đảng phái"
            value={candidateForm.party}
            onChange={(e) => setCandidateForm({ ...candidateForm, party: e.target.value })}
            placeholder="Để trống nếu độc lập"
          />
          <Input
            label="Tuổi"
            type="number"
            value={candidateForm.age}
            onChange={(e) => setCandidateForm({ ...candidateForm, age: e.target.value })}
          />
          <Textarea
            label="Tiểu sử"
            value={candidateForm.bio}
            onChange={(e) => setCandidateForm({ ...candidateForm, bio: e.target.value })}
            rows={4}
          />
          <FileUpload
            label="Ảnh đại diện"
            accept="image/*"
            onFileChange={(file) => setCandidateForm({ ...candidateForm, image: file })}
          />
          <div className="modal-actions">
            <Button
              variant="outline"
              onClick={() => {
                setShowCandidateModal(false);
                setEditingCandidate(null);
              }}
            >
              Hủy
            </Button>
            <Button variant="primary" onClick={handleAddCandidate}>
              {editingCandidate ? 'Cập nhật' : 'Thêm'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminElectionManagement;
