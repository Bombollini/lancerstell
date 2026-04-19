# Lancerstell

> A decentralized freelance marketplace built on the Stellar blockchain. Clients post bounties, freelancers bid and track their work hours in real-time — all payments are secured by Soroban smart contract escrow.

**Live Testnet Contract:** `CBHV5CY7M4JDW6LRHJ7CZTAG7LZZE2OA6CWTI2GCFHMV5SCFBEY54DTR`

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Smart Contract](#smart-contract)
  - [Data Structures](#data-structures)
  - [Contract Functions](#contract-functions)
  - [Escrow Flow](#escrow-flow)
- [Frontend Application](#frontend-application)
  - [Tech Stack](#tech-stack)
  - [Key Components](#key-components)
- [Website Tutorial](#website-tutorial)
  - [Getting Started](#getting-started)
  - [For Clients (Project Owners)](#for-clients-project-owners)
  - [For Freelancers](#for-freelancers)
  - [Payment Settlement](#payment-settlement)
- [Development Setup](#development-setup)
  - [Prerequisites](#prerequisites)
  - [Building the Contract](#building-the-contract)
  - [Running the Frontend](#running-the-frontend)
  - [Deploying to Testnet](#deploying-to-testnet)

---

## Architecture Overview

```
┌──────────────────┐       ┌──────────────────────┐       ┌───────────────────┐
│   React Frontend │◄─────►│  Stellar Soroban RPC  │◄─────►│  Smart Contract   │
│   (Vite + TS)    │       │  (soroban-testnet)    │       │  (Rust / WASM)    │
└──────────────────┘       └──────────────────────┘       └───────────────────┘
         │
         ▼
┌──────────────────┐
│  Freighter Wallet │
│  (Transaction     │
│   Signing)        │
└──────────────────┘
```

The platform uses three layers:

1. **Smart Contract** (Soroban/Rust) — Manages projects, bids, escrow deposits, hourly tracking, and payment settlement on-chain.
2. **Frontend** (React/TypeScript) — Premium glassmorphism UI that reads on-chain data, constructs transactions, and delegates signing to the wallet.
3. **Freighter Wallet** (Browser Extension) — Signs all transactions client-side. Private keys never leave the user's device.

---

## Smart Contract

**Location:** `contracts/lancerstell/src/lib.rs`

### Data Structures

#### `Project`

| Field                  | Type              | Description                                      |
|------------------------|-------------------|--------------------------------------------------|
| `id`                   | `u32`             | Auto-incrementing project identifier              |
| `client`               | `Address`         | Wallet address of the project owner               |
| `title`                | `String`          | Project title                                     |
| `description`          | `String`          | Project description                               |
| `budget`               | `i128`            | Total budget in stroops (1 XLM = 10,000,000)      |
| `token`                | `Address`         | Token contract address used for payment (XLM)     |
| `state`                | `ProjectState`    | Current state: Open, InProgress, Completed, Canceled |
| `selected_freelancer`  | `Option<Address>` | Assigned freelancer (set when bid is accepted)     |
| `hourly_rate`          | `i128`            | Agreed hourly rate in stroops                      |
| `total_hours_logged`   | `u32`             | Total hours submitted by freelancer                |
| `total_hours_approved` | `u32`             | Total hours approved and paid by client            |

#### `Bid`

| Field         | Type      | Description                        |
|---------------|-----------|------------------------------------|
| `project_id`  | `u32`     | ID of the project being bid on     |
| `freelancer`  | `Address` | Wallet address of the bidder       |
| `price`       | `i128`    | Proposed total price in stroops    |
| `hourly_rate` | `i128`    | Proposed hourly rate in stroops    |

#### `ProjectState` (Enum)

| Value  | Meaning                                 |
|--------|-----------------------------------------|
| `0`    | **Open** — Accepting bids               |
| `1`    | **InProgress** — Freelancer is working  |
| `2`    | **Completed** — Work finished, settled  |
| `3`    | **Canceled** — Project was canceled     |

### Contract Functions

#### Write Functions (require wallet signature)

| Function                | Caller     | Description                                                                 |
|-------------------------|------------|-----------------------------------------------------------------------------|
| `create_project`        | Client     | Creates a new project with title, description, budget, and token address    |
| `submit_bid`            | Freelancer | Submits a bid with proposed price and hourly rate for an open project       |
| `accept_bid`            | Client     | Accepts a freelancer's bid; transfers budget from client to contract escrow |
| `log_hours`             | Freelancer | Records hours worked on an in-progress project                              |
| `approve_and_pay_hours` | Client     | Approves logged hours and releases proportional payment from escrow         |
| `mark_completed`        | Client     | Finalizes the project; settles remaining escrow funds                       |

#### Read Functions (no signature needed)

| Function            | Returns          | Description                                      |
|---------------------|------------------|--------------------------------------------------|
| `get_project`       | `Project`        | Returns full project data by ID                  |
| `get_project_count` | `u32`            | Returns total number of projects created         |
| `get_bid`           | `Bid`            | Returns a specific bid by project ID + freelancer |
| `get_bidders`       | `Vec<Address>`   | Returns all freelancer addresses who bid on a project |

### Escrow Flow

```
Client creates project (budget = 500 XLM)
         │
         ▼
Freelancer submits bid (price = 450 XLM, rate = 10 XLM/hr)
         │
         ▼
Client accepts bid ──► 450 XLM transferred from Client → Contract (Escrow)
         │
         ▼
Freelancer logs 5 hours ──► total_hours_logged = 5
         │
         ▼
Client approves 5 hours ──► 50 XLM (5 × 10) transferred from Escrow → Freelancer
         │
         ▼
Freelancer logs 3 more hours ──► total_hours_logged = 8
         │
         ▼
Client approves 3 hours ──► 30 XLM (3 × 10) transferred from Escrow → Freelancer
         │
         ▼
Client marks completed ──► Remaining 370 XLM refunded from Escrow → Client
```

**Settlement rules on `mark_completed`:**
- **Hourly projects** (`hourly_rate > 0`): Unused budget is refunded to the client.
- **Fixed-price projects** (`hourly_rate = 0`): Full remaining budget is paid to the freelancer.

---

## Frontend Application

**Location:** `frontend/`

### Tech Stack

| Technology        | Purpose                                        |
|-------------------|-------------------------------------------------|
| React 19          | UI framework                                    |
| TypeScript        | Type-safe development                           |
| Vite              | Build tool and dev server                       |
| Tailwind CSS      | Utility-first styling with glassmorphism design |
| Motion (Framer)   | Smooth animations and transitions               |
| Stellar SDK       | Blockchain interaction and transaction building |
| Freighter API     | Wallet connection and transaction signing       |

### Key Components

| File                           | Purpose                                                    |
|--------------------------------|------------------------------------------------------------|
| `src/App.tsx`                  | Main application — project list, modals, transaction logic |
| `src/hooks/useFreighter.ts`    | Custom hook for Freighter wallet connection and signing    |
| `src/components/WorkTimer.tsx` | Real-time work timer with proof-of-work attachment         |
| `src/contracts/lancerstell/`   | Auto-generated TypeScript bindings for the smart contract  |

---

## Website Tutorial

### Getting Started

#### 1. Install Freighter Wallet

Download the [Freighter Wallet](https://www.freighter.app/) browser extension. This is your gateway to the Stellar blockchain.

#### 2. Switch to Testnet

Open Freighter → Settings → Network → select **Testnet**.

#### 3. Fund Your Wallet

Visit [Stellar Friendbot](https://friendbot.stellar.org/?addr=YOUR_ADDRESS) to get free 10,000 XLM on Testnet. Replace `YOUR_ADDRESS` with your wallet's public key.

#### 4. Connect to Lancerstell

Open `http://localhost:3000` and click **"Connect Wallet"** in the top-right corner. Freighter will prompt you to approve the connection.

---

### For Clients (Project Owners)

#### Step 1: Post a Bounty

1. Click the **"Post a Project"** button on the landing page.
2. Fill in the form:
   - **Project Title** — A clear, descriptive name
   - **Description** — What you need done
   - **Budget (XLM)** — Maximum budget for this project
3. Click **"Publish Job"** and sign the transaction in Freighter.
4. Your project will appear in the **Global Bounties** list with a green **OPEN** badge.

#### Step 2: Review & Accept Bids

1. Navigate to the **"My Shipments"** tab.
2. Your project card will show an **"Incoming Bids"** section.
3. Each bid displays:
   - Freelancer's wallet address
   - Proposed price
   - Hourly rate
4. Click **"Accept"** next to the bid you want to hire.
5. Sign the transaction — your budget will be moved to the smart contract escrow.
6. The project status changes to **IN PROGRESS**.

#### Step 3: Monitor & Approve Work

1. In the **"My Shipments"** tab, the project now shows a **Tracking Dashboard** with:
   - Hours Logged (by freelancer)
   - Hours Approved (by you)
   - Rate per hour
   - Total paid so far
   - Visual progress bar
2. When the freelancer logs hours, you'll see pending hours.
3. Enter the number of hours to approve and click **"Approve & Pay"**.
4. Payment is released instantly from escrow to the freelancer's wallet.

#### Step 4: Complete the Project

1. When all work is done, click **"Mark as Completed & Settle"**.
2. For **hourly projects**: Any unused budget is refunded to your wallet.
3. For **fixed-price projects**: Remaining budget is paid to the freelancer.
4. The project status changes to **COMPLETED**.

---

### For Freelancers

#### Step 1: Browse & Bid

1. On the **"Global Bounties"** tab, browse all open projects.
2. Click **"Bid Now →"** on a project you want to work on.
3. Fill in:
   - **Your Price (XLM)** — Your proposed price for the entire project
   - **Hourly Rate (XLM/hr)** — Rate per hour (set to `0` for fixed-price)
4. Click **"Send Proposal"** and sign in Freighter.

#### Step 2: Start Working (After Your Bid is Accepted)

1. Go to the **"My Shipments"** tab. Projects you've been assigned to appear here with a purple **"Freelancer (You)"** badge.
2. You'll see a **Work Timer** widget with three controls:

   | Button           | Action                                           |
   |------------------|--------------------------------------------------|
   | **▶ Start Working** | Starts a real-time timer that counts seconds   |
   | **⏸ Pause**      | Pauses the timer (your progress is saved)        |
   | **▶ Resume**     | Continues from where you left off                |
   | **⏹ Stop & Submit** | Stops the timer and submits hours to blockchain |
   | **Discard**      | Cancels the current session without submitting   |

3. **Proof of Work**: While the timer is running, click **"📎 Attach Screenshot"** to upload images as evidence of your work (screenshots, progress photos, etc.).

4. The timer **persists across browser sessions** — if you close the tab or your computer restarts, the timer will resume from where it left off.

5. When you click **"Stop & Submit"**, the elapsed time is automatically converted to hours and submitted to the smart contract.

#### Step 3: Get Paid

- The client reviews your logged hours from their dashboard.
- Once approved, payment is **instantly transferred** from the smart contract escrow to your Stellar wallet.
- You can track all payments in the **Tracking Dashboard** on your project card.

---

### Payment Settlement

| Project Type  | On Completion                              |
|---------------|--------------------------------------------|
| **Hourly**    | Remaining escrow is refunded to the client |
| **Fixed Price** | Remaining escrow is paid to the freelancer |

All payments go through the smart contract — **no intermediary, no middleman, no platform fee**.

---

## Development Setup

### Prerequisites

- [Rust](https://rustup.rs/) with `wasm32v1-none` target
- [Stellar CLI](https://soroban.stellar.org/docs/getting-started/setup)
- [Node.js](https://nodejs.org/) v18+
- [Freighter Wallet](https://freighter.app/) browser extension

### Building the Contract

```bash
# Build the smart contract to WASM
stellar contract build

# The output file will be at:
# target/wasm32v1-none/release/lancerstell.wasm
```

### Running the Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev

# Open http://localhost:3000
```

### Deploying to Testnet

```bash
# 1. Generate a keypair (one-time)
stellar keys generate test-account --network testnet

# 2. Deploy the contract
stellar contract deploy \
  --wasm target/wasm32v1-none/release/lancerstell.wasm \
  --source test-account \
  --network testnet

# 3. Generate TypeScript bindings
stellar contract bindings typescript \
  --contract-id <CONTRACT_ID> \
  --network testnet \
  --output-dir frontend/src/contracts/lancerstell \
  --overwrite

# 4. Build the bindings
cd frontend/src/contracts/lancerstell
npm install && npm run build
```

### Regenerating Bindings After Contract Changes

After modifying the smart contract, you need to rebuild and redeploy:

```bash
# Build → Deploy → Regenerate bindings → Rebuild bindings
stellar contract build
stellar contract deploy --wasm target/wasm32v1-none/release/lancerstell.wasm --source test-account --network testnet
stellar contract bindings typescript --contract-id <NEW_CONTRACT_ID> --network testnet --output-dir frontend/src/contracts/lancerstell --overwrite
cd frontend/src/contracts/lancerstell && npm run build
```

> **Note:** Each deployment creates a new contract ID. Update your frontend's contract ID accordingly, or use the auto-generated `networks.testnet.contractId` from the bindings.

---

## License

MIT
