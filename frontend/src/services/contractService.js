import { web3Service } from './web3Service';
import { getContractAddresses } from '../config/contracts';
import ElectionABI from '../abi/Election.json';
import VoterRegistryABI from '../abi/VoterRegistry.json';
import VotingTokenABI from '../abi/VotingToken.json';
import ElectionFactoryABI from '../abi/ElectionFactory.json';

class ContractService {
  constructor() {
    this.contracts = {};
    this.electionContracts = {}; // Cache for individual election contracts
  }

  /**
   * Initialize contracts
   */
  async init() {
    try {
      const web3 = web3Service.getWeb3();
      if (!web3) {
        throw new Error('Web3 not initialized');
      }

      const addresses = getContractAddresses();

      // Initialize main contracts
      if (addresses.VotingToken) {
        this.contracts.VotingToken = new web3.eth.Contract(VotingTokenABI, addresses.VotingToken);
      }
      if (addresses.VoterRegistry) {
        this.contracts.VoterRegistry = new web3.eth.Contract(VoterRegistryABI, addresses.VoterRegistry);
      }
      if (addresses.ElectionFactory) {
        this.contracts.ElectionFactory = new web3.eth.Contract(ElectionFactoryABI, addresses.ElectionFactory);
      }

      return { success: true };
    } catch (error) {
      console.error('Contract initialization error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get contract instance
   */
  getContract(name) {
    return this.contracts[name];
  }

  /**
   * Get election contract instance (with caching)
   */
  getElectionContract(address) {
    if (this.electionContracts[address]) {
      return this.electionContracts[address];
    }

    const web3 = web3Service.getWeb3();
    if (!web3) return null;

    const contract = new web3.eth.Contract(ElectionABI, address);
    this.electionContracts[address] = contract;
    return contract;
  }

  // ========== VoterRegistry Methods ==========

  /**
   * Register a new voter
   */
  async registerVoter(voterId, name, age, kycHash) {
    try {
      const contract = this.contracts.VoterRegistry;
      const account = web3Service.getAccount();
      
      if (!account) {
        throw new Error('Wallet not connected');
      }

      const tx = await contract.methods.registerVoter(voterId, name, age, kycHash).send({
        from: account,
      });

      return { success: true, transactionHash: tx.transactionHash };
    } catch (error) {
      console.error('Register voter error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Check if voter is eligible
   */
  async isVoterEligible(voterAddress) {
    try {
      const contract = this.contracts.VoterRegistry;
      const result = await contract.methods.isVoterEligible(voterAddress).call();
      return { success: true, eligible: result };
    } catch (error) {
      console.error('Check voter eligibility error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get voter info
   */
  async getVoterInfo(voterAddress) {
    try {
      const contract = this.contracts.VoterRegistry;
      const voter = await contract.methods.getVoterInfo(voterAddress).call();
      return {
        success: true,
        voter: {
          address: voter[0],
          voterId: voter[1],
          name: voter[2],
          age: voter[3],
          status: voter[4],
          registrationTime: voter[5],
          approvalTime: voter[6],
          kycHash: voter[7],
        },
      };
    } catch (error) {
      console.error('Get voter info error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Approve voter (admin only)
   */
  async approveVoter(voterAddress) {
    try {
      const contract = this.contracts.VoterRegistry;
      const account = web3Service.getAccount();
      
      if (!account) {
        throw new Error('Wallet not connected');
      }

      const tx = await contract.methods.approveVoter(voterAddress).send({
        from: account,
      });

      return { success: true, transactionHash: tx.transactionHash };
    } catch (error) {
      console.error('Approve voter error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get total voters
   */
  async getTotalVoters() {
    try {
      const contract = this.contracts.VoterRegistry;
      const total = await contract.methods.total_voters().call();
      return { success: true, total: parseInt(total) };
    } catch (error) {
      console.error('Get total voters error:', error);
      return { success: false, error: error.message };
    }
  }

  // ========== VotingToken Methods ==========

  /**
   * Get token balance
   */
  async getTokenBalance(address) {
    try {
      const contract = this.contracts.VotingToken;
      const balance = await contract.methods.balanceOf(address).call();
      return { success: true, balance: balance.toString() };
    } catch (error) {
      console.error('Get token balance error:', error);
      return { success: false, error: error.message };
    }
  }

  // ========== ElectionFactory Methods ==========

  /**
   * Create a new election
   */
  async createElection(
    title,
    description,
    electionType,
    startTime,
    endTime,
    candidates
  ) {
    try {
      const contract = this.contracts.ElectionFactory;
      const account = web3Service.getAccount();
      
      if (!account) {
        throw new Error('Wallet not connected');
      }

      // Validate inputs
      if (!title || !description) {
        throw new Error('Title and description are required');
      }
      if (!candidates || candidates.length < 2) {
        throw new Error('At least 2 candidates are required');
      }
      if (endTime <= startTime) {
        throw new Error('End time must be after start time');
      }

      // Convert candidates to the format expected by the contract
      const candidateData = candidates.map((c) => ({
        name: c.name || '',
        party: c.party || '',
        age: parseInt(c.age) || 0,
        manifesto: c.bio || c.manifesto || '',
        image_hash: c.imageHash || '0x0000000000000000000000000000000000000000000000000000000000000000',
      }));

      // eslint-disable-next-line no-console
      if (import.meta.env.DEV) console.log('Creating election with data:', {
        title,
        description,
        electionType,
        startTime,
        endTime,
        candidateCount: candidateData.length,
        account
      });

      const tx = await contract.methods
        .createElection(title, description, electionType, startTime, endTime, candidateData)
        .send({
          from: account,
          gas: 5000000, // Set gas limit
        });

      // Get the election address from events
      const electionCreatedEvent = tx.events?.ElectionCreated;
      const electionAddress = electionCreatedEvent?.returnValues?.election_address;

      return {
        success: true,
        transactionHash: tx.transactionHash,
        electionAddress,
      };
    } catch (error) {
      console.error('Create election error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all elections
   */
  async getAllElections() {
    try {
      const contract = this.contracts.ElectionFactory;
      if (!contract || !contract.methods) {
        console.warn('ElectionFactory contract not initialized');
        return { success: true, elections: [] };
      }
      const totalElections = await contract.methods.total_elections().call();
      const elections = [];

      // Fetch each election
      for (let i = 0; i < parseInt(totalElections); i++) {
        try {
          const electionInfo = await contract.methods.elections(i).call();
          if (electionInfo && electionInfo.election_address !== '0x0000000000000000000000000000000000000000') {
            // Get detailed election info
            try {
              const detailedInfo = await this.getElectionInfo(electionInfo.election_address);
              elections.push({
                electionId: i,
                address: electionInfo.election_address,
                electionAddress: electionInfo.election_address, // Alias for consistency
                title: detailedInfo.success ? detailedInfo.info.title : electionInfo.title,
                description: detailedInfo.success ? detailedInfo.info.description : '',
                startTime: detailedInfo.success ? detailedInfo.info.startTime : 0,
                endTime: detailedInfo.success ? detailedInfo.info.endTime : 0,
                totalVotes: detailedInfo.success ? detailedInfo.info.totalVotes : 0,
                totalVoters: detailedInfo.success ? detailedInfo.info.totalCandidates : 0, // Note: This should be totalVoters if available
                creator: electionInfo.creator,
                creationTime: parseInt(electionInfo.creation_time),
                isActive: electionInfo.is_active,
              });
            } catch (err) {
              // Fallback if detailed info fails
              elections.push({
                electionId: i,
                address: electionInfo.election_address,
                electionAddress: electionInfo.election_address,
                title: electionInfo.title,
                startTime: 0,
                endTime: 0,
                totalVotes: 0,
                creator: electionInfo.creator,
                creationTime: parseInt(electionInfo.creation_time),
                isActive: electionInfo.is_active,
              });
            }
          }
        } catch (err) {
          console.warn(`Failed to fetch election ${i}:`, err);
        }
      }

      return { success: true, elections };
    } catch (error) {
      console.error('Get all elections error:', error);
      return { success: false, error: error.message, elections: [] };
    }
  }

  /**
   * Get election addresses
   */
  async getElectionAddresses() {
    try {
      const contract = this.contracts.ElectionFactory;
      const addresses = await contract.methods.getElectionAddresses().call();
      return { success: true, addresses };
    } catch (error) {
      console.error('Get election addresses error:', error);
      return { success: false, error: error.message, addresses: [] };
    }
  }

  // ========== Election Contract Methods ==========

  /**
   * Get election info
   */
  async getElectionInfo(electionAddress) {
    try {
      const contract = this.getElectionContract(electionAddress);
      if (!contract) {
        throw new Error('Election contract not found');
      }

      const info = await contract.methods.getElectionInfo().call();
      return {
        success: true,
        info: {
          electionId: parseInt(info[0]),
          title: info[1],
          description: info[2],
          electionType: info[3],
          startTime: parseInt(info[4]),
          endTime: parseInt(info[5]),
          state: parseInt(info[6]),
          totalVotes: parseInt(info[7]),
          totalCandidates: parseInt(info[8]),
        },
      };
    } catch (error) {
      console.error('Get election info error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all candidates
   */
  async getCandidates(electionAddress) {
    try {
      const contract = this.getElectionContract(electionAddress);
      if (!contract) {
        throw new Error('Election contract not found');
      }

      const totalCandidates = await contract.methods.total_candidates().call();
      const candidates = [];

      for (let i = 0; i < parseInt(totalCandidates); i++) {
        try {
          const candidate = await contract.methods.candidates(i).call();
          candidates.push({
            candidateId: parseInt(candidate[0]),
            name: candidate[1],
            party: candidate[2],
            age: parseInt(candidate[3]),
            manifesto: candidate[4],
            imageHash: candidate[5],
            voteCount: parseInt(candidate[6]),
            isActive: candidate[7],
          });
        } catch (err) {
          console.warn(`Failed to fetch candidate ${i}:`, err);
        }
      }

      return { success: true, candidates };
    } catch (error) {
      console.error('Get candidates error:', error);
      return { success: false, error: error.message, candidates: [] };
    }
  }

  /**
   * Cast a vote
   */
  async castVote(electionAddress, candidateId, voteHash) {
    try {
      const contract = this.getElectionContract(electionAddress);
      if (!contract) {
        throw new Error('Election contract not found');
      }

      const account = web3Service.getAccount();
      if (!account) {
        throw new Error('Wallet not connected');
      }

      const tx = await contract.methods.castVote(candidateId, voteHash).send({
        from: account,
      });

      return { success: true, transactionHash: tx.transactionHash };
    } catch (error) {
      console.error('Cast vote error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Check if voter has voted
   */
  async hasVoted(electionAddress, voterAddress) {
    try {
      const contract = this.getElectionContract(electionAddress);
      if (!contract) {
        throw new Error('Election contract not found');
      }

      const hasVoted = await contract.methods.hasVoted(voterAddress).call();
      return { success: true, hasVoted };
    } catch (error) {
      console.error('Check has voted error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get election results
   */
  async getElectionResults(electionAddress) {
    try {
      const contract = this.getElectionContract(electionAddress);
      if (!contract) {
        throw new Error('Election contract not found');
      }

      const candidatesResult = await this.getCandidates(electionAddress);
      if (!candidatesResult.success) {
        throw new Error('Failed to get candidates');
      }

      const electionInfo = await this.getElectionInfo(electionAddress);
      if (!electionInfo.success) {
        throw new Error('Failed to get election info');
      }

      return {
        success: true,
        results: {
          totalVotes: electionInfo.info.totalVotes,
          candidates: candidatesResult.candidates.map((c) => ({
            candidateId: c.candidateId,
            name: c.name,
            party: c.party,
            voteCount: c.voteCount,
            percentage: electionInfo.info.totalVotes > 0
              ? (c.voteCount / electionInfo.info.totalVotes) * 100
              : 0,
          })),
        },
      };
    } catch (error) {
      console.error('Get election results error:', error);
      return { success: false, error: error.message };
    }
  }
}

// Export singleton instance
export const contractService = new ContractService();
export default contractService;

