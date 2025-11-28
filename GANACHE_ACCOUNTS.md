# 📋 Ganache Accounts - Current Instance

## 🔑 Account Information

**Network:** Localhost  
**RPC URL:** http://127.0.0.1:8545  
**Chain ID:** 1337  
**Mnemonic:** `puzzle mail science hip disagree remain soup prize wrap draft degree guide`

---

## 👤 Available Accounts

### Account 0 (Deployer Account - Sử dụng cho deployment)
- **Address:** `0x2cE84aF41aaAFd7D1B2A2de3D6aF86782d83F831`
- **Private Key:** `0xbfe471a937a9adaecaf860bdca9ff4d88ba5ea66dc130cfd3e0c81540514c717`
- **Balance:** 1000 ETH
- **Usage:** Deployer account cho smart contracts

### Account 1
- **Address:** `0xB9B6FF1C9A907872528616Bc922AD170EbCBABe8`
- **Private Key:** `0x9403a5958790959035f0b8ab9b675d6b7d22364e8bbfb0c814d8c8e9fdd4cbe0`
- **Balance:** 1000 ETH

### Account 2
- **Address:** `0xfFeb479801691793c423cd7DfaAD2Cf2d91bc577`
- **Private Key:** `0x5dfa91ba2b5e14c224549042e760eecc631ef1243747cfa2937efec4d6b563ff`
- **Balance:** 1000 ETH

### Account 3
- **Address:** `0x88fb7704adb4aDF49f4dEC39feA9B662e05A22bA`
- **Private Key:** `0xabcac23562b22f9625ac3f2e1e7cab57e3856b1fce7582cb96d51c206f52cc82`
- **Balance:** 1000 ETH

### Account 4
- **Address:** `0x158c8f852aB754e29d0a1137B2756bD2726Dc96a`
- **Private Key:** `0x73050b7aa96c75ee8dce057bd61ece5b8f1f8f5f6d4b1255afed002660558d93`
- **Balance:** 1000 ETH

### Account 5
- **Address:** `0x151bBc9936Ca0469d3cc27F3282c34f26692e6FA`
- **Private Key:** `0x87b929ba2a13d9e101f32c2c52bc20d3b15bcee1e026ea5ed8fb3571fff55e84`
- **Balance:** 1000 ETH

### Account 6
- **Address:** `0x82C8eA8626820C1D8C3Ee213faA1d524Ce34117A`
- **Private Key:** `0x485d3d3159444cbd8e0c883e1fefa40e71621205ee522ff9b106ea3a2f293f95`
- **Balance:** 1000 ETH

### Account 7
- **Address:** `0x55A4ea7fcB5e91DB417943A303eEf7509004bfCf`
- **Private Key:** `0x43f735b9969a75ff50ddfb1f3c9897a54c9a2e1c131c67120fcd652b1351cf97`
- **Balance:** 1000 ETH

### Account 8
- **Address:** `0x41Ba64F9b9919C03D506BE228e4B080e08D5cAc0`
- **Private Key:** `0x20771ee4737bff6fbef3041d149a3df702e7952f047e7e61ce3185a2993203d8`
- **Balance:** 1000 ETH

### Account 9
- **Address:** `0xE8C0681AC46fd06Cb48A2a9ea167357F5e7CF24C`
- **Private Key:** `0xc77c8eafae1aa6aa60f1907e58e4c3e61950ad159e0ae34477886eb8418007d0`
- **Balance:** 1000 ETH

---

## 🔧 Configuration

### Deploy Script
File `backend/scripts/deploy_local.py` đã được cập nhật để sử dụng:
- **Deployer Account:** Account 0 (`0x2cE84aF41aaAFd7D1B2A2de3D6aF86782d83F831`)
- **Private Key:** `0xbfe471a937a9adaecaf860bdca9ff4d88ba5ea66dc130cfd3e0c81540514c717`

---

## 📝 Import vào MetaMask

Để import account vào MetaMask:

1. Mở MetaMask
2. Click vào icon account (góc trên bên phải)
3. Chọn "Import Account"
4. Paste private key (ví dụ: `0xbfe471a937a9adaecaf860bdca9ff4d88ba5ea66dc130cfd3e0c81540514c717`)
5. Click "Import"

---

## ⚠️ Lưu ý

1. **Chỉ sử dụng cho development** - Không bao giờ dùng private keys này trên mainnet
2. **Ganache reset** - Mỗi lần restart Ganache, các addresses sẽ thay đổi
3. **Backup addresses** - Lưu lại addresses sau khi deploy để cập nhật config

---

## 🚀 Sau khi Deploy

Sau khi deploy contracts, các addresses sẽ được lưu vào:
- `backend/deployments/localhost/deployment_summary.json`
- `frontend/src/config/contracts.js`
- `backend/api/contracts_config.json`

