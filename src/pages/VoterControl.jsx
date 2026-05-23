import { useEffect, useState } from "react";
import { ethers } from "ethers";
import Navbar from "../components/Navbar";

const contractAddress = process.env.REACT_APP_VOTER_CONTRACT_ADDRESS;

const abi = [
  "function viewIssuers() view returns (address[])",
  "function viewEligibleVoters() view returns (address[])",
  "function getVoterStatus(address) view returns (uint8)",
  "function addVoter(address)",
  "function revokeVoter(address)",
  "function unblacklistVoter(address)"
];

export default function VoterControl() {
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState("");
  const [wantedAddress, setWantedAddress] = useState("");
  const [message, setMessage] = useState("");

  const [issuers, setIssuers] = useState([]);
  const [voters, setVoters] = useState([]);

  const [voterAddress, setVoterAddress] = useState("");
  const [statusAddress, setStatusAddress] = useState("");
  const [status, setStatus] = useState("");

  async function switchToGanache() {
    if (!window.ethereum) {
      throw new Error("MetaMask not installed");
    }

    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0x539" }]
    });
  }

  async function connectWallet() {
    try {
      await switchToGanache();

      if (wantedAddress && !ethers.isAddress(wantedAddress)) {
        alert("Enter a valid wallet address");
        return;
      }

      await window.ethereum.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }]
      });

      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);

      const signer = await provider.getSigner();
      const connectedAddress = await signer.getAddress();

      if (
        wantedAddress &&
        connectedAddress.toLowerCase() !== wantedAddress.toLowerCase()
      ) {
        setMessage(
          `Wrong account connected. MetaMask connected ${connectedAddress}, but you entered ${wantedAddress}.`
        );
        setAccount("");
        setContract(null);
        return;
      }

      const c = new ethers.Contract(contractAddress, abi, signer);

      setAccount(connectedAddress);
      setContract(c);
      setMessage("Wallet connected");
    } catch (err) {
      console.error(err);
      alert(err.message || "Wallet connection failed");
    }
  }

  function disconnectWallet() {
    setAccount("");
    setContract(null);
    setMessage("Wallet disconnected");
  }

  async function loadData() {
    if (!contract) return;

    try {
      setIssuers(await contract.viewIssuers());
      setVoters(await contract.viewEligibleVoters());
    } catch (err) {
      console.error(err);
      alert("Could not load voter data");
    }
  }

  async function addVoter() {
    try {
      if (!contract) return alert("Connect wallet first");

      if (!ethers.isAddress(voterAddress)) {
        return alert("Enter a valid voter wallet address");
      }

      const tx = await contract.addVoter(voterAddress);
      await tx.wait();

      alert("Voter registered");
      setVoterAddress("");
      loadData();
    } catch (err) {
      console.error(err);
      alert(err.reason || err.message || "Register voter failed");
    }
  }

  async function revokeVoter(addr) {
    try {
      if (!contract) return alert("Connect wallet first");

      const tx = await contract.revokeVoter(addr);
      await tx.wait();

      alert("Voter revoked");
      loadData();
    } catch (err) {
      console.error(err);
      alert(err.reason || err.message || "Revoke voter failed");
    }
  }

  async function checkStatus() {
    try {
      if (!contract) return alert("Connect wallet first");

      if (!ethers.isAddress(statusAddress)) {
        return alert("Enter a valid wallet address");
      }

      const result = await contract.getVoterStatus(statusAddress);
      const labels = ["Unregistered", "Eligible", "Blacklisted"];

      setStatus(labels[Number(result)]);
    } catch (err) {
      console.error(err);
      alert(err.reason || err.message || "Status check failed");
    }
  }

  useEffect(() => {
    loadData();
  }, [contract]);

  return (
    <div>
      <Navbar />

      <div style={{ padding: 20 }}>
        <h2>Voter Control</h2>

        <h3>Wallet</h3>

        <input
          placeholder="Address you want to connect"
          value={wantedAddress}
          onChange={(e) => setWantedAddress(e.target.value)}
          style={{ width: 420, maxWidth: "100%" }}
        />

        <br /><br />

        {!account ? (
          <button onClick={connectWallet}>Connect Wallet</button>
        ) : (
          <>
            <p>
              <strong>Connected:</strong> {account}
            </p>
            <button onClick={disconnectWallet}>Disconnect</button>
          </>
        )}

        {message && <p>{message}</p>}

        <hr />

        <h3>Register Voter</h3>

        <input
          placeholder="Voter wallet address"
          value={voterAddress}
          onChange={(e) => setVoterAddress(e.target.value)}
          style={{ width: 420, maxWidth: "100%" }}
        />

        <button onClick={addVoter}>Register Voter</button>

        <hr />

        <h3>Eligible Voters</h3>

        <button onClick={loadData}>Refresh</button>

        <ul>
          {voters.map((voter, idx) => (
            <li key={idx}>
              {voter}{" "}
              <button onClick={() => revokeVoter(voter)}>Revoke</button>
            </li>
          ))}
        </ul>

        <hr />

        <h3>Check Voter Status</h3>

        <input
          placeholder="Wallet address"
          value={statusAddress}
          onChange={(e) => setStatusAddress(e.target.value)}
          style={{ width: 420, maxWidth: "100%" }}
        />

        <button onClick={checkStatus}>Check Status</button>

        <p>
          <strong>Status:</strong> {status}
        </p>

        <hr />

        <h3>Issuers</h3>

        <ul>
          {issuers.map((issuer, idx) => (
            <li key={idx}>{issuer}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}