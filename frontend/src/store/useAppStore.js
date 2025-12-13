import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const defaultWallet = {
  address: null,
  balance: '0',
  network: 'localhost',
  status: 'disconnected',
};

const getDefaultUser = () => ({
  name: 'Người dùng',
  nationalId: '',
  avatar: '/assets/images/placeholder-avatar.png',
  kycStatus: 'PENDING',
  wallet: defaultWallet,
});


const loadUsers = () => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem('app-users-storage');
      if (stored) {
        return JSON.parse(stored);
      }
    }
  } catch (err) {
    console.error('Error loading users:', err);
  }

  return [
    {
      id: '0',
      name: 'Siêu quản trị',
      email: 'superadmin@example.com',
      phone: '0900000000',
      role: 'SUPER_ADMIN',
      status: 'active',
      kycStatus: 'APPROVED',
      registeredAt: new Date().toISOString().split('T')[0],
      wallet: defaultWallet,
    },
    {
      id: '1',
      name: 'Quản trị viên',
      email: 'admin@example.com',
      phone: '0901234567',
      role: 'ADMIN',
      status: 'active',
      kycStatus: 'APPROVED',
      registeredAt: new Date().toISOString().split('T')[0],
      wallet: defaultWallet,
    },
    {
      id: '2',
      name: 'Cử tri',
      email: 'voter@example.com',
      phone: '0901234568',
      role: 'VOTER',
      status: 'active',
      kycStatus: 'PENDING',
      registeredAt: new Date().toISOString().split('T')[0],
      wallet: defaultWallet,
    },
    {
      id: '3',
      name: 'Kiểm toán viên',
      email: 'auditor@example.com',
      phone: '0901234569',
      role: 'AUDITOR',
      status: 'active',
      kycStatus: 'APPROVED',
      registeredAt: new Date().toISOString().split('T')[0],
      wallet: defaultWallet,
    },
  ];
};


const saveUsers = (users) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('app-users-storage', JSON.stringify(users));
    }
  } catch (err) {
    console.error('Error saving users:', err);
  }
};

export const useAppStore = create(
  persist(
    (set, get) => ({
      user: getDefaultUser(),
      users: loadUsers(),
      electionStatuses: {
        UPCOMING: 'upcoming',
        LIVE: 'live',
        CLOSED: 'closed',
      },
      selectedElectionId: null,
      realtimeFeed: [],
      voteHistory: [],
      contractAddresses: {
        VotingToken: null,
        VoterRegistry: null,
        ElectionFactory: null,
      },


      setSelectedElection: (id) => set({ selectedElectionId: id }),
      pushRealtimeFeed: (message) =>
        set((state) => ({
          realtimeFeed: [message, ...state.realtimeFeed].slice(0, 25),
        })),
      updateWalletStatus: (status) =>
        set((state) => ({
          user: {
            ...state.user,
            wallet: { ...state.user.wallet, status },
          },
        })),
      updateWallet: (walletData) =>
        set((state) => ({
          user: {
            ...state.user,
            wallet: { ...state.user.wallet, ...walletData },
          },
        })),
      updateKYCStatus: (status) =>
        set((state) => ({
          user: { ...state.user, kycStatus: status },
        })),
      setContractAddresses: (addresses) =>
        set({ contractAddresses: addresses }),


      syncUserFromAuth: (authUser) =>
        set((state) => {
          const globalUser = state.users.find((u) => u.email === authUser?.email);
          const defaultWallet = {
            address: null,
            balance: '0',
            network: 'localhost',
            status: 'disconnected',
          };
          return {
            user: {
              ...state.user,
              id: authUser?.id || state.user.id,
              name: authUser?.name || state.user.name,
              avatar: authUser?.avatar || state.user.avatar,
              email: authUser?.email,
              phone: authUser?.phone || state.user.phone,
              role: authUser?.role,
              wallet: authUser?.wallet_address 
                ? { ...defaultWallet, address: authUser.wallet_address, status: 'connected' }
                : (globalUser?.wallet || defaultWallet),
            },
          };
        }),


      resetUser: () => set({ user: getDefaultUser() }),


      addUser: (userData) => {
        const newUser = {
          id: Date.now().toString(),
          name: userData.name || 'User',
          email: userData.email || '',
          phone: userData.phone || '',
          role: userData.role || 'VOTER',
          status: 'active',
          kycStatus: 'PENDING',
          registeredAt: new Date().toISOString().split('T')[0],
          wallet: defaultWallet,
          ...userData,
        };

        set((state) => {
          const updatedUsers = [...state.users, newUser];
          saveUsers(updatedUsers);
          return { users: updatedUsers };
        });

        return newUser;
      },

      updateUser: (userId, updates) => {
        set((state) => {
          const updatedUsers = state.users.map((user) =>
            user.id === userId ? { ...user, ...updates } : user
          );
          saveUsers(updatedUsers);
          return { users: updatedUsers };
        });
      },

      updateUserByEmail: (email, updates) => {
        set((state) => {
          const updatedUsers = state.users.map((user) =>
            user.email === email ? { ...user, ...updates } : user
          );
          saveUsers(updatedUsers);
          return { users: updatedUsers };
        });
      },

      getUserByEmail: (email) => {
        const { users } = get();
        return users.find((user) => user.email === email);
      },

      getUsers: () => {
        return get().users;
      },

      blockUser: (userId) => {
        set((state) => {
          const updatedUsers = state.users.map((user) =>
            user.id === userId
              ? { ...user, status: user.status === 'blocked' ? 'active' : 'blocked' }
              : user
          );
          saveUsers(updatedUsers);
          return { users: updatedUsers };
        });
      },

      changeUserRole: (userId, newRole) => {
        set((state) => {
          const updatedUsers = state.users.map((user) =>
            user.id === userId ? { ...user, role: newRole } : user
          );
          saveUsers(updatedUsers);
          return { users: updatedUsers };
        });
      },

      approveKYC: (userId) => {
        set((state) => {
          const updatedUsers = state.users.map((user) =>
            user.id === userId ? { ...user, kycStatus: 'APPROVED' } : user
          );
          saveUsers(updatedUsers);
          return { users: updatedUsers };
        });
      },

      rejectKYC: (userId) => {
        set((state) => {
          const updatedUsers = state.users.map((user) =>
            user.id === userId ? { ...user, kycStatus: 'REJECTED' } : user
          );
          saveUsers(updatedUsers);
          return { users: updatedUsers };
        });
      },


      addVoteHistory: (voteRecord) => {
        set((state) => ({
          voteHistory: [voteRecord, ...state.voteHistory],
        }));
      },

      getVoteHistory: () => {
        return get().voteHistory;
      },

      getVoteHistoryByElection: (electionAddress) => {
        const { voteHistory } = get();
        return voteHistory.filter((vote) => vote.electionAddress === electionAddress);
      },
    }),
    {
      name: 'app-storage',

      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error('Error rehydrating app store:', error);
        }

      },
    }
  )
);

export default useAppStore;

