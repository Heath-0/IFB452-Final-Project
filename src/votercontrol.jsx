import { useEffect, useState } from "react";
import { ethers } from "ethers";

const contractAddress = "YOUR_CONTRACT_ADDRESS_HERE";

// paste ABI here
const abi = [
  "function viewIssuers() view returns (address[])",
  "function viewEligibleVoters() view returns (address[])",
  "function getVoterStatus(address) view returns (uint8)",
  "function addVoter(address)",
  "function revokeVoter(address)",
  "function unblacklistVoter(address)",
  "function recordVote(uint256)",
  "function hasVoted(address,uint256) view returns (bool)"
];

export default function VoterApp() {
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState("");
  const [issuers, setIssuers] = useState([]);
  const [voters, setVoters] = useState([]);
  const [statusAddress, setStatusAddress] = useState("");
  const [status, setStatus] = useState("");

  // connect wallet
  async function connectWallet() {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const accounts = await provider.send("eth_requestAccounts", []);
    const signer = await provider.getSigner();

    const c = new ethers.Contract(contractAddress, abi, signer);

    setAccount(accounts[0]);
    setContract(c);
  }

  // load lists
  async function loadData() {
    if (!contract) return;

    const iss = await contract.viewIssuers();
    const vot = await contract.viewEligibleVoters();

    setIssuers(iss);
    setVoters(vot);
  }

  // check voter status
  async function checkStatus() {
    if (!contract || !statusAddress) return;

    const res = await contract.getVoterStatus(statusAddress);

    const labels = ["Unregistered", "Eligible", "Blacklisted"];
    setStatus(labels[res]);
  }

  // actions
  async function addVoter(addr) {
    await contract.addVoter(addr);
  }

  async function revokeVoter(addr) {
    await contract.revokeVoter(addr);
  }

  async function recordVote(ballotId) {
    await contract.recordVote(ballotId);
  }

  useEffect(() => {
    loadData();
  }, [contract]);

  return (
    <div style={{ padding: 20 }}>
      <h2>🗳️ VoterControl DApp</h2>

      {!account ? (
        <button onClick={connectWallet}>Connect Wallet</button>
      ) : (
        <p>Connected: {account}</p>
      )}

      <hr />

      <h3>Issuers</h3>
      <button onClick={loadData}>Refresh</button>
      <ul>
        {issuers.map((i, idx) => (
          <li key={idx}>{i}</li>
        ))}
      </ul>

      <h3>Voters</h3>
      <ul>
        {voters.map((v, idx) => (
          <li key={idx}>{v}</li>
        ))}
      </ul>

      <hr />

      <h3>Check Voter Status</h3>
      <input
        placeholder="0x address"
        onChange={(e) => setStatusAddress(e.target.value)}
      />
      <button onClick={checkStatus}>Check</button>
      <p>Status: {status}</p>

      <hr />

      <h3>Issuer Actions</h3>

      <button onClick={() => addVoter(prompt("Voter address"))}>
        Add Voter
      </button>

      <button onClick={() => revokeVoter(prompt("Voter address"))}>
        Revoke Voter
      </button>

      <button onClick={() => recordVote(prompt("Ballot ID"))}>
        Record Vote
      </button>
    </div>
  );
}