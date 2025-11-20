# 🎓 CohortChain

A decentralized cohort management system on Solana that enables admins to create classes, manage builders, and mint NFT certificates upon completion.

## 🚀 Features

- **Admin Panel**: Create and manage cohort classes
- **Builder Portal**: Browse available classes and register
- **Approval Workflow**: Admin approval system for builder registrations
- **NFT Certificates**: Mint Solana NFT certificates for completed cohorts
- **Real-time Logs**: Track all transactions and operations

## 🛠️ Tech Stack

- **Blockchain**: Solana (Devnet)
- **Smart Contract**: Anchor Framework (Rust)
- **Frontend**: React + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Wallet**: Gill Wallet Integration

## 📋 Prerequisites

- Node.js v18+
- Rust & Anchor CLI
- Solana CLI
- A Solana wallet (Gill Wallet recommended)

## 🏗️ Setup Instructions

### 1. Install Dependencies

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd app/frontend
npm install
```

### 2. Build the Anchor Program

```bash
# From the root directory
anchor build
```

### 3. Deploy to Devnet

```bash
# Set Solana to devnet
solana config set --url devnet

# Airdrop some SOL for testing
solana airdrop 2

# Deploy the program
anchor deploy
```

### 4. Update Program ID

After deployment, update the program ID in:

- `programs/cohortchain/src/lib.rs` (declare_id!)
- `app/frontend/src/solana/cohortchain-manual.ts` (COHORTCHAIN_PROGRAM_ID)

### 5. Start the Frontend

```bash
cd app/frontend
npm run dev
```

Visit `http://localhost:5173` in your browser.

## 📖 How to Use

### As an Admin:

1. **Connect Wallet**: Click the wallet button to connect your Gill Wallet
2. **Navigate to Admin Panel**: Switch to the "Admin Panel" tab
3. **Create a Class**:
   - Enter a class name (e.g., "Rust Cohort 2024")
   - Provide a certificate metadata URI (Arweave/IPFS link)
   - Click "Create Class"
4. **Manage Builders**:
   - Register test builders
   - Approve builder registrations
   - Mark builders as completed
   - Mint certificates for completed builders

### As a Builder:

1. **Connect Wallet**: Connect your Solana wallet
2. **Browse Classes**: View all available cohort classes
3. **Select & Register**: Click on a class to select it, then register
4. **Wait for Approval**: Admin will approve your registration
5. **Complete the Course**: Admin marks you as completed
6. **Mint Certificate**: Claim your NFT certificate!

## 🏗️ Architecture

### Smart Contract (Anchor/Rust)

The program manages three main account types:

- **Class**: Stores class information, admin, and builder count
- **Builder**: Tracks individual builder status and approval
- **Certificate**: NFT metadata for completed builders

### Frontend (React/TypeScript)

- **Manual Transaction Builders**: Custom instruction serialization
- **Borsh Deserialization**: Proper account data parsing
- **Wallet Integration**: Direct Solana wallet API usage
- **Real-time Updates**: Automatic class list refresh

## 📝 Program Instructions

1. `create_class` - Create a new cohort class
2. `register_builder` - Register a builder for a class
3. `approve_builder` - Admin approves a builder
4. `mark_completed` - Admin marks builder as completed
5. `mint_certificate` - Mint NFT certificate for completed builder

## 🔗 Useful Links

- **Deployed Program ID**: `8ULBLj5eHpYVt7QJ8oXxTMtikJpTto1tVRmfQFcpeV5k`
- **Solana Explorer**: [View on Devnet](https://explorer.solana.com/address/8ULBLj5eHpYVt7QJ8oXxTMtikJpTto1tVRmfQFcpeV5k?cluster=devnet)

## 🧪 Testing

```bash
# Run Anchor tests
anchor test

# Run TypeScript tests
cd tests
ts-mocha -p ./tsconfig.json -t 1000000 cohortchain.ts
```

## 🐛 Troubleshooting

### Wallet Connection Issues

- Ensure Gill Wallet extension is installed
- Make sure you're on Devnet network
- Check that your wallet has sufficient SOL

### Transaction Failures

- Verify program ID matches deployed program
- Ensure all PDAs are correctly derived
- Check transaction logs in browser console

### Class Not Showing

- Click "Refresh Classes" button
- Verify the class was created successfully
- Check program ID in manual transaction builder

## 📄 License

ISC

## 👨‍�💻 Development

Built for Solana blockchain development learning and demonstration purposes.

---

**Happy Building! 🚀**
