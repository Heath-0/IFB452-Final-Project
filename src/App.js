import { useState, useCallback } from "react";
import { ethers } from "ethers";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import VoterApp from "./VoterControl";
import BallotApp from "./BallotControl";

function App() {
  // Wallet connection managed in app.js to pass to both contracts at once
  const [signer, setSigner] = useState(null);
  const [account, setAccount] = useState("");
  const [isIssuer, setIsIssuer] = useState(false);
  const [error, setError] = useState("");

  // Ganache for testing
  async function switchToGanache() {
    if (!window.ethereum) {
      throw new Error("MetaMask not installed");
    }
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0x539" }] // 1337 in hex
    });
  }

  // Connects wallet with platform like metamask
  async function connectWallet() {
    try {
      setError("");
      await switchToGanache();
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      const s = await provider.getSigner();
      setAccount(accounts[0]);
      setSigner(s);
    } catch (err) {
      setError(err.message || "Wallet connection failed");
    }
  }

  // Disconnects existing wallet 
  function disconnectWallet() {
    setAccount("");
    setSigner(null);
  }

  const handleIssuerStatusChange = useCallback((status) => {
    setIsIssuer(status);
  }, []);

  return (
    <BrowserRouter>
      <h1 style={{ textAlign: "center" }}>VoteChain</h1>

      {!account ? (
        <div style={{ padding: 20 }}>
          <button onClick={connectWallet}>Connect Wallet to start</button>
          {error && <p style={{ color: "red" }}>{error}</p>}
        </div>
      ) : (
        <>
          <div style={{ padding: 20 }}>
            <p>Connected: {account}</p>
            <button onClick={disconnectWallet}>Disconnect</button>
            <nav style={{ marginTop: 10 }}>
              <Link to="/" style={{ marginRight: 20 }}>Voter Control</Link>
              <Link to="/ballots">Ballot Control</Link>
            </nav>
          </div>
          {/*Signer, account and isIssuer passed here*/}
          <Routes>
            <Route path="/" element={<VoterApp signer={signer} account={account} onIssuerStatusChange={handleIssuerStatusChange}/>} />
            <Route path="/ballots" element={<BallotApp signer={signer} account={account} isIssuer={isIssuer}/>} />
          </Routes>
        </>
      )}
    </BrowserRouter>
  );
}

export default App;