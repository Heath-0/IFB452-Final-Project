import { useEffect, useState } from "react";
import { ethers } from "ethers";
import Navbar from "../components/Navbar";

const contractAddress = process.env.REACT_APP_BALLOT_CONTRACT_ADDRESS;

const abi = [
  "function createBallot(string,string[],uint256,uint256)",
  "function getBallotIds() view returns (uint256[])",
  "function getBallotInfo(uint256) view returns (string,string[],uint256,uint256,bool)",
  "function ballotStatus(uint256) view returns (bool)",
  "function castVote(uint256,uint256)"
];

export default function BallotControl() {
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState("");
  const [ballots, setBallots] = useState([]);
  const [name, setName] = useState("");
  const [options, setOptions] = useState("");
  const [openTime, setOpenTime] = useState("");
  const [closeTime, setCloseTime] = useState("");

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

      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);

      const signer = await provider.getSigner();
      const c = new ethers.Contract(contractAddress, abi, signer);

      setAccount(await signer.getAddress());
      setContract(c);
    } catch (err) {
      console.error(err);
      alert(err.message || "Wallet connection failed");
    }
  }

  async function loadBallots() {
    if (!contract) return;

    try {
      const ids = await contract.getBallotIds();

      const data = await Promise.all(
        ids.map(async (id) => {
          const info = await contract.getBallotInfo(id);

          return {
            id: Number(id),
            name: info[0],
            options: info[1],
            openTime: Number(info[2]),
            closeTime: Number(info[3]),
            active: info[4]
          };
        })
      );

      setBallots(data);
    } catch (err) {
      console.error(err);
      alert(err.reason || err.message || "Could not load ballots");
    }
  }

  async function createBallot() {
    try {
      if (!contract) return alert("Connect wallet first");

      const opts = options
        .split(",")
        .map((option) => option.trim())
        .filter(Boolean);

      const tx = await contract.createBallot(
        name,
        opts,
        Number(openTime),
        Number(closeTime)
      );

      await tx.wait();
      loadBallots();
    } catch (err) {
      console.error(err);
      alert(err.reason || err.message || "Create ballot failed");
    }
  }

  async function vote(ballotId, optionIndex) {
    try {
      if (!contract) return alert("Connect wallet first");

      const tx = await contract.castVote(ballotId, optionIndex);
      await tx.wait();

      alert("Vote cast");
    } catch (err) {
      console.error(err);
      alert(err.reason || err.message || "Vote failed");
    }
  }

  useEffect(() => {
    loadBallots();
  }, [contract]);

  return (
    <div>
      <Navbar />

      <div style={{ padding: 20 }}>
        <h2>Ballot Control</h2>

        {!account ? (
          <button onClick={connectWallet}>Connect Wallet</button>
        ) : (
          <p>Connected: {account}</p>
        )}

        <hr />

        <h3>Create Ballot</h3>

        <input placeholder="Name" onChange={(e) => setName(e.target.value)} />
        <br /><br />

        <input
          placeholder="Options (comma separated)"
          onChange={(e) => setOptions(e.target.value)}
        />
        <br /><br />

        <input
          placeholder="Open Time (unix)"
          onChange={(e) => setOpenTime(e.target.value)}
        />
        <br /><br />

        <input
          placeholder="Close Time (unix)"
          onChange={(e) => setCloseTime(e.target.value)}
        />
        <br /><br />

        <button onClick={createBallot}>Create Ballot</button>

        <hr />

        <h3>Active Ballots</h3>

        <button onClick={loadBallots}>Refresh</button>

        {ballots.map((b) => (
          <div key={b.id} style={{ marginBottom: 20 }}>
            <h4>#{b.id} {b.name}</h4>
            <p>Active: {b.active ? "Yes" : "No"}</p>

            {b.options.map((opt, idx) => (
              <button key={idx} onClick={() => vote(b.id, idx)}>
                Vote: {opt}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}