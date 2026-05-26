# VoteChain 

> A blockchain-based voting application built by **Heath Osmond** and **Lurke Dorge** for QUT subject *IFB452 Blockchain Technology*.

---

## Prerequisites

Before getting started, make sure you have the following installed and ready:

- [Ganache](https://trufflesuite.com/ganache/) — local blockchain workspace
- [Node.js & npm](https://nodejs.org/) — up to date
- [MetaMask](https://metamask.io/) — browser wallet extension
- [Hardhat](https://hardhat.org/) — via `npx`

---

## Running Instructions

### 1. Start Ganache

Open Ganache and create a new workspace. This app is designed to run against a local Ganache blockchain.

### 2. Navigate to the project

```bash
cd /path/to/votechain
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure your deployer account

Pick an address from your Ganache workspace and copy its **private key** into `hardhat.config.js`:

```js
module.exports = {
  solidity: "0.8.18",
  networks: {
    ganache: {
      url: "http://127.0.0.1:7545",
      accounts: ["YOUR_PRIVATE_KEY_HERE"],
    },
  },
};
```

### 5. Deploy the contracts

From your project directory, run:

```bash
npx hardhat ignition deploy ignition/modules/ballotcontrol.js --network ganache --reset
```

This will generate **2 contract addresses**. Paste them into the following files:

**`./src/BallotControl.jsx`**
```js
const ballotContractAddress = "0x4E01572c70D7b3AEFE2ce39368A3bD345edf569a";
const voterContractAddress  = "0xACc65817919038659Ef2ADCdcFC9370e862d041f";
```

**`./src/VoterControl.jsx`**
```js
const contractAddress = "0xACc65817919038659Ef2ADCdcFC9370e862d041f";
```

### 6. Start the app

```bash
npm start
```

The app will start at [http://localhost:3000](http://localhost:3000), provided the port is free.

### 7. Connect MetaMask

Import your Ganache wallet into MetaMask using its private key. Select the imported account, then click **Connect wallet** in the app to begin.