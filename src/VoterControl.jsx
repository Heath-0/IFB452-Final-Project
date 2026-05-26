import { useEffect, useState, useCallback } from "react";
import { ethers } from "ethers";

const contractAddress = "0xACc65817919038659Ef2ADCdcFC9370e862d041f";

// Functions in VoterControl.sol
const abi = [
  "function viewIssuers() view returns (address[])",
  "function viewEligibleVoters() view returns (address[])",
  "function getVoterStatus(address _voter) view returns (uint8)",
  "function isEligible(address _voter) view returns (bool)",

  "function issuers(address) view returns (bool)",
  "function addIssuer(address _issuer)",
  "function removeIssuer(address _issuer)",

  "function addVoter(address _voter)",
  "function revokeVoter(address _voter)",
  "function unblacklistVoter(address _voter)",
  "function viewEligibleVoters() view returns (address[])",

  "function getBlockTime()",

  "event IssuerAdded(address indexed issuer)",
  "event IssuerRemoved(address indexed issuer)",
  "event VoterRegistered(address indexed voter)",
  "event VoterRevoked(address indexed voter)"
];

export default function VoterApp({ signer, onIssuerStatusChange }) {
  const [contract, setContract] = useState(null);
  const [issuers, setIssuers] = useState([]);
  const [voters, setVoters] = useState([]);

  const [statusAddress, setStatusAddress] = useState("");
  const [status, setStatus] = useState("");
  const [voterAddress, setVoterAddress] = useState("");
  const [issuerAddress, setIssuerAddress] = useState("");
  const [isIssuer, setIsIssuer] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // loads issuer addresses and eligible voter addresses
  // Needed to use useCallBack as loadData was being rendered too many times
  const loadData = useCallback(async () => {
    if (!contract) {
      return;
    }
    try {
      const issuer = await contract.viewIssuers();
      const voter = await contract.viewEligibleVoters();
      setIssuers(issuer);
      setVoters(voter);
    } catch (err) {
      setError(parseError(err));
    }
  }, [contract]);

  // Get voter status in contract, returns value contained in enum of either "Unregistered", "Eligible", "Blacklisted"
  async function checkStatus() {
    if (!contract || !statusAddress) return;
    try {
      if (!ethers.isAddress(statusAddress)) {
        return setError("Enter a valid address");
      }
      const res = await contract.getVoterStatus(statusAddress);
      const labels = ["Unregistered", "Eligible", "Blacklisted"];
      setStatus(labels[res]);
      setStatusAddress("");
    } catch (err) {
      setError(parseError(err));
    }
  }

  // Adds voter to mapping 
  async function addVoter() {
    try {
      setError(""); setSuccess("");
      if (!ethers.isAddress(voterAddress)) return setError("Enter a valid address");
      const tx = await contract.addVoter(voterAddress, { gasLimit: 200000 });
      //Wait for tx confirmation
      await tx.wait();
      setSuccess("Voter added successfully");
      setVoterAddress("");
      loadData();
    } catch (err) {
      setError(parseError(err));
    }
  }

  // Revokes address and blacklists it
  async function revokeVoter(addr) {
    try {
      setError(""); setSuccess("");
      const tx = await contract.revokeVoter(addr, { gasLimit: 200000 });
      //Wait for tx confirmation
      await tx.wait();
      setSuccess("Voter revoked");
      loadData();
    } catch (err) {
      setError(parseError(err));
    }
  }

  // Add issuer address, only callable by an existing issuer/s
  async function addIssuer() {
    try {
      setError(""); setSuccess("");
      if (!ethers.isAddress(issuerAddress)) return setError("Enter a valid address");
      const tx = await contract.addIssuer(issuerAddress, { gasLimit: 200000 });
      //Wait for tx confirmation
      await tx.wait();
      setSuccess("Issuer added successfully");
      setIssuerAddress("");
      loadData();
    } catch (err) {
      setError(parseError(err));
    }
  }

  async function removeIssuer() {
    try {
      setError(""); 
      setSuccess("");
      if (!ethers.isAddress(issuerAddress)) {
        return setError("Enter a valid address");
      }
      const tx = await contract.removeIssuer(issuerAddress, { gasLimit: 200000 });
      //Wait for transaction confirmation
      await tx.wait();
      setSuccess("Issuer removed successfully");
      setIssuerAddress("");
      loadData();
    } catch (err) {
      setError(parseError(err));
    }
  }

  // Unblacklists a blacklisted address
  async function unblacklistVoter() {
    try {
      setError(""); 
      setSuccess("");
      if (!ethers.isAddress(voterAddress)) {
        return setError("Enter a valid address");
      }
      const tx = await contract.unblacklistVoter(voterAddress, { gasLimit: 200000 });
      await tx.wait();
      setSuccess("Voter unblacklisted");
      setVoterAddress("");
      loadData();
    } catch (err) {
      setError(parseError(err));
    }
  }


  function parseError(err) {
    // MetaMask rejection
    if (err.code === 4001) return "Transaction rejected by user";
    // Contract revert reason direct
    if (err.reason) return err.reason;
    // Ethers v6 nested error
    if (err.data?.message) return err.data.message;
    // Ganache buries the reason in the error message string
    if (err.message) {
      const match = err.message.match(/revert (.+?)"/);
      if (match) return match[1];
      // Try another common Ganache format
      const match2 = err.message.match(/reverted with reason string '(.+?)'/);
      if (match2) return match2[1];
    }
    // Check nested info object from Ganache
    if (err.info?.error?.message) {
      const match = err.info.error.message.match(/revert (.+)/);
      if (match) return match[1];
    }
    return err.message || "Something went wrong";
  }

  useEffect(() => {
    if (!signer) {
      return;
    }
    
    // ethers.js contract instance 
    const c = new ethers.Contract(contractAddress, abi, signer);
    setContract(c);
  
    async function checkIsIssuer() {
      const address = await signer.getAddress();
      const result = await c.issuers(address);
      setIsIssuer(result);
      onIssuerStatusChange(result);
    }
    checkIsIssuer();
  }, [signer, onIssuerStatusChange]);

  // Loads only once contract is ready
  useEffect(() => {
    loadData();
  }, [contract, loadData]);

  return (
    <div style={{ padding: 20 }}>

      {error && <p style={{ color: "red" }}>{error}</p>}
      {success && <p style={{ color: "green" }}>{success}</p>}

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
          <li key={idx}>
            {v} <button onClick={() => revokeVoter(v)}>Revoke</button>
          </li>
        ))}
      </ul>

      <hr />

      <h3>Check Voter Status</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 400 }}>
        <label>
          Wallet Address
          <br />
          <input
            placeholder="0x address"
            value={statusAddress}
            style={{ width: "100%" }}
            onChange={(e) => setStatusAddress(e.target.value)}
          />
        </label>
        <button onClick={checkStatus}>Check Status</button>
        {status && <p>Status: <strong>{status}</strong></p>}
      </div>


      {isIssuer && (
        <>
          <hr />
          <h3>Voter Actions</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 400 }}>
            <label>
              Voter Address
              <br />
              <input
                placeholder="0x address"
                value={voterAddress}
                style={{ width: "100%" }}
                onChange={(e) => setVoterAddress(e.target.value)}
              />
            </label>
            <button onClick={addVoter}>Add Voter</button>
            <button onClick={unblacklistVoter}>Unblacklist Voter</button>
          </div>

          <hr />

          <h3>Issuer Management</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 400 }}>
            <label>
              Issuer Address
              <br />
              <input
                placeholder="0x address"
                value={issuerAddress}
                style={{ width: "100%" }}
                onChange={(e) => setIssuerAddress(e.target.value)}
              />
            </label>
            <button onClick={addIssuer}>Add Issuer</button>
            <button onClick={removeIssuer}>Remove Issuer</button>
          </div>
        </>
      )}
    </div>
  );
}
         
