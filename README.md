# CommitteeChain – Decentralized Savings Committee DApp

## 1. Project Overview

CommitteeChain is a blockchain-based decentralized application (DApp) that allows users to participate in digital savings committees using Ethereum.

Members contribute a fixed amount of ETH in each round, and the collected amount is transferred to one member according to an agreed payout order.

The project aims to make traditional committee savings more transparent, secure, and accessible through blockchain technology.

## 2. Project Objectives

- Create and manage digital savings committees.
- Allow users to join existing committees.
- Establish a payout order approved by all committee members.
- Enable members to contribute ETH in each round.
- Automatically distribute the collected amount to the selected recipient.
- Maintain transparent transaction records on the blockchain.
- Allow eligible members to claim refunds after the contribution deadline.

## 3. Technologies Used

| Technology | Purpose |
|---|---|
| Solidity | Smart contract development |
| Ethereum | Blockchain network |
| Hardhat | Smart contract development, testing and deployment |
| React.js | Frontend development |
| Vite | Frontend development server |
| Ethers.js | Blockchain interaction |
| MetaMask | Wallet connection and transactions |
| JavaScript | Frontend functionality |
| CSS | User interface styling |

## 4. Main Features

### Committee Creation
Users can create a savings committee by entering its name, contribution amount, member limit, and total number of rounds.

### Join Committee
Other users can join an existing committee until its membership limit is reached.

### Payout Order Approval
The committee creator proposes a payout order. Every member must approve the proposed order before contributions can begin.

### ETH Contributions
Members contribute the exact required amount of ETH in each round.

### Payout Distribution
Once all members have contributed, the collected ETH is transferred to the recipient of the current round.

### Refund Mechanism
Members who have contributed can claim their contribution after the contribution deadline, subject to the smart contract's refund conditions.

### Transaction History
Users can view blockchain transaction records, including committee creation, member joining, contributions, payout approvals, and payout distributions.

### Dashboard
The dashboard displays committee statistics, the connected wallet's contributions, and upcoming payout information.

## 5. Project Structure

```text
CommitteeChain/
│
├── contracts/
│   └── CommitteeChain.sol
│
├── scripts/
│   └── deploy.js
│
├── test/
│   └── CommitteeChain.js
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── main.jsx
│   │   └── CommitteeChain.json
│   │
│   └── package.json
│
├── hardhat.config.js
└── README.md
```

## 6. Installation and Setup

### Prerequisites

- Node.js
- npm
- MetaMask browser extension

### Step 1: Install Backend Dependencies

Open a terminal in the main CommitteeChain folder and run:

```bash
npm install
```

### Step 2: Install Frontend Dependencies

```bash
cd frontend
npm install
```

### Step 3: Compile Smart Contract

Return to the main project folder:

```bash
cd ..
npx hardhat compile
```

### Step 4: Run Smart Contract Tests

```bash
npx hardhat test
```

### Step 5: Start Local Blockchain

In a separate terminal, run:

```bash
npx hardhat node
```

### Step 6: Deploy Smart Contract

In another terminal, from the main project folder, run:

```bash
npx hardhat run scripts/deploy.js --network localhost
```

Copy the deployed contract address and update the contract address used in the frontend.

### Step 7: Update Contract ABI

Copy the compiled contract ABI into the frontend:

```bash
copy artifacts\contracts\CommitteeChain.sol\CommitteeChain.json frontend\src\CommitteeChain.json
```

### Step 8: Start Frontend

Open a terminal in the frontend folder and run:

```bash
npm run dev
```

Open the local URL shown in the terminal, usually:

```text
http://localhost:5173/
```

## 7. MetaMask Configuration

Connect MetaMask to the local Hardhat network using:

| Setting | Value |
|---|---|
| Network Name | Hardhat Local |
| RPC URL | http://127.0.0.1:8545 |
| Chain ID | 31337 |
| Currency Symbol | ETH |

Import the test accounts provided by Hardhat to test the application with multiple members.

**Important:** Hardhat accounts use test ETH and their publicly known private keys. Never use these accounts for real funds.

## 8. Smart Contract Testing

The smart contract was tested using Hardhat.

The following 12 tests passed successfully:

1. Create a committee successfully.
2. Automatically add the creator as the first member.
3. Allow another user to join.
4. Prevent duplicate membership.
5. Prevent joining a full committee.
6. Allow the creator to propose a payout order.
7. Finalize the payout order after all members approve.
8. Prevent non-members from approving the payout order.
9. Allow members to contribute ETH.
10. Prevent duplicate contributions.
11. Distribute collected ETH to the correct recipient.
12. Allow a contributing member to claim a refund after the deadline.

**Test Result: 12 Passing**

## 9. Example Demonstration

A sample committee was created with the following configuration:

- Committee Name: Family Savings
- Contribution per Member: 0.01 ETH
- Number of Members: 2
- Total Rounds: 2
- Total Contribution per Round: 0.02 ETH

Both members approved the payout order and contributed 0.01 ETH in each round.

The collected 0.02 ETH was successfully distributed to the designated recipient in each round.

The committee was marked inactive after completing both rounds.

## 10. Conclusion

CommitteeChain demonstrates how blockchain technology and smart contracts can be used to digitize traditional savings committees.

It provides a transparent system for membership, contributions, payout approvals, and fund distribution. The project demonstrates the practical use of Ethereum smart contracts through a user-friendly React interface.

**Note:** This project is an academic demonstration using a local Hardhat blockchain. It has not been audited for production use.