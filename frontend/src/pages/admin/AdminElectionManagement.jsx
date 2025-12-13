import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useElectionManagement } from '../../hooks/useElectionManagement';
import { ipfsService } from '../../services/ipfsService';
import { web3Service } from '../../services/web3Service';
import { contractService } from '../../services/contractService';
import apiService from '../../services/apiService';
import useWallet from '../../hooks/useWallet';
import { useAppStore } from '../../store/useAppStore';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Textarea from '../../components/common/Textarea';
import Select from '../../components/common/Select';
import FileUpload from '../../components/common/FileUpload';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import Badge from '../../components/common/Badge';
import ProgressBar from '../../components/common/ProgressBar';
import ElectionTimeline from '../../components/features/admin/ElectionTimeline';
import Skeleton from '../../components/common/Skeleton';
import { toast } from 'react-hot-toast';
import './AdminElectionManagement.css';

const AdminElectionManagement = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const electionId = searchParams.get('electionId');
  const queryClient = useQueryClient();
  const { createElection, isCreatingElection } = useElectionManagement();
  const wallet = useWallet();
  const { user } = useAppStore();
  const [currentStep, setCurrentStep] = useState(1);
  const [walletConnected, setWalletConnected] = useState(false);
  const [isConnectingWallet, setIsConnectingWallet] = useState(false);


  useEffect(() => {
    const checkWallet = async () => {
      const account = web3Service.getAccount();
      const storeWallet = user?.wallet;
      const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
      
      if (isAdmin) {
        // Admin wallet from mnemonic: "test test test test test test test test test test test junk"
        const ADMIN_WALLET_ADDRESS = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';
        const ADMIN_PRIVATE_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
        
        const currentAccount = web3Service.getAccount();
        if (currentAccount === ADMIN_WALLET_ADDRESS) {
          if (!walletConnected) {
            setWalletConnected(true);
          }
          return;
        }
        
        if (currentAccount && currentAccount !== ADMIN_WALLET_ADDRESS && window.ethereum) {
          web3Service.disconnect();
        }
        
        if (!walletConnected || currentAccount !== ADMIN_WALLET_ADDRESS) {
          try {
            const connectResult = await web3Service.connectWithPrivateKey(ADMIN_PRIVATE_KEY);
            if (connectResult.success) {
              const newAccount = web3Service.getAccount();
              if (newAccount === ADMIN_WALLET_ADDRESS) {
                setWalletConnected(true);
              }
            }
          } catch (error) {
            console.warn('Could not connect with admin wallet:', error);
            if (walletConnected && !account) {
              setWalletConnected(false);
            }
          }
        }
      } else {
        const isConnected = account || (storeWallet?.address && storeWallet?.status === 'connected');
        if (isConnected && !walletConnected) {
          setWalletConnected(true);
          return;
        } else if (!isConnected && walletConnected) {
          setWalletConnected(false);
          return;
        }
      }

      const finalAccount = web3Service.getAccount();
      const finalStoreWallet = user?.wallet;
      const finalIsConnected = finalAccount ||
                         (wallet?.isConnected) ||
                         (finalStoreWallet?.address && finalStoreWallet?.status === 'connected');
      if (finalIsConnected !== walletConnected) {
        setWalletConnected(!!finalIsConnected);
      }
    };

    checkWallet();

    const interval = window.setInterval(checkWallet, 2000);
    return () => window.clearInterval(interval);
  }, [wallet?.isConnected, user?.wallet?.address, user?.wallet?.status, user?.role, user?.wallet, walletConnected]);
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

  const [electionDetails, setElectionDetails] = useState(null);
  const [isLoadingElection, setIsLoadingElection] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(false);
  const [isPausing, setIsPausing] = useState(false);
  const [isResuming, setIsResuming] = useState(false);

  const fetchElectionDetails = async () => {
    if (!electionId) return;
    
    setIsLoadingElection(true);
    try {
      const initResult = await contractService.init();
      if (!initResult.success) {
        throw new Error('Failed to initialize blockchain connection');
      }

      const contractAddress = electionId.startsWith('0x') ? electionId : null;
      if (!contractAddress) {
        throw new Error('Invalid election address');
      }

      const electionInfo = await contractService.getElectionInfo(contractAddress);
      if (!electionInfo.success) {
        throw new Error(electionInfo.error || 'Failed to fetch election info');
      }

      const info = electionInfo.info;
      const now = Math.floor(Date.now() / 1000);
      const startTime = parseInt(info.startTime) || 0;
      const endTime = parseInt(info.endTime) || 0;
      let status = 'UPCOMING';
      if (now >= startTime && now <= endTime) {
        status = 'LIVE';
      } else if (now > endTime) {
        status = 'CLOSED';
      }

      const electionData = {
        id: contractAddress,
        title: info.title,
        description: info.description,
        election_type: info.electionType,
        electionType: info.electionType,
        contract_address: contractAddress,
        start_time: new Date(startTime * 1000).toISOString(),
        startTime: startTime,
        end_time: new Date(endTime * 1000).toISOString(),
        endTime: endTime,
        status: status,
        created_by: info.electionId || 0,
        createdBy: info.electionId || 0,
        created_at: new Date(startTime * 1000).toISOString(),
        createdAt: startTime,
      };

      setElectionDetails(electionData);
      fetchCandidates(contractAddress);
    } catch (error) {
      console.error('Error fetching election details:', error);
      toast.error('Lỗi khi tải thông tin cuộc bầu cử: ' + error.message);
      navigate('/admin/elections');
    } finally {
      setIsLoadingElection(false);
    }
  };

  const fetchCandidates = async (contractAddress) => {
    if (!contractAddress) {
      setCandidates([]);
      return;
    }
    
    setIsLoadingCandidates(true);
    try {
      const initResult = await contractService.init();
      if (!initResult.success) {
        console.warn('Contract initialization failed');
        setIsLoadingCandidates(false);
        setCandidates([]);
        return;
      }

      const result = await contractService.getCandidates(contractAddress);
      if (result.success && result.candidates) {
        setCandidates(result.candidates || []);
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('Fetched candidates:', result.candidates.length, result.candidates);
        }
      } else {
        console.warn('Failed to fetch candidates:', result.error);
        setCandidates([]);
      }
    } catch (error) {
      console.error('Error fetching candidates:', error);
      setCandidates([]);
    } finally {
      setIsLoadingCandidates(false);
    }
  };

  const handlePauseElection = async () => {
    if (!electionDetails?.contract_address) {
      toast.error('Cuộc bầu cử chưa được deploy lên blockchain');
      return;
    }

    if (!window.confirm('Bạn có chắc chắn muốn tạm ngưng cuộc bầu cử này?')) {
      return;
    }

    setIsPausing(true);
    try {
      const result = await contractService.pauseElection(electionDetails.contract_address);
      if (result.success) {
        toast.success('Đã tạm ngưng cuộc bầu cử thành công!');
        fetchElectionDetails();
      } else {
        toast.error(result.error || 'Lỗi khi tạm ngưng cuộc bầu cử');
      }
    } catch (error) {
      toast.error('Lỗi khi tạm ngưng cuộc bầu cử: ' + error.message);
    } finally {
      setIsPausing(false);
    }
  };

  const handleResumeElection = async () => {
    if (!electionDetails?.contract_address) {
      toast.error('Cuộc bầu cử chưa được deploy lên blockchain');
      return;
    }

    if (!window.confirm('Bạn có chắc chắn muốn tiếp tục cuộc bầu cử này?')) {
      return;
    }

    setIsResuming(true);
    try {
      const result = await contractService.resumeElection(electionDetails.contract_address);
      if (result.success) {
        toast.success('Đã tiếp tục cuộc bầu cử thành công!');
        fetchElectionDetails();
      } else {
        toast.error(result.error || 'Lỗi khi tiếp tục cuộc bầu cử');
      }
    } catch (error) {
      toast.error('Lỗi khi tiếp tục cuộc bầu cử: ' + error.message);
    } finally {
      setIsResuming(false);
    }
  };

  useEffect(() => {
    if (electionId) {
      fetchElectionDetails();
    } else {
      setElectionDetails(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [electionId]);

  const handleInputChange = (field) => (e) => {
    const value = e.target.value;
    
    if (field === 'startTime' || field === 'endTime') {
      if (value) {
        const selectedDate = new Date(value);
        const now = new Date();
        const minStartTime = new Date(now.getTime() + 60000);
        
        if (field === 'startTime') {
          if (selectedDate <= now) {
            toast.error('Thời gian bắt đầu phải trong tương lai (ít nhất 1 phút từ bây giờ)', { duration: 3000 });
            return;
          }
          if (selectedDate < minStartTime) {
            toast.error('Thời gian bắt đầu phải ít nhất 1 phút trong tương lai', { duration: 3000 });
            return;
          }
        } else if (field === 'endTime') {
          const startTime = formData.startTime ? new Date(formData.startTime) : null;
          if (startTime && selectedDate <= startTime) {
            toast.error('Thời gian kết thúc phải sau thời gian bắt đầu', { duration: 3000 });
            return;
          }
        }
      }
    }
    
    setFormData({ ...formData, [field]: value });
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
      const start = new Date(formData.startTime);
      const end = new Date(formData.endTime);
      const now = new Date();
      const minStartTime = new Date(now.getTime() + 60000);
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        toast.error('Thời gian không hợp lệ');
        return;
      }
      
      if (start <= now) {
        toast.error('Thời gian bắt đầu phải trong tương lai (ít nhất 1 phút từ bây giờ)');
        return;
      }
      if (start < minStartTime) {
        toast.error('Thời gian bắt đầu phải ít nhất 1 phút trong tương lai');
        return;
      }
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

      let account = web3Service.getAccount();
      const storeWallet = user?.wallet;

      const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

      if (!account && !(storeWallet?.address && storeWallet?.status === 'connected')) {
        if (isAdmin) {
          toast.loading('Đang kết nối admin wallet...', { id: 'wallet-connect' });
          try {
            const ADMIN_PRIVATE_KEY = '0x5da29cffea08ef3e94992c884e60cbd71c29d77e107346c7a385f02765a2f953';
            
            const connectResult = await web3Service.connectWithPrivateKey(ADMIN_PRIVATE_KEY);
            if (connectResult.success) {
              account = connectResult.account;
              setWalletConnected(true);
              toast.dismiss('wallet-connect');
              toast.success('Đã kết nối admin wallet');
            } else {
              throw new Error(connectResult.error || 'Failed to connect with admin wallet');
            }
          } catch (error) {
            toast.dismiss('wallet-connect');
            toast.error(`Lỗi kết nối admin wallet: ${error.message || 'Unknown error'}`);
            return;
          }
        } else {
          if (!window.ethereum) {
            toast.error('MetaMask chưa được cài đặt. Vui lòng cài đặt MetaMask và kết nối ví.');
            return;
          }

          toast.loading('Đang kết nối ví MetaMask...', { id: 'wallet-connect' });
          const connectResult = await web3Service.connectWallet();
          toast.dismiss('wallet-connect');

          if (!connectResult.success) {
            toast.error('Vui lòng kết nối ví để tạo cuộc bầu cử. Nhấn nút "Kết nối ví" bên dưới.');
            setWalletConnected(false);
            return;
          }
          account = connectResult.account;
          setWalletConnected(true);
        }
      } else {
        account = account || storeWallet?.address;
        
        if (isAdmin && account) {
          const ADMIN_WALLET_ADDRESS = '0xbc5575790975F2C963AbECA62f9eAEb8c3aB073A';
          const ADMIN_PRIVATE_KEY = '0x5da29cffea08ef3e94992c884e60cbd71c29d77e107346c7a385f02765a2f953';
          
          if (account !== ADMIN_WALLET_ADDRESS) {
            try {
              toast.warning('Đang chuyển sang admin wallet...', { duration: 2000 });
              const connectResult = await web3Service.connectWithPrivateKey(ADMIN_PRIVATE_KEY);
              if (connectResult.success) {
                account = connectResult.account;
              }
            } catch (error) {
              console.warn('Could not connect with admin wallet:', error);
            }
          }
        }
      }


      toast.loading('Đang khởi tạo smart contracts...', { id: 'contract-init' });
      const initResult = await contractService.init();
      toast.dismiss('contract-init');

      if (!initResult.success) {
        toast.error(`Không thể khởi tạo smart contracts: ${initResult.error || 'Unknown error'}`);
        return;
      }


      const factoryContract = contractService.getContract('ElectionFactory');
      if (!factoryContract) {
        toast.error('ElectionFactory contract chưa được triển khai. Vui lòng kiểm tra cấu hình.');
        return;
      }

      setDeploymentProgress({
        isDeploying: true,
        step: 'Đang khởi tạo IPFS...',
        progress: 5,
        contractAddress: null,
      });

      toast.loading('Đang kiểm tra kết nối IPFS...', { id: 'ipfs-init' });
      const ipfsInitResult = await ipfsService.init();
      
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log('IPFS init result:', ipfsInitResult);
      }
      
      toast.dismiss('ipfs-init');
      
      if (!ipfsInitResult.success) {
        const errorMsg = ipfsInitResult.error || 'IPFS node không khả dụng. Vui lòng đảm bảo IPFS đang chạy tại http://localhost:5001';
        toast.error(`Không thể kết nối IPFS: ${errorMsg}`, {
          duration: 8000,
        });
        setDeploymentProgress({
          isDeploying: false,
          step: 'Lỗi kết nối IPFS',
          progress: 0,
          contractAddress: null,
        });
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.error('IPFS connection failed:', ipfsInitResult);
        }
        return;
      }

      if (ipfsInitResult.type === 'local') {
        toast.success(`IPFS đã kết nối thành công (Local node, version: ${ipfsInitResult.version || 'unknown'})`, { duration: 3000 });
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('✅ IPFS connected successfully:', ipfsInitResult);
        }
      } else if (ipfsInitResult.type === 'public') {
        toast.warning('IPFS local node không khả dụng. Đang sử dụng public gateway (chỉ đọc). Upload có thể thất bại.', { duration: 5000 });
      }

      setDeploymentProgress({
        isDeploying: true,
        step: 'Đang tải lên banner...',
        progress: 10,
        contractAddress: null,
      });


      let bannerHash = null;
      if (formData.bannerImage) {
        setDeploymentProgress(prev => ({ ...prev, step: 'Đang tải lên banner...', progress: 20 }));
        try {
          const uploadResult = await ipfsService.uploadFile(formData.bannerImage);
          if (uploadResult.success) {
            bannerHash = uploadResult.hash;
          } else {
            toast.warning(`Không thể upload banner: ${uploadResult.error || 'Unknown error'}`);
          }
        } catch (bannerError) {
          toast.warning(`Lỗi upload banner: ${bannerError.message}`);
        }
      }


      setDeploymentProgress(prev => ({ ...prev, step: 'Đang tải lên ảnh ứng viên...', progress: 30 }));
      const candidatesWithImages = await Promise.all(
        formData.candidates.map(async (candidate, index) => {
          let imageHash = null;
          if (candidate.image) {
            try {
              const uploadResult = await ipfsService.uploadFile(candidate.image);
              if (uploadResult.success) {
                imageHash = uploadResult.hash;
              } else {
                toast.warning(`Không thể upload ảnh ứng viên ${candidate.name}: ${uploadResult.error || 'Unknown error'}`);
              }
            } catch (imageError) {
              toast.warning(`Lỗi upload ảnh ứng viên ${candidate.name}: ${imageError.message}`);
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


      const startTime = new Date(formData.startTime);
      const endTime = new Date(formData.endTime);
      const startTimeUnix = Math.floor(startTime.getTime() / 1000);
      const endTimeUnix = Math.floor(endTime.getTime() / 1000);


      setDeploymentProgress(prev => ({ ...prev, step: 'Đang upload metadata lên IPFS...', progress: 50 }));
      
      const validElectionTypes = ['PRESIDENTIAL', 'PARLIAMENTARY', 'LOCAL', 'REFERENDUM'];
      const electionTypeValue = formData.electionType || 'LOCAL';
      const normalizedElectionType = validElectionTypes.includes(electionTypeValue.toUpperCase()) 
        ? electionTypeValue.toUpperCase() 
        : 'LOCAL';
      
      const electionMetadata = {
        schema_version: '1.0',
        schema_type: 'election_metadata',
        title: formData.title,
        description: formData.description,
        electionType: normalizedElectionType,
        startTime: startTimeUnix,
        endTime: endTimeUnix,
        candidates: candidatesWithImages.map(c => ({
          name: c.name,
          party: c.party || 'Độc lập',
          bio: c.bio || '',
          imageHash: c.imageHash || null,
          policies: Array.isArray(c.policies) ? c.policies : [],
        })),
        bannerHash: bannerHash || null,
        settings: formData.settings && typeof formData.settings === 'object' && !Array.isArray(formData.settings) ? formData.settings : null,
        createdAt: Date.now(),
      };
      
      let ipfsHash = null;
      try {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('📤 Uploading election metadata to IPFS...', electionMetadata);
        }
        const metadataResult = await ipfsService.uploadJSON(electionMetadata);
        if (metadataResult.success && metadataResult.hash) {
          ipfsHash = metadataResult.hash;
          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.log('✅ Election metadata uploaded to IPFS successfully!');
            // eslint-disable-next-line no-console
            console.log('   IPFS Hash (CID):', ipfsHash);
            // eslint-disable-next-line no-console
            console.log('   Gateway URL:', metadataResult.url || `https://ipfs.io/ipfs/${ipfsHash}`);
          }
          toast.success(`Metadata đã upload lên IPFS: ${ipfsHash.substring(0, 12)}...`, { duration: 3000 });
          setDeploymentProgress(prev => ({ ...prev, step: 'Metadata đã upload lên IPFS', progress: 60 }));
        } else {
          const errorMsg = metadataResult.error || 'Unknown error';
          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.error('❌ IPFS upload failed:', errorMsg, metadataResult);
          }
          throw new Error(`Failed to upload election metadata to IPFS: ${errorMsg}`);
        }
      } catch (metadataError) {
        setDeploymentProgress({
          isDeploying: false,
          step: 'Lỗi',
          progress: 0,
          contractAddress: null,
        });
        const errorMessage = metadataError.message || 'Unknown error';
        toast.error(`Lỗi khi upload lên IPFS: ${errorMessage}`, {
          duration: 6000,
        });
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.error('IPFS upload error:', metadataError);
        }
        return;
      }


      setDeploymentProgress(prev => ({ ...prev, step: 'Đang deploy lên blockchain...', progress: 70 }));
      
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log('Deploying election to blockchain...');
      }

      const progressInterval = window.setInterval(() => {
        setDeploymentProgress(prev => {
          if (prev.progress < 75 && prev.isDeploying) {
            return { ...prev, progress: Math.min(prev.progress + 1, 75) };
          }
          return prev;
        });
      }, 2000);

      createElection({
        title: formData.title,
        description: formData.description,
        electionType: formData.electionType,
        startTime: startTimeUnix,
        endTime: endTimeUnix,
        candidates: candidatesWithImages,
        bannerHash,
        settings: formData.settings,
      }, {
        onSuccess: async (result) => {
          window.clearInterval(progressInterval);
          setDeploymentProgress(prev => ({ ...prev, step: 'Đang deploy lên blockchain...', progress: 75 }));
          const contractAddress = result?.electionAddress || result?.contractAddress;

          setDeploymentProgress(prev => ({
            ...prev,
            step: 'Đang cập nhật metadata với contract address...',
            progress: 85,
            contractAddress: contractAddress || '0x...',
          }));

          if (contractAddress && ipfsHash) {
            try {
              const updatedMetadata = {
                schema_version: '1.0',
                schema_type: 'election_metadata',
                title: formData.title,
                description: formData.description,
                electionType: normalizedElectionType,
                startTime: startTimeUnix,
                endTime: endTimeUnix,
                contractAddress: contractAddress,
                ipfsHash: ipfsHash,
                candidates: candidatesWithImages.map(c => ({
                  name: c.name,
                  party: c.party || 'Độc lập',
                  bio: c.bio || '',
                  imageHash: c.imageHash || null,
                  policies: Array.isArray(c.policies) ? c.policies : [],
                })),
                bannerHash: bannerHash || null,
                settings: formData.settings && typeof formData.settings === 'object' && !Array.isArray(formData.settings) ? formData.settings : null,
                createdAt: Date.now(),
                contractDeployedAt: Date.now(),
              };
              
              const metadataResult = await ipfsService.uploadJSON(updatedMetadata);
              if (metadataResult.success && metadataResult.hash) {
                if (import.meta.env.DEV) {
                  // eslint-disable-next-line no-console
                  console.log('📤 Updated election metadata with contract address uploaded to IPFS:', metadataResult.hash);
                  // eslint-disable-next-line no-console
                  console.log('📋 Contract Address:', contractAddress);
                  // eslint-disable-next-line no-console
                  console.log('🔗 IPFS Hash:', metadataResult.hash);
                }
                
                try {
                  await apiService.upsertElectionIPFSByContract(contractAddress, metadataResult.hash);
                  if (import.meta.env.DEV) {
                    // eslint-disable-next-line no-console
                    console.log('✅ IPFS hash saved to database');
                  }
                } catch (dbError) {
                  console.warn('Failed to save IPFS hash to database:', dbError);
                }
                
                setDeploymentProgress(prev => ({ ...prev, step: 'Metadata đã được cập nhật trên IPFS', progress: 90 }));
              } else {
                console.warn('Failed to upload updated election metadata to IPFS');
              }
            } catch (metadataError) {
              console.warn('Failed to upload updated election metadata to IPFS:', metadataError);
            }
          }

          window.setTimeout(() => {
            setDeploymentProgress(prev => ({
              ...prev,
              step: 'Hoàn tất!',
              progress: 100,
            }));

            window.setTimeout(() => {
              toast.success('Tạo cuộc bầu cử thành công!');
              
              queryClient.invalidateQueries({ queryKey: ['elections'] });
              queryClient.invalidateQueries({ queryKey: ['dashboardStatistics'] });
              
              navigate('/admin/dashboard');
            }, 1500);
          }, 2000);
        },
        onError: (error) => {
          window.clearInterval(progressInterval);
          setDeploymentProgress({
            isDeploying: false,
            step: 'Lỗi',
            progress: 0,
            contractAddress: null,
          });
          
          let errorMessage = error.message || 'Lỗi khi deploy lên blockchain';
          
          if (errorMessage.includes('user rejected') || errorMessage.includes('User denied') || errorMessage.includes('rejected')) {
            errorMessage = 'Giao dịch bị từ chối. Vui lòng thử lại.';
          } else if (errorMessage.includes('insufficient funds')) {
            errorMessage = 'Không đủ ETH để trả gas fee. Vui lòng nạp thêm ETH vào ví.';
          } else if (errorMessage.includes('network') || errorMessage.includes('Network')) {
            errorMessage = 'Lỗi kết nối mạng. Vui lòng kiểm tra kết nối và thử lại.';
          }
          
          toast.error(`Lỗi khi deploy lên blockchain: ${errorMessage}`);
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

  if (isLoadingElection) {
    return (
      <div className="admin-election-management">
        <div className="page-header">
          <h1>Chi tiết Cuộc Bầu cử</h1>
        </div>
        <Card>
          <Skeleton width="100%" height="200px" />
          <Skeleton width="100%" height="300px" />
        </Card>
      </div>
    );
  }

  if (electionDetails && electionId) {
    const startTime = new Date(electionDetails.start_time || electionDetails.startTime);
    const endTime = new Date(electionDetails.end_time || electionDetails.endTime);
    const now = new Date();
    const dbStatus = electionDetails.status;
    const isLive = dbStatus === 'LIVE' && now >= startTime && now <= endTime;
    const isUpcoming = dbStatus === 'UPCOMING' && now < startTime;
    const isClosed = dbStatus === 'CLOSED' || now > endTime;

    return (
      <div className="admin-election-management">
        <div className="page-header">
          <h1>Chi tiết Cuộc Bầu cử</h1>
          <div className="header-actions">
            {isLive && electionDetails.contract_address && (
              <Button 
                variant="danger" 
                onClick={handlePauseElection}
                disabled={isPausing}
              >
                {isPausing ? 'Đang tạm ngưng...' : '⏸ Tạm ngưng'}
              </Button>
            )}
            {electionDetails.contract_address && (
              <Button 
                variant="primary" 
                onClick={handleResumeElection}
                disabled={isResuming || isLive}
              >
                {isResuming ? 'Đang tiếp tục...' : '▶ Tiếp tục'}
              </Button>
            )}
            <Button variant="outline" onClick={() => navigate('/admin/elections')}>
              ← Quay lại
            </Button>
            <Button variant="outline" onClick={() => navigate('/admin/dashboard')}>
              Về Dashboard
            </Button>
          </div>
        </div>

        <Card className="election-details-card">
          <div className="election-details-header">
            <h2>{electionDetails.title}</h2>
            <Badge variant={isLive ? 'success' : isUpcoming ? 'warning' : isClosed ? 'neutral' : 'warning'}>
              {isLive ? 'Đang diễn ra' : isUpcoming ? 'Sắp diễn ra' : isClosed ? 'Đã kết thúc' : 'Chưa xác định'}
            </Badge>
          </div>

          <div className="election-details-content">
            <div className="detail-section">
              <h3>Thông tin cơ bản</h3>
              <div className="detail-item">
                <strong>Mô tả:</strong>
                <p>{electionDetails.description || 'Không có mô tả'}</p>
              </div>
              <div className="detail-item">
                <strong>Loại bầu cử:</strong>
                <span>{electionDetails.election_type || electionDetails.electionType}</span>
              </div>
              <div className="detail-item">
                <strong>Trạng thái:</strong>
                <span>{electionDetails.status}</span>
              </div>
            </div>

            <div className="detail-section">
              <h3>Thời gian</h3>
              <div className="detail-item">
                <strong>Bắt đầu:</strong>
                <span>{startTime.toLocaleString('vi-VN')}</span>
              </div>
              <div className="detail-item">
                <strong>Kết thúc:</strong>
                <span>{endTime.toLocaleString('vi-VN')}</span>
              </div>
              {isLive && (
                <div className="detail-item">
                  <strong>Còn lại:</strong>
                  <span>{Math.floor((endTime - now) / (1000 * 60 * 60))} giờ</span>
                </div>
              )}
            </div>

            {electionDetails.contract_address && (
              <div className="detail-section">
                <h3>Blockchain</h3>
                <div className="detail-item">
                  <strong>Contract Address:</strong>
                  <code>{electionDetails.contract_address}</code>
                </div>
              </div>
            )}

            <div className="detail-section">
              <h3>Thông tin khác</h3>
              <div className="detail-item">
                <strong>Người tạo:</strong>
                <span>User ID: {electionDetails.created_by || electionDetails.createdBy}</span>
              </div>
              <div className="detail-item">
                <strong>Ngày tạo:</strong>
                <span>{new Date(electionDetails.created_at || electionDetails.createdAt).toLocaleString('vi-VN')}</span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="candidates-card">
          <div className="candidates-header">
            <h3>Danh sách Ứng viên</h3>
            <Badge variant="neutral">{candidates.length} ứng viên</Badge>
          </div>
          
          {isLoadingCandidates ? (
            <div className="candidates-loading">
              <Skeleton width="100%" height="100px" count={3} />
            </div>
          ) : candidates.length === 0 ? (
            <div className="candidates-empty">
              <p>Chưa có ứng viên nào được đăng ký.</p>
            </div>
          ) : (
            <div className="candidates-grid">
              {candidates.map((candidate) => (
                <div key={candidate.candidateId} className="candidate-card">
                  <div className="candidate-image">
                    {candidate.imageHash ? (
                      <img 
                        src={`https://ipfs.io/ipfs/${candidate.imageHash}`} 
                        alt={candidate.name}
                        onError={(e) => {
                          e.target.style.display = 'none';
                          if (e.target.nextSibling) {
                            e.target.nextSibling.style.display = 'flex';
                          }
                        }}
                      />
                    ) : null}
                    <div className="candidate-avatar" style={{ display: candidate.imageHash ? 'none' : 'flex' }}>
                      {candidate.name?.charAt(0) || '?'}
                    </div>
                  </div>
                  <div className="candidate-info">
                    <h4>{candidate.name}</h4>
                    <p className="candidate-party">{candidate.party || 'Độc lập'}</p>
                    <div className="candidate-details">
                      <span>Tuổi: {candidate.age || 'N/A'}</span>
                      <span>Phiếu: {candidate.voteCount || 0}</span>
                    </div>
                    {candidate.manifesto && (
                      <p className="candidate-bio">{candidate.manifesto}</p>
                    )}
                    <Badge variant={candidate.isActive ? 'success' : 'neutral'}>
                      {candidate.isActive ? 'Hoạt động' : 'Không hoạt động'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="admin-election-management">
      <div className="page-header">
        <h1>Quản lý Cuộc Bầu cử</h1>
        <div className="header-actions">
          <Button
            variant="outline"
            size="small"
            onClick={async () => {
              toast.loading('Đang kiểm tra kết nối IPFS...', { id: 'ipfs-test' });
              const initResult = await ipfsService.init();
              toast.dismiss('ipfs-test');
              
              if (initResult.success) {
                if (initResult.type === 'local') {
                  const testResult = await ipfsService.testConnection();
                  if (testResult.success) {
                    toast.success(`IPFS kết nối thành công! Version: ${initResult.version || 'unknown'}. Test upload: ${testResult.hash}`, { duration: 5000 });
                    if (import.meta.env.DEV) {
                      // eslint-disable-next-line no-console
                      console.log('✅ IPFS test successful:', testResult);
                    }
                  } else {
                    toast.error(`IPFS kết nối nhưng test upload thất bại: ${testResult.error}`, { duration: 5000 });
                  }
                } else {
                  toast.warning('IPFS local node không khả dụng. Đang sử dụng public gateway.', { duration: 5000 });
                }
              } else {
                toast.error(`IPFS không kết nối được: ${initResult.error}`, { duration: 5000 });
              }
            }}
          >
            🔍 Kiểm tra IPFS
          </Button>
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
        {currentStep === 1 && (
          <div className="form-step">
            <h2>Thông tin cơ bản</h2>
            <div className="form-group">
              <label className="form-label">
                Tên cuộc bầu cử <span className="required">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={handleInputChange('title')}
                placeholder="Ví dụ: Bầu cử Tổng thống 2024"
                className="form-input"
              />
            </div>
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
                { value: 'PARLIAMENTARY', label: 'Bầu cử Quốc hội' },
                { value: 'LOCAL', label: 'Bầu cử Địa phương' },
                { value: 'REFERENDUM', label: 'Trưng cầu dân ý' },
              ]}
            />
            <FileUpload
              label="Banner (tùy chọn)"
              accept="image/*"
              onFileChange={(file) => setFormData({ ...formData, bannerImage: file })}
            />
          </div>
        )}

        {currentStep === 2 && (
          <div className="form-step">
            <h2>Cài đặt thời gian</h2>
            <div className="time-settings-grid">
              <div className="time-inputs">
                <div className="form-group">
                  <label className="form-label">
                    Thời gian bắt đầu <span className="required">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.startTime}
                    onChange={handleInputChange('startTime')}
                    className="form-input"
                    min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Thời gian kết thúc <span className="required">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.endTime}
                    onChange={handleInputChange('endTime')}
                    className="form-input"
                    min={formData.startTime || new Date(Date.now() + 120000).toISOString().slice(0, 16)}
                    required
                  />
                </div>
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
              <>
                {!walletConnected && (
                  <Button
                    variant="outline"
                    onClick={async () => {
                      setIsConnectingWallet(true);
                      try {
                        const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
                        
                        if (isAdmin) {
                          try {
                            const ADMIN_PRIVATE_KEY = '0x5da29cffea08ef3e94992c884e60cbd71c29d77e107346c7a385f02765a2f953';
                            
                            if (import.meta.env.DEV) {
                              // eslint-disable-next-line no-console
                              console.log('Connecting with admin wallet private key...');
                            }

                            const connectResult = await web3Service.connectWithPrivateKey(ADMIN_PRIVATE_KEY);
                            if (connectResult.success) {
                              setWalletConnected(true);
                              toast.success('Đã kết nối admin wallet thành công!');
                            } else {
                              throw new Error(connectResult.error || 'Failed to connect with admin wallet');
                            }
                          } catch (error) {
                            if (error.message?.includes('Invalid private key')) {
                              toast.error('Private key không hợp lệ. Vui lòng kiểm tra cấu hình admin wallet.');
                            } else {
                              toast.error(`Lỗi kết nối admin wallet: ${error.message || 'Unknown error'}`);
                            }
                            if (import.meta.env.DEV) {
                              // eslint-disable-next-line no-console
                              console.error('Admin wallet connection error:', error);
                            }
                          }
                        } else {
                          if (!window.ethereum) {
                            toast.error('MetaMask chưa được cài đặt. Vui lòng cài đặt MetaMask trước.');
                            setIsConnectingWallet(false);
                            return;
                          }
                          const result = await web3Service.connectWallet();
                          if (result.success) {
                            setWalletConnected(true);
                            toast.success('Đã kết nối ví thành công!');
                          } else {
                            toast.error(`Không thể kết nối ví: ${result.error}`);
                          }
                        }
                      } catch (error) {
                        toast.error(`Lỗi kết nối ví: ${error.message}`);
                      } finally {
                        setIsConnectingWallet(false);
                      }
                    }}
                    disabled={isConnectingWallet}
                    style={{ marginRight: '12px' }}
                  >
                    {isConnectingWallet ? 'Đang kết nối...' : '🔗 Kết nối ví'}
                  </Button>
                )}
                <Button
                  variant="primary"
                  onClick={handleSubmit}
                  disabled={isCreatingElection || (!walletConnected && !isConnectingWallet)}
                >
                  {isCreatingElection ? 'Đang tạo...' : 'Tạo cuộc bầu cử'}
                </Button>
              </>
            )}
          </div>
        </div>
        </Card>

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

      <Modal
        isOpen={deploymentProgress.isDeploying}
        onClose={() => { /* Modal cannot be closed during deployment */ }}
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
          <div className="form-group">
            <label className="form-label">
              Tên ứng viên <span className="required">*</span>
            </label>
            <input
              type="text"
              value={candidateForm.name}
              onChange={(e) => setCandidateForm({ ...candidateForm, name: e.target.value })}
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Đảng phái</label>
            <input
              type="text"
              value={candidateForm.party}
              onChange={(e) => setCandidateForm({ ...candidateForm, party: e.target.value })}
              placeholder="Để trống nếu độc lập"
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Tuổi</label>
            <input
              type="number"
              value={candidateForm.age}
              onChange={(e) => setCandidateForm({ ...candidateForm, age: e.target.value })}
              className="form-input"
            />
          </div>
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
