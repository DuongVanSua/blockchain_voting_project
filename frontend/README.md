# Blockchain Voting System - Frontend

Frontend application cho hệ thống bầu cử phi tập trung sử dụng blockchain.

## Công nghệ

- React 18
- Vite
- React Router
- Zustand (State Management)
- React Query (Data Fetching)
- Web3.js
- IPFS

## Cài đặt

```bash
npm install
```

## Chạy Development Server

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Cấu trúc

- `src/components/` - Reusable components
- `src/pages/` - Page components
- `src/services/` - Services (Web3, Contracts, IPFS)
- `src/hooks/` - Custom React hooks
- `src/store/` - Zustand stores
- `src/config/` - Configuration files

## Kết nối Backend

Frontend kết nối với:
- Smart Contracts (qua Web3)
- IPFS (cho lưu trữ phân tán)
- Local Ganache network (development)

