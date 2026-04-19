# 🌌 Lancerstell: Fully Decentralized Freelance Marketplace

Lancerstell adalah sebuah platform *Freelance Marketplace* masa depan yang dibangun sepenuhnya di atas infrastruktur **Stellar Soroban**. Berbeda dengan platform tradisional, Lancerstell tidak memiliki database terpusat; semua data proyek, penawaran (bidding), dan sistem pembayaran ditangani secara transparan oleh *Smart Contract* (On-chain).

## 🚀 Fitur Utama
- **100% Decentralized**: Tanpa backend, tanpa database. Semua state disimpan langsung di jaringan Stellar.
- **Automated Escrow**: Dana klien ditahan di saldo Smart Contract dan hanya dirilis ke freelancer saat pekerjaan dikonfirmasi selesai.
- **Transparent Bidding**: Semua tawaran freelancer tercatat permanen di blockchain.
- **Zero Intermediation**: Klien dan Freelancer berinteraksi langsung melalui transaksi digital yang aman.

---

## 🏗️ Arsitektur Proyek

```text
.
├── contracts/
│   └── lancerstell/      # Logika Inti (Rust & Soroban SDK)
│       └── src/lib.rs    # Escrow logic, Bidding, & Project Management
├── frontend/             # Antarmuka Web3 (React + Vite)
│   ├── src/
│   │   ├── contracts/    # TypeScript Bindings (Auto-generated from WASM)
│   │   ├── hooks/        # useFreighter (Wallet Integration)
│   │   └── App.tsx       # Dashboard UI dengan Tailwind v4 & Motion
├── target/               # Hasil build WebAssembly (.wasm)
├── Cargo.toml            # Konfigurasi Rust Workspace
└── README.md
```

---

## 🛠️ Stack Teknologi
- **Blockchain**: [Stellar Soroban](https://soroban.stellar.org/) (Rust Smart Contracts)
- **Frontend**: [React v19](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) + [Motion](https://motion.dev/)
- **Wallet**: [Freighter Extension](https://www.freighter.app/)

---

## 📋 Panduan Instalasi & Pengembangan

### 1. Prasyarat
- [Stellar CLI](https://developers.stellar.org/docs/build/smart-contracts/getting-started/setup) terinstal.
- [Rust](https://www.rust-lang.org/) dengan target `wasm32-unknown-unknown`.
- [Freighter Wallet](https://www.freighter.app/) terpasang di browser.

### 2. Inisialisasi Smart Contract
Build contract menjadi WebAssembly:
```bash
stellar contract build
```

Deploy ke Testnet:
```bash
stellar contract deploy \
  --wasm target/wasm32v1-none/release/lancerstell.wasm \
  --source <AKUN_KAMU> \
  --network testnet
```

### 3. Pengembangan Frontend
Masuk ke folder frontend dan nyalakan server lokal:
```bash
cd frontend
npm install
npm run dev
```

### 4. Menghubungkan Contract & UI
Jika kamu mengubah Smart Contract, generate ulang jembatan (*bindings*) TypeScript-nya:
```bash
stellar contract bindings typescript \
  --contract-id <CONTRACT_ID> \
  --network testnet \
  --output-dir frontend/src/contracts/lancerstell
```

---

## ⚖️ Lisensi
Proyek ini dikembangkan sebagai contoh dApp *High-Performance* di ekosistem Stellar. 🚀🌌
