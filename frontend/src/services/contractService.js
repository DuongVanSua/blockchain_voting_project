import { web3Service } from './web3Service';
import { getContractAddresses } from '../config/contracts';
import ElectionABI from '../abi/Election.json';
import VoterRegistryABI from '../abi/VoterRegistry.json';
import VotingTokenABI from '../abi/VotingToken.json';
import ElectionFactoryABI from '../abi/ElectionFactory.json';

// Admin wallet configuration
// Generated from mnemonic: "test test test test test test test test test test test junk"
// This ensures consistent accounts when running Ganache with the same mnemonic
const ADMIN_WALLET_ADDRESS = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';
const ADMIN_PRIVATE_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';

class ContractService {
  constructor() {
    this.contracts = {};
    this.electionContracts = {};
  }


  async init() {
    try {
      const web3 = web3Service.getWeb3();
      if (!web3) {
        throw new Error('Web3 not initialized');
      }

      const addresses = getContractAddresses();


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


  getContract(name) {
    return this.contracts[name];
  }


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
      
      let errorMessage = error.message || 'Đăng ký voter thất bại, vui lòng thử lại';
      
      if (error.message) {
        if (error.message.includes('user rejected') || error.message.includes('User denied')) {
          errorMessage = 'Giao dịch bị từ chối';
        } else if (error.message.includes('revert')) {
          const revertMatch = error.message.match(/revert (.+)/);
          if (revertMatch) {
            errorMessage = revertMatch[1];
          }
        } else if (error.message.includes('Voter already registered')) {
          errorMessage = 'Voter đã được đăng ký rồi';
        } else if (error.message.includes('Below minimum voting age')) {
          errorMessage = 'Chưa đủ tuổi bầu cử';
        } else if (error.message.includes('Voter ID already exists')) {
          errorMessage = 'Voter ID đã tồn tại';
        }
      }
      
      return { success: false, error: errorMessage };
    }
  }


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
      
      // For admin operations, always use admin wallet
      let account = web3Service.getAccount();
      
      // If account is not admin wallet, try to connect with admin private key
      if (!account || account.toLowerCase() !== ADMIN_WALLET_ADDRESS.toLowerCase()) {
        if (import.meta.env.DEV) {
          console.log('Account is not admin wallet, connecting with admin private key...');
          console.log('Current account:', account);
          console.log('Admin wallet address:', ADMIN_WALLET_ADDRESS);
        }
        
        try {
          const connectResult = await web3Service.connectWithPrivateKey(ADMIN_PRIVATE_KEY);
          if (connectResult.success) {
            account = web3Service.getAccount();
            if (import.meta.env.DEV) {
              console.log('✅ Connected with admin wallet:', account);
            }
          } else {
            throw new Error(`Không thể kết nối với admin wallet: ${connectResult.error || 'Unknown error'}`);
          }
        } catch (connectError) {
          console.error('Failed to connect with admin wallet:', connectError);
          throw new Error(`Không thể kết nối với admin wallet. Vui lòng đảm bảo Ganache đang chạy và account có ETH. Error: ${connectError.message}`);
        }
      }

      if (!account) {
        throw new Error('Wallet not connected');
      }
      
      // Verify account is admin wallet
      if (account.toLowerCase() !== ADMIN_WALLET_ADDRESS.toLowerCase()) {
        throw new Error(`Account không phải admin wallet. Expected: ${ADMIN_WALLET_ADDRESS}, Got: ${account}`);
      }


      if (!title || !description) {
        throw new Error('Title and description are required');
      }
      if (!candidates || candidates.length < 2) {
        throw new Error('At least 2 candidates are required');
      }
      if (endTime <= startTime) {
        throw new Error('End time must be after start time');
      }
      
      const now = Math.floor(Date.now() / 1000);
      if (startTime <= now) {
        throw new Error('Start time must be in the future (at least 1 minute from now)');
      }
      
      const initResult = await this.init();
      if (!initResult.success) {
        throw new Error('Contract service not initialized');
      }
      
      try {
        const blueprint = await contract.methods.election_blueprint().call();
        if (!blueprint || blueprint === '0x0000000000000000000000000000000000000000') {
          const errorMsg = '❌ Election blueprint chưa được set trong ElectionFactory.\n\n' +
            '⚠️ LƯU Ý: Election Blueprint không thể deploy trên Ganache do lỗi "invalid opcode".\n' +
            'Đây là hạn chế của Ganache với một số Vyper opcodes.\n\n' +
            '🔧 CÁCH KHẮC PHỤC:\n' +
            '1. Sử dụng Hardhat Network thay vì Ganache, HOẶC\n' +
            '2. Deploy lên testnet (Sepolia/Goerli), HOẶC\n' +
            '3. Sử dụng một Election contract đã deploy sẵn làm blueprint\n\n' +
            '📝 Nếu bạn đã có Election contract đã deploy, có thể set nó làm blueprint bằng cách:\n' +
            '   cd backend\n' +
            '   python scripts/set_blueprint.py\n' +
            '   (Script sẽ tự động tìm và set blueprint nếu có)';
          throw new Error(errorMsg);
        }
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('✅ Election blueprint is set:', blueprint);
        }
      } catch (blueprintError) {
        if (blueprintError.message.includes('Election blueprint chưa được set') || 
            blueprintError.message.includes('❌ Election blueprint')) {
          throw blueprintError;
        }
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.warn('Could not check blueprint, proceeding anyway:', blueprintError);
        }
      }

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

      const web3 = web3Service.getWeb3();
      if (!web3) {
        throw new Error('Web3 not initialized');
      }

      // Verify account is in wallet (for private key signing)
      // Note: web3.eth.accounts.wallet is a Map-like object in Web3.js v4
      try {
        const walletAccounts = web3.eth.accounts.wallet;
        let accountInWallet = false;
        
        // Check if account is in wallet (Web3.js v4 wallet structure)
        if (walletAccounts && walletAccounts.length > 0) {
          for (let i = 0; i < walletAccounts.length; i++) {
            if (walletAccounts[i] && walletAccounts[i].address && 
                walletAccounts[i].address.toLowerCase() === account.toLowerCase()) {
              accountInWallet = true;
              break;
            }
          }
        }
        
        if (!accountInWallet) {
          if (import.meta.env.DEV) {
            console.warn('Account not found in wallet. Adding account to wallet for signing...');
          }
          // Try to add account to wallet if we have private key
          try {
            const accountObj = web3.eth.accounts.privateKeyToAccount(ADMIN_PRIVATE_KEY);
            web3.eth.accounts.wallet.add(accountObj);
            if (import.meta.env.DEV) {
              console.log('✅ Added admin account to wallet for signing');
              console.log('Wallet accounts:', web3.eth.accounts.wallet.length);
            }
          } catch (addError) {
            console.warn('Could not add account to wallet:', addError);
          }
        } else {
          if (import.meta.env.DEV) {
            console.log('✅ Account is already in wallet');
          }
        }
      } catch (walletError) {
        console.warn('Could not check wallet:', walletError);
      }

      try {
        const balance = await web3.eth.getBalance(account);
        const balanceInEth = web3.utils.fromWei(balance, 'ether');
        
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log(`Account ${account} balance: ${balanceInEth} ETH`);
        }

        if (parseFloat(balanceInEth) < 0.01) {
          throw new Error(`Account không có đủ ETH để trả gas. Balance: ${balanceInEth} ETH. Vui lòng đảm bảo account có ETH trong Ganache. Account hiện tại: ${account}`);
        }
      } catch (balanceError) {
        if (balanceError.message.includes('không có đủ ETH')) {
          throw balanceError;
        }
        console.warn('Could not check balance, proceeding anyway:', balanceError);
      }

      const allowRealtimeResults = true;
      
      let tx = null;
      try {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('📤 Sending createElection transaction...');
        }
        
        const sendPromise = contract.methods
          .createElection(title, description, electionType, startTime, endTime, allowRealtimeResults)
          .send({
            from: account,
            gas: 3000000,
            gasPrice: undefined,
          });
        
        const timeoutPromise = new Promise((_, reject) => {
          window.setTimeout(() => {
            reject(new Error('Transaction timeout: Giao dịch mất quá nhiều thời gian. Vui lòng kiểm tra kết nối blockchain và thử lại.'));
          }, 120000);
        });
        
        tx = await Promise.race([sendPromise, timeoutPromise]);

        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('✅ Transaction sent successfully');
          // eslint-disable-next-line no-console
          console.log('Transaction result:', tx);
          // eslint-disable-next-line no-console
          console.log('Transaction hash:', tx.transactionHash);
          // eslint-disable-next-line no-console
          console.log('Transaction events:', tx.events);
          // eslint-disable-next-line no-console
          console.log('Transaction logs:', tx.logs);
        }
      } catch (sendError) {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.error('❌ Transaction send failed:', sendError);
        }
        
        let errorMessage = 'Giao dịch bị từ chối';
        if (sendError.message) {
          if (sendError.message.includes('timeout')) {
            errorMessage = sendError.message;
          } else if (sendError.message.includes('user rejected') || sendError.message.includes('User denied')) {
            errorMessage = 'Giao dịch bị người dùng từ chối. Vui lòng phê duyệt transaction trong MetaMask.';
          } else if (sendError.message.includes('insufficient funds') || sendError.message.includes('gas')) {
            errorMessage = 'Không đủ ETH để trả gas. Vui lòng đảm bảo account có đủ ETH trong Ganache.';
          } else {
            errorMessage = `${errorMessage}: ${sendError.message}`;
          }
        } else {
          errorMessage += ': Unknown error';
        }
        
        throw new Error(errorMessage);
      }
      
      if (!tx || !tx.transactionHash) {
        throw new Error('Transaction không có hash. Giao dịch có thể đã thất bại.');
      }

      let electionAddress = null;

      if (tx.events) {
        if (tx.events.ElectionCreated) {
          const event = tx.events.ElectionCreated;
          if (Array.isArray(event)) {
            electionAddress = event[0]?.returnValues?.election_address || event[0]?.returnValues?.electionAddress || event[0]?.returnValues?.[1];
          } else {
            electionAddress = event.returnValues?.election_address || event.returnValues?.electionAddress || event.returnValues?.[1];
          }
          if (electionAddress && import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.log('✅ Got election address from tx.events.ElectionCreated:', electionAddress);
          }
        } else if (Array.isArray(tx.events)) {
          const electionEvent = tx.events.find(e => 
            e.event === 'ElectionCreated' || 
            e.name === 'ElectionCreated'
          );
          if (electionEvent) {
            electionAddress = electionEvent.returnValues?.election_address || electionEvent.returnValues?.electionAddress || electionEvent.returnValues?.[1];
            if (electionAddress && import.meta.env.DEV) {
              // eslint-disable-next-line no-console
              console.log('✅ Got election address from array events:', electionAddress);
            }
          }
        } else {
          const eventKeys = Object.keys(tx.events);
          for (const key of eventKeys) {
            if (key.includes('ElectionCreated') || tx.events[key]?.event === 'ElectionCreated') {
              const event = tx.events[key];
              if (Array.isArray(event)) {
                electionAddress = event[0]?.returnValues?.election_address || event[0]?.returnValues?.electionAddress || event[0]?.returnValues?.[1];
              } else {
                electionAddress = event.returnValues?.election_address || event.returnValues?.electionAddress || event.returnValues?.[1];
              }
              if (electionAddress && import.meta.env.DEV) {
                // eslint-disable-next-line no-console
                console.log('✅ Got election address from object events:', electionAddress);
              }
              break;
            }
          }
        }
      }

      if (!electionAddress && tx.logs) {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('Trying to parse from tx.logs:', tx.logs);
        }
        for (const log of tx.logs) {
          try {
            const decoded = contract.decodeEventABI('ElectionCreated', log);
            if (decoded && decoded.returnValues) {
              electionAddress = decoded.returnValues.election_address || decoded.returnValues.electionAddress || decoded.returnValues[1];
              if (electionAddress && import.meta.env.DEV) {
                // eslint-disable-next-line no-console
                console.log('✅ Got election address from tx.logs:', electionAddress);
              }
              break;
            }
          } catch (e) {
            continue;
          }
        }
      }

      if (!electionAddress) {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.error('Could not find election address in events. Trying to get from logs...');
        }
        
        const web3 = web3Service.getWeb3();
        if (web3 && tx.transactionHash) {
          try {
            const receipt = await web3.eth.getTransactionReceipt(tx.transactionHash);
            
            if (import.meta.env.DEV) {
              // eslint-disable-next-line no-console
              console.log('Transaction receipt:', receipt);
              // eslint-disable-next-line no-console
              console.log('Receipt status:', receipt.status);
              // eslint-disable-next-line no-console
              console.log('Receipt logs count:', receipt.logs?.length);
            }
            
            if (receipt && receipt.status === '0x1' && receipt.logs) {
              const factoryAddress = contract.options.address.toLowerCase();
              
              for (const log of receipt.logs) {
                const logAddress = log.address?.toLowerCase();
                if (logAddress === factoryAddress) {
                  if (import.meta.env.DEV) {
                    // eslint-disable-next-line no-console
                    console.log('Found log from ElectionFactory:', log);
                  }
                  
                  try {
                    const decoded = contract.decodeEventABI('ElectionCreated', log);
                    if (decoded && decoded.returnValues) {
                      electionAddress = decoded.returnValues.election_address || decoded.returnValues.electionAddress || decoded.returnValues[1];
                      if (electionAddress) {
                        if (import.meta.env.DEV) {
                          // eslint-disable-next-line no-console
                          console.log('✅ Decoded election address from log:', electionAddress);
                        }
                        break;
                      }
                    }
                  } catch (e) {
                    if (import.meta.env.DEV) {
                      // eslint-disable-next-line no-console
                      console.warn('Failed to decode log with ABI:', e);
                    }
                  }
                  
                  if (!electionAddress) {
                    try {
                      const topics = log.topics || [];
                      if (topics.length >= 2) {
                        const addressFromTopic = '0x' + topics[1].slice(-40);
                        if (addressFromTopic && addressFromTopic !== '0x0000000000000000000000000000000000000000') {
                          electionAddress = web3.utils.toChecksumAddress(addressFromTopic);
                          if (import.meta.env.DEV) {
                            // eslint-disable-next-line no-console
                            console.log('✅ Extracted election address from log topic:', electionAddress);
                          }
                          break;
                        }
                      }
                    } catch (e) {
                      if (import.meta.env.DEV) {
                        // eslint-disable-next-line no-console
                        console.warn('Failed to extract from topic:', e);
                      }
                    }
                  }
                }
              }
            }
          } catch (logError) {
            if (import.meta.env.DEV) {
              // eslint-disable-next-line no-console
              console.error('Error parsing logs:', logError);
            }
          }
        }
      }

      if (!electionAddress) {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.warn('Could not find election address from events/logs. Trying to get from ElectionFactory...');
        }
        
        try {
          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.log('Waiting for transaction to be confirmed...');
          }
          
          let receipt = null;
          if (web3 && tx.transactionHash) {
            try {
              receipt = await web3.eth.waitForTransactionReceipt(tx.transactionHash, 50, 5000);
              if (receipt && receipt.status === '0x1') {
                if (import.meta.env.DEV) {
                  // eslint-disable-next-line no-console
                  console.log('✅ Transaction confirmed successfully');
                }
              } else {
                if (import.meta.env.DEV) {
                  // eslint-disable-next-line no-console
                  console.warn('Transaction receipt status:', receipt?.status);
                }
              }
            } catch (waitError) {
              if (import.meta.env.DEV) {
                // eslint-disable-next-line no-console
                console.warn('Transaction wait timeout, trying to get receipt directly:', waitError);
              }
              try {
                receipt = await web3.eth.getTransactionReceipt(tx.transactionHash);
              } catch (e) {
                if (import.meta.env.DEV) {
                  // eslint-disable-next-line no-console
                  console.warn('Could not get receipt:', e);
                }
              }
            }
          }
          
          await new Promise(resolve => window.setTimeout(resolve, 2000));
          
          let totalElections = null;
          let retries = 3;
          while (retries > 0 && !totalElections) {
            try {
              if (import.meta.env.DEV) {
                // eslint-disable-next-line no-console
                console.log(`Querying total_elections from factory... (attempt ${4 - retries}/3)`);
              }
              totalElections = await contract.methods.total_elections().call();
              break;
            } catch (queryError) {
              retries--;
              if (retries > 0) {
                if (import.meta.env.DEV) {
                  // eslint-disable-next-line no-console
                  console.warn(`Query failed, retrying in 1 second... (${retries} retries left)`);
                }
                await new Promise(resolve => window.setTimeout(resolve, 1000));
              } else {
                if (import.meta.env.DEV) {
                  // eslint-disable-next-line no-console
                  console.error('Failed to query total_elections after 3 attempts:', queryError);
                }
              }
            }
          }
          
          if (totalElections !== null) {
            if (import.meta.env.DEV) {
              // eslint-disable-next-line no-console
              console.log('Total elections in factory:', totalElections, 'Type:', typeof totalElections);
            }
            
            const totalElectionsNum = typeof totalElections === 'bigint' ? Number(totalElections) : parseInt(totalElections);
            
            if (totalElectionsNum > 0) {
              const electionId = totalElectionsNum;
              if (import.meta.env.DEV) {
                // eslint-disable-next-line no-console
                console.log('Getting election info for ID:', electionId);
              }
              
              retries = 3;
              while (retries > 0 && !electionAddress) {
                try {
                  const electionInfo = await contract.methods.getElection(electionId).call();
                  
                  if (import.meta.env.DEV) {
                    // eslint-disable-next-line no-console
                    console.log('Election info from factory (raw):', electionInfo);
                    // eslint-disable-next-line no-console
                    console.log('Election info type:', typeof electionInfo, 'Is array:', Array.isArray(electionInfo));
                    if (typeof electionInfo === 'object' && !Array.isArray(electionInfo)) {
                      // eslint-disable-next-line no-console
                      console.log('Election info keys:', Object.keys(electionInfo));
                    }
                  }
                  
                  if (electionInfo) {
                    if (Array.isArray(electionInfo) && electionInfo.length > 0) {
                      electionAddress = electionInfo[0];
                      if (import.meta.env.DEV) {
                        // eslint-disable-next-line no-console
                        console.log('Extracted from array[0]:', electionAddress);
                      }
                    } else if (typeof electionInfo === 'object' && !Array.isArray(electionInfo)) {
                      electionAddress = electionInfo.election_address || electionInfo[0] || electionInfo.electionAddress;
                      if (import.meta.env.DEV) {
                        // eslint-disable-next-line no-console
                        console.log('Extracted from object:', electionAddress, 'Keys:', Object.keys(electionInfo));
                      }
                    } else if (typeof electionInfo === 'string' && electionInfo.startsWith('0x')) {
                      electionAddress = electionInfo;
                      if (import.meta.env.DEV) {
                        // eslint-disable-next-line no-console
                        console.log('Election info is direct address:', electionAddress);
                      }
                    }
                    
                    if (electionAddress) {
                      if (web3) {
                        electionAddress = web3.utils.toChecksumAddress(electionAddress);
                      }
                      
                      if (electionAddress !== '0x0000000000000000000000000000000000000000' && electionAddress !== '0x') {
                        if (import.meta.env.DEV) {
                          // eslint-disable-next-line no-console
                          console.log('✅ Got election address from ElectionFactory.getElection():', electionAddress);
                        }
                        break;
                      } else {
                        if (import.meta.env.DEV) {
                          // eslint-disable-next-line no-console
                          console.warn('Election address is invalid (zero address):', electionAddress);
                        }
                        electionAddress = null;
                      }
                    }
                  } else {
                    if (import.meta.env.DEV) {
                      // eslint-disable-next-line no-console
                      console.warn('Election info is null or undefined');
                    }
                  }
                } catch (getElectionError) {
                  retries--;
                  if (retries > 0) {
                    if (import.meta.env.DEV) {
                      // eslint-disable-next-line no-console
                      console.warn(`getElection failed, retrying in 1 second... (${retries} retries left):`, getElectionError);
                    }
                    await new Promise(resolve => window.setTimeout(resolve, 1000));
                  } else {
                    if (import.meta.env.DEV) {
                      // eslint-disable-next-line no-console
                      console.error('Failed to get election after 3 attempts:', getElectionError);
                    }
                  }
                }
              }
            } else {
              if (import.meta.env.DEV) {
                // eslint-disable-next-line no-console
                console.warn('Total elections is 0 or invalid:', totalElectionsNum);
              }
            }
          }
        } catch (factoryError) {
          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.error('Error getting election from factory:', factoryError);
            // eslint-disable-next-line no-console
            console.error('Factory error stack:', factoryError.stack);
          }
        }
      }

      if (!electionAddress) {
        let transactionStatus = 'unknown';
        let transactionError = null;
        let revertReason = null;
        
        if (web3 && tx.transactionHash) {
          try {
            const receipt = await web3.eth.getTransactionReceipt(tx.transactionHash);
            if (receipt) {
              transactionStatus = receipt.status === '0x1' ? 'success' : 'failed';
              if (receipt.status !== '0x1') {
                transactionError = 'Transaction reverted or failed';
                
                try {
                  const txData = await web3.eth.getTransaction(tx.transactionHash);
                  if (txData && txData.to) {
                    const factoryContract = new web3.eth.Contract(contract.options.jsonInterface, txData.to);
                    try {
                      const result = await factoryContract.methods.election_blueprint().call();
                      if (!result || result === '0x0000000000000000000000000000000000000000') {
                        revertReason = 'Election blueprint chưa được set. Vui lòng deploy Election Blueprint và set nó trong ElectionFactory trước khi tạo election.';
                      }
                    } catch (blueprintError) {
                      if (import.meta.env.DEV) {
                        // eslint-disable-next-line no-console
                        console.warn('Could not check blueprint:', blueprintError);
                      }
                    }
                    
                    try {
                      const owner = await factoryContract.methods.owner().call();
                      const sender = txData.from;
                      if (owner && owner.toLowerCase() !== sender.toLowerCase()) {
                        revertReason = `Chỉ owner của ElectionFactory mới có thể tạo election. Owner: ${owner}, Sender: ${sender}`;
                      }
                    } catch (ownerError) {
                      if (import.meta.env.DEV) {
                        // eslint-disable-next-line no-console
                        console.warn('Could not check owner:', ownerError);
                      }
                    }
                  }
                } catch (checkError) {
                  if (import.meta.env.DEV) {
                    // eslint-disable-next-line no-console
                    console.warn('Could not check revert reason:', checkError);
                  }
                }
                
                if (import.meta.env.DEV) {
                  // eslint-disable-next-line no-console
                  console.error('❌ Transaction failed:', {
                    hash: tx.transactionHash,
                    status: receipt.status,
                    gasUsed: receipt.gasUsed?.toString(),
                    logs: receipt.logs?.length || 0,
                    revertReason: revertReason,
                  });
                }
              }
            }
          } catch (receiptError) {
            if (import.meta.env.DEV) {
              // eslint-disable-next-line no-console
              console.error('Could not get transaction receipt:', receiptError);
            }
          }
        }
        
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.error('❌ All methods failed to get election address. Transaction details:', { 
            tx, 
            events: tx.events,
            returnValue: tx.returnValue,
            transactionHash: tx.transactionHash,
            contractAddress: contract.options.address,
            transactionStatus,
            transactionError,
          });
        }
        
        const fullTxHash = tx.transactionHash || 'unknown';
        let errorMsg = 'Election address not found in transaction receipt. ';
        
        if (transactionStatus === 'failed') {
          errorMsg += 'Transaction đã bị revert hoặc thất bại. ';
          if (revertReason) {
            errorMsg += revertReason + ' ';
          } else {
            errorMsg += 'Có thể do: (1) Election blueprint chưa được set, (2) Start time không ở tương lai, (3) End time <= Start time, (4) Title rỗng, hoặc (5) Account không phải owner của ElectionFactory. ';
          }
        } else if (transactionStatus === 'success') {
          errorMsg += 'Transaction thành công nhưng không tìm thấy election address. ';
        } else {
          errorMsg += 'Không thể xác định trạng thái transaction. ';
        }
        
        errorMsg += 'Transaction hash: ' + fullTxHash;
        
        if (transactionError && !revertReason) {
          errorMsg += '. ' + transactionError;
        }
        
        errorMsg += ' Vui lòng kiểm tra console logs để biết thêm chi tiết.';
        
        throw new Error(errorMsg);
      }

      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log('📝 Election created at address:', electionAddress);
        // eslint-disable-next-line no-console
        console.log('📝 Adding candidates...');
      }

      const electionContract = this.getElectionContract(electionAddress);
      if (!electionContract) {
        throw new Error('Failed to get election contract instance');
      }

      for (let i = 0; i < candidateData.length; i++) {
        const candidate = candidateData[i];
        let imageHash = candidate.image_hash;
        
        if (!imageHash || imageHash === '0x0000000000000000000000000000000000000000000000000000000000000000') {
          imageHash = '0x0000000000000000000000000000000000000000000000000000000000000000';
        } else if (!imageHash.startsWith('0x')) {
          const web3 = web3Service.getWeb3();
          imageHash = web3.utils.keccak256(imageHash);
        }

        try {
          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.log(`   Adding candidate ${i + 1}/${candidateData.length}: ${candidate.name}`);
          }
          
          await electionContract.methods
            .addCandidate(
              candidate.name,
              candidate.party || '',
              candidate.age || 18,
              candidate.manifesto || '',
              imageHash
            )
            .send({
              from: account,
              gas: 300000,
            });
          
          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.log(`   ✅ Candidate ${i + 1} added successfully`);
          }
        } catch (candidateError) {
          console.error(`Failed to add candidate ${i + 1} (${candidate.name}):`, candidateError);
          
          if (candidateError.message && (candidateError.message.includes('user rejected') || candidateError.message.includes('User denied'))) {
            throw new Error(`Giao dịch thêm ứng viên ${candidate.name} bị từ chối. Vui lòng thử lại.`);
          }
          
          throw new Error(`Failed to add candidate ${candidate.name}: ${candidateError.message}`);
        }
      }
      
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log('✅ All candidates added successfully');
      }

      return {
        success: true,
        transactionHash: tx.transactionHash,
        electionAddress,
      };
    } catch (error) {
      console.error('Create election error:', error);
      
      let errorMessage = error.message || 'Không thể tạo cuộc bầu cử';
      
      if (error.message) {
        if (error.message.includes('sender account not recognized')) {
          errorMessage = 'Account không được nhận diện bởi blockchain node. Vui lòng đảm bảo:\n1. Account có trong Ganache\n2. Account có ETH để trả gas\n3. Ganache đang chạy tại http://localhost:8545';
        } else if (error.message.includes('user rejected') || error.message.includes('User denied')) {
          errorMessage = 'Giao dịch bị từ chối. Vui lòng kiểm tra lại kết nối ví.';
        } else if (error.message.includes('insufficient funds') || error.message.includes('không có đủ ETH')) {
          errorMessage = error.message;
        } else if (error.message.includes('revert')) {
          const revertMatch = error.message.match(/revert (.+)/);
          if (revertMatch) {
            errorMessage = revertMatch[1];
          }
        }
      }
      
      return { success: false, error: errorMessage };
    }
  }


  async getAllElections() {
    try {
      const contract = this.contracts.ElectionFactory;
      if (!contract || !contract.methods) {
        console.warn('ElectionFactory contract not initialized');
        return { success: true, elections: [] };
      }

      let allElectionsData = [];
      try {
        allElectionsData = await contract.methods.getAllElections().call();
      } catch (getAllError) {
        console.warn('getAllElections() failed, trying fallback method:', getAllError);
        const totalElections = await contract.methods.total_elections().call();
        for (let i = 1; i <= parseInt(totalElections); i++) {
          try {
            const electionInfo = await contract.methods.elections(i).call();
            if (electionInfo && electionInfo.election_address !== '0x0000000000000000000000000000000000000000') {
              allElectionsData.push(electionInfo);
            }
          } catch (err) {
            console.warn(`Failed to fetch election ${i}:`, err);
          }
        }
      }

      const elections = [];

      for (let i = 0; i < allElectionsData.length; i++) {
        const electionInfo = allElectionsData[i];
        if (!electionInfo || !electionInfo.election_address || electionInfo.election_address === '0x0000000000000000000000000000000000000000') {
          continue;
        }

        try {
          const detailedInfo = await this.getElectionInfo(electionInfo.election_address);
          if (detailedInfo.success) {
            elections.push({
              electionId: i + 1,
              id: i + 1,
              address: electionInfo.election_address,
              electionAddress: electionInfo.election_address,
              contractAddress: electionInfo.election_address,
              title: detailedInfo.info.title || electionInfo.title || '',
              description: detailedInfo.info.description || '',
              electionType: detailedInfo.info.electionType || electionInfo.election_type || 'LOCAL',
              startTime: parseInt(detailedInfo.info.startTime) || 0,
              endTime: parseInt(detailedInfo.info.endTime) || 0,
              totalVotes: parseInt(detailedInfo.info.totalVotes) || 0,
              totalCandidates: parseInt(detailedInfo.info.totalCandidates) || 0,
              state: parseInt(detailedInfo.info.state) || 0,
              creator: electionInfo.creator || '',
              creationTime: parseInt(electionInfo.creation_time) || 0,
              isActive: electionInfo.is_active !== false,
            });
          } else {
            elections.push({
              electionId: i + 1,
              id: i + 1,
              address: electionInfo.election_address,
              electionAddress: electionInfo.election_address,
              contractAddress: electionInfo.election_address,
              title: electionInfo.title || '',
              description: '',
              electionType: electionInfo.election_type || 'LOCAL',
              startTime: 0,
              endTime: 0,
              totalVotes: 0,
              totalCandidates: 0,
              creator: electionInfo.creator || '',
              creationTime: parseInt(electionInfo.creation_time) || 0,
              isActive: electionInfo.is_active !== false,
            });
          }
        } catch (err) {
          console.warn(`Failed to get detailed info for election ${i + 1}:`, err);
          elections.push({
            electionId: i + 1,
            id: i + 1,
            address: electionInfo.election_address,
            electionAddress: electionInfo.election_address,
            contractAddress: electionInfo.election_address,
            title: electionInfo.title || '',
            description: '',
            electionType: electionInfo.election_type || 'LOCAL',
            startTime: 0,
            endTime: 0,
            totalVotes: 0,
            totalCandidates: 0,
            creator: electionInfo.creator || '',
            creationTime: parseInt(electionInfo.creation_time) || 0,
            isActive: electionInfo.is_active !== false,
          });
        }
      }

      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log(`✅ Fetched ${elections.length} elections from blockchain`);
      }

      return { success: true, elections };
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn('Get all elections error (blockchain):', error.message);
      }
      return { success: false, error: error.message, elections: [] };
    }
  }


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


  async getCandidates(electionAddress) {
    try {
      const contract = this.getElectionContract(electionAddress);
      if (!contract) {
        throw new Error('Election contract not found');
      }

      const totalCandidates = await contract.methods.total_candidates().call();
      const totalCount = parseInt(totalCandidates);
      
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log(`Fetching ${totalCount} candidates from contract ${electionAddress}`);
      }

      if (totalCount === 0) {
        return {
          success: true,
          candidates: [],
          total: 0,
        };
      }

      const candidates = [];

      for (let i = 0; i < totalCount; i++) {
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

      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log('✅ Vote Transaction Success:');
        // eslint-disable-next-line no-console
        console.log(`   Transaction Hash: ${tx.transactionHash}`);
        // eslint-disable-next-line no-console
        console.log(`   Block Number: ${tx.blockNumber}`);
        // eslint-disable-next-line no-console
        console.log(`   Vote Hash (bytes32): ${voteHash}`);
        // eslint-disable-next-line no-console
        console.log(`   Contract Address: ${electionAddress}`);
      }

      return { success: true, transactionHash: tx.transactionHash };
    } catch (error) {
      console.error('Cast vote error:', error);
      
      let errorMessage = error.message || 'Giao dịch thất bại, vui lòng thử lại';
      
      if (error.message) {
        if (error.message.includes('user rejected') || error.message.includes('User denied')) {
          errorMessage = 'Giao dịch bị từ chối';
        } else if (error.message.includes('insufficient funds')) {
          errorMessage = 'Không đủ ETH để trả gas';
        } else if (error.message.includes('revert')) {
          const revertMatch = error.message.match(/revert (.+)/);
          if (revertMatch) {
            errorMessage = revertMatch[1];
          } else {
            const revertReasonMatch = error.message.match(/revert reason: (.+)/);
            if (revertReasonMatch) {
              errorMessage = revertReasonMatch[1];
            }
          }
        } else if (error.message.includes('Already voted')) {
          errorMessage = 'Bạn đã bỏ phiếu rồi';
        } else if (error.message.includes('Election not ongoing')) {
          errorMessage = 'Cuộc bầu cử chưa bắt đầu hoặc đã kết thúc';
        } else if (error.message.includes('Voter not eligible')) {
          errorMessage = 'Bạn chưa được phê duyệt để bỏ phiếu';
        } else if (error.message.includes('Insufficient voting tokens')) {
          errorMessage = 'Không đủ token để bỏ phiếu';
        }
      }
      
      return { success: false, error: errorMessage };
    }
  }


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


  async pauseElection(electionAddress) {
    try {
      const contract = this.getElectionContract(electionAddress);
      if (!contract) {
        throw new Error('Election contract not found');
      }

      const account = web3Service.getAccount();
      if (!account) {
        throw new Error('Wallet not connected');
      }

      const tx = await contract.methods.pauseElection().send({
        from: account,
      });

      return { success: true, transactionHash: tx.transactionHash, blockNumber: tx.blockNumber };
    } catch (error) {
      console.error('Pause election error:', error);
      return { success: false, error: this._parseContractError(error) };
    }
  }

  async resumeElection(electionAddress) {
    try {
      const contract = this.getElectionContract(electionAddress);
      if (!contract) {
        throw new Error('Election contract not found');
      }

      const account = web3Service.getAccount();
      if (!account) {
        throw new Error('Wallet not connected');
      }

      const tx = await contract.methods.resumeElection().send({
        from: account,
      });

      return { success: true, transactionHash: tx.transactionHash, blockNumber: tx.blockNumber };
    } catch (error) {
      console.error('Resume election error:', error);
      return { success: false, error: this._parseContractError(error) };
    }
  }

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


export const contractService = new ContractService();
export default contractService;

