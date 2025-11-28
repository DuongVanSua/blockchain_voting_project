import { useKYCWorkflow } from '../../hooks/useKYCWorkflow';
import KycForm from '../../components/kyc/KycForm';
import KycStatus from '../../components/kyc/KycStatus';
import Skeleton from '../../components/common/Skeleton';
import './KycCenter.css';

const KycCenter = () => {
  const { kycStatus, isLoading, rejectionReason } = useKYCWorkflow();

  if (isLoading) {
    return (
      <div className="kyc-center">
        <Skeleton width="100%" height="200px" />
        <Skeleton width="100%" height="400px" />
      </div>
    );
  }

  // If KYC is already submitted, show status
  if (kycStatus && kycStatus !== 'NONE') {
    return (
      <div className="kyc-center">
        <KycStatus status={kycStatus} rejectionReason={rejectionReason} />
      </div>
    );
  }

  // Show KYC form if not submitted
  return (
    <div className="kyc-center">
      <KycForm />
    </div>
  );
};

export default KycCenter;
