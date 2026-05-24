import { useEffect, useState } from "react";
import { ethers } from "ethers";

const ballotContractAddress = "0x2f59318154Daa8c3db7d3fACF5868763fE97eD3E";

// Functions from Ballot Control contract
const abi = [
  "function getBallotIds() view returns (uint64[])",
  "function getBallotInfo(uint64 _ballotID) view returns (string name, string[] options, uint256 openTime, uint256 closeTime, bool active)",
  "function ballotStatus(uint64 _ballotID) view returns (bool)",
  "function getCount(uint64 _ballotID) view returns (string[], uint256[])",

  "function hasVotedOnBallot(uint64, address) view returns (bool)",
  "function ballotCount() view returns (uint64)",
  "function createBallot(string _name, string[] _options, uint64 _openTime, uint64 _closeTime)",
  "function deactivateBallot(uint64 _ballotID)",
  "function castVote(uint64 _ballotID, uint64 _optionIndex)",

  "event BallotCreated(uint64 indexed ballotID, string name)",
  "event BallotDeactivated(uint64 indexed ballotID)",
  "event VoteCast(uint64 indexed ballotID, address indexed voter, uint64 optionIndex)"
];

export default function BallotApp({ signer }) {
  const [contract, setContract] = useState(null);
  const [ballots, setBallots] = useState([]);
  const [ballotName, setBallotName] = useState("");
  const [ballotOptions, setBallotOptions] = useState("");
  const [openTime, setOpenTime] = useState("");
  const [closeTime, setCloseTime] = useState("");
  const [castBallotId, setCastBallotId] = useState("");
  const [castOptionIndex, setCastOptionIndex] = useState("");
  const [voteResults, setVoteResults] = useState(null);
  const [resultsBallotId, setResultsBallotId] = useState("");
  const [deactivateBallotId, setDeactivateBallotId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Ballots are fetched all at the same time with promise.all
  // Saves time instead of sequentially loading them
  async function loadBallots() {
    if (!contract) {
      return;
    }
    try {
      const ids = await contract.getBallotIds();
      const ballotData = await Promise.all(
        ids.map(async (id) => {
          const info = await contract.getBallotInfo(id);
          const active = await contract.ballotStatus(id);
          return {
            id: id.toString(),
            name: info.name,
            options: info.options,
            // Convert Unix timestamps from the contract to readable local time
            openTime: new Date(Number(info.openTime) * 1000).toLocaleString(),
            closeTime: new Date(Number(info.closeTime) * 1000).toLocaleString(),
            active
          };
        })
      );
      setBallots(ballotData);
    } catch (err) {
      setError("Could not load ballots");
    }
  }

  // Creates new ballot, only callable by an issuer address
  async function createBallot() {
    try {
      setError(""); setSuccess("");
      if (!contract || !ballotName || !ballotOptions || !openTime || !closeTime)
        return setError("Please fill in all fields");
      const optionsArray = ballotOptions.split(",").map((o) => o.trim());
      const openUnixTime = Math.floor(new Date(openTime).getTime() / 1000);
      const closeUnixTime = Math.floor(new Date(closeTime).getTime() / 1000);
      const tx = await contract.createBallot(ballotName, optionsArray, openUnixTime, closeUnixTime);
      await tx.wait();
      setSuccess("Ballot created successfully");
      setBallotName("");
      setBallotOptions("");
      setOpenTime("");
      setCloseTime("");
      loadBallots();
    } catch (err) {
      setError(err.reason || err.message || "Create ballot failed");
    }
  }

  // Allows voters to cast a vote on an active ballot
  async function castVote() {
    try {
      setError(""); setSuccess("");
      if (!contract || !castBallotId || castOptionIndex === "")
        return setError("Please enter a ballot ID and option");
      const tx = await contract.castVote(castBallotId, castOptionIndex);
      await tx.wait();
      setSuccess("Vote cast successfully");
      setCastBallotId("");
      setCastOptionIndex("");
    } catch (err) {
      setError(err.reason || err.message || "Cast vote failed");
    }
  }


  // Gets count using function in the ballot control contract
  // need to update so it can only be called whe ballot is closed.
  async function getCount() {
    try {
      setError("");
      if (!contract || !resultsBallotId) return setError("Please enter a ballot ID");
      const [options, counts] = await contract.getCount(resultsBallotId);
      setVoteResults({ options, counts });
      setResultsBallotId("");
    } catch (err) {
      setError(err.reason || err.message || "Could not get results");
    }
  }

  async function deactivateBallot() {
    try {
      setError(""); setSuccess("");
      if (!contract || !deactivateBallotId) return setError("Please enter a ballot ID");
      const tx = await contract.deactivateBallot(deactivateBallotId);
      await tx.wait();
      setSuccess("Ballot deactivated");
      setDeactivateBallotId("");
      loadBallots();
    } catch (err) {
      setError(err.reason || err.message || "Deactivate ballot failed");
    }
  }

  useEffect(() => {
    if (!signer) return;
    const c = new ethers.Contract(ballotContractAddress, abi, signer);
    setContract(c);
  }, [signer]);

  useEffect(() => {
    loadBallots();
  }, [contract]);

  return (
    <div style={{ padding: 20 }}>

      {error && <p style={{ color: "red" }}>{error}</p>}
      {success && <p style={{ color: "green" }}>{success}</p>}

      <hr />

      <h3>Ballots</h3>
      <button onClick={loadBallots}>Refresh</button>
      <ul>
        {ballots.map((b) => (
          <li key={b.id}>
            <strong>{b.name}</strong> (ID: {b.id}) — {b.active ? "🟢 Open" : "🔴 Closed"}
            <br />
            Opens: {b.openTime} | Closes: {b.closeTime}
            <br />
            Options: {b.options.join(", ")}
          </li>
        ))}
      </ul>

      <hr />

      <h3>Create Ballot (Issuers Only)</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 400 }}>
        <label>
          Ballot Name
          <br />
          <input
            placeholder="e.g. Best programming language"
            value={ballotName}
            style={{ width: "100%" }}
            onChange={(e) => setBallotName(e.target.value)}
          />
        </label>
        <label>
          Options (comma separated)
          <br />
          <input
            placeholder="e.g. Python, JavaScript, Rust"
            value={ballotOptions}
            style={{ width: "100%" }}
            onChange={(e) => setBallotOptions(e.target.value)}
          />
        </label>
        <label>
          Open Time
          <br />
          <input
            type="datetime-local"
            value={openTime}
            style={{ width: "100%" }}
            onChange={(e) => setOpenTime(e.target.value)}
          />
        </label>
        <label>
          Close Time
          <br />
          <input
            type="datetime-local"
            value={closeTime}
            style={{ width: "100%" }}
            onChange={(e) => setCloseTime(e.target.value)}
          />
        </label>
        <button onClick={createBallot}>Create Ballot</button>
      </div>

      <hr />

      <h3>Cast Vote</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 400 }}>
        <label>
          Ballot ID
          <br />
          <input
            placeholder="e.g. 0"
            value={castBallotId}
            style={{ width: "100%" }}
            onChange={(e) => setCastBallotId(e.target.value)}
          />
        </label>
        <label>
          Option Index
          <br />
          <input
            placeholder="e.g. 0, 1, 2..."
            value={castOptionIndex}
            style={{ width: "100%" }}
            onChange={(e) => setCastOptionIndex(e.target.value)}
          />
        </label>
        <button onClick={castVote}>Cast Vote</button>
      </div>

      <hr />

      <h3>Vote Results</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 400 }}>
        <label>
          Ballot ID
          <br />
          <input
            placeholder="e.g. 0"
            value={resultsBallotId}
            style={{ width: "100%" }}
            onChange={(e) => setResultsBallotId(e.target.value)}
          />
        </label>
        <button onClick={getCount}>Get Results</button>
        {voteResults && (
          <ul>
            {voteResults.options.map((option, idx) => (
              <li key={idx}>
                {option}: {voteResults.counts[idx].toString()} votes
              </li>
            ))}
          </ul>
        )}
      </div>

      <hr />

      <h3>Deactivate Ballot (Issuers Only)</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 400 }}>
        <label>
          Ballot ID
          <br />
          <input
            placeholder="e.g. 0"
            value={deactivateBallotId}
            style={{ width: "100%" }}
            onChange={(e) => setDeactivateBallotId(e.target.value)}
          />
        </label>
        <button onClick={deactivateBallot}>Deactivate Ballot</button>
      </div>

    </div>
  );
}