import { useEffect, useState, useRef } from "react";
import { ethers } from "ethers";

const ballotContractAddress = "0x135c33C4b07aEA935E4e1460738d991d5235EC66";

const voterContractAddress = "0x3B129feFe05b2E567c06937bF122c61FEEc4A8c4";

// Only needed functions from the voter control contract
const voterControlABI = [
  "function issuers(address) view returns (bool)",
  "function getBlockTime()",
  "function viewEligibleVoters() view returns (address[])",
  "function isEligible(address) view returns (bool)"
];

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
  "function getVoterChoices(uint64 _ballotID) view returns (address[], uint256[])",

  "event BallotCreated(uint64 indexed ballotID, string name)",
  "event BallotDeactivated(uint64 indexed ballotID)",
  "event VoteCast(uint64 indexed ballotID, address indexed voter, uint64 optionIndex)"
];

export default function BallotApp({ signer }) {
  const [contract, setContract] = useState(null);
  const [ballots, setBallots] = useState([]);
  const [voterContract, setVoterContract] = useState(null);

  const [ballotName, setBallotName] = useState("");
  const [ballotOptions, setBallotOptions] = useState("");
  const [openTime, setOpenTime] = useState("");
  const [closeTime, setCloseTime] = useState("");
  const [castBallotId, setCastBallotId] = useState("");
  const [castOptionIndex, setCastOptionIndex] = useState("");

  const [isIssuer, setIsIssuer] = useState(false);
  const [voteResults, setVoteResults] = useState(null);
  const [resultsBallotId, setResultsBallotId] = useState("");
  const [deactivateBallotId, setDeactivateBallotId] = useState("");
  const [voterChoices, setVoterChoices] = useState([]);
  const [choicesBallotId, setChoicesBallotId] = useState("");


  const [ganacheTime, setGanacheTime] = useState("");
  const [baseTimestamp, setBaseTimestamp] = useState(null);
  const clockRef = useRef(null);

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
      setError(parseError(err));
    }
  }

  // Creates new ballot, only callable by an issuer address
  async function createBallot() {
    try {
      setError(""); setSuccess("");
      if (!contract || !ballotName || !ballotOptions || !openTime || !closeTime) {
        return setError("Please fill in all fields");
      }
        
      const optionsArray = ballotOptions.split(",").map((o) => o.trim());
      const openUnixTime = Math.floor(new Date(openTime).getTime() / 1000);
      const closeUnixTime = Math.floor(new Date(closeTime).getTime() / 1000);

      const tx = await contract.createBallot(ballotName, optionsArray, openUnixTime, closeUnixTime, { gasLimit: 500000 });
      await tx.wait();

      setSuccess("Ballot created successfully");
      setBallotName("");
      setBallotOptions("");
      setOpenTime("");
      setCloseTime("");
      loadBallots();

    } catch (err) {
      setError(parseError(err));
    }
  }

  // Allows voters to cast a vote on an active ballot
  async function castVote() {
    try {
      setError(""); setSuccess("");
      if (!contract || !castBallotId || castOptionIndex === "") {
        return setError("Please enter a ballot ID and option");
      }
        
      const tx = await contract.castVote(castBallotId, castOptionIndex, {gasLimit: 200000});
      await tx.wait();

      setSuccess("Vote cast successfully");
      setCastBallotId("");
      setCastOptionIndex("");

    } catch (err) {
      setError(parseError(err));
    }
  }

  // Gets count using function in the ballot control contract
  // need to update so it can only be called when ballot is closed.
  async function getCount() {
    try {
      setError("");
      if (!contract || !resultsBallotId) {
        return setError("Please enter a ballot ID");
      }
      const [options, counts] = await contract.getCount(resultsBallotId, { gasLimit: 200000 });
      setVoteResults({ options, counts });
      setResultsBallotId("");
    } catch (err) {
      setError(parseError(err));
    }
  }

  // Deactivates a ballot, only done by an issuer
  async function deactivateBallot() {
    try {
      setError(""); setSuccess("");
      if (!contract || !deactivateBallotId) {
        return setError("Please enter a ballot ID");
      }

      const tx = await contract.deactivateBallot(deactivateBallotId, { gasLimit: 200000 });
      await tx.wait();

      setSuccess("Ballot deactivated");
      setDeactivateBallotId("");
      loadBallots();
    } catch (err) {
      setError(parseError(err));
    }
  }

  // Uses view function from ballotcontrol to show what addresses voted for what and on what ballot
  // Only callable after ballot is closed
  async function getVoterChoices() {
    try {
      setError("");
      if (!contract || !choicesBallotId) {
        return setError("Please enter a ballot ID");
      }

      const info = await contract.getBallotInfo(choicesBallotId);
      const [voters, choiceIndexes] = await contract.getVoterChoices(choicesBallotId);

      const choices = voters.map((voter, index) => ({
        voter,
        choice: info.options[Number(choiceIndexes[index])]
      }));

      setVoterChoices(choices);
      setChoicesBallotId("");
    } catch (err) {
      setError(parseError(err));
    }
  }

  // Needed to add as the ganache block time was only updating when a block was mined
  // This affected the ballot open and close times
  // A dummy function is called in VoterControl.sol so Ganache automines it and advances the time
  async function getBlockTime() {
    try {
      const tx = await voterContract.getBlockTime();
      await tx.wait();
      // Fetch the new block timestamp and restart the clock from it
      const block = await window.ethereum.request({
        method: "eth_getBlockByNumber",
        params: ["latest", false]
      });
      let timestamp = parseInt(block.timestamp, 16);
      setGanacheTime(new Date(timestamp * 1000).toLocaleString());
      setSuccess("Ganache time synced");
      setBaseTimestamp(timestamp);
    } catch (err) {
      setError(parseError(err));
    }
  }

  function parseError(err) {
    // MetaMask rejection
    if (err.code === 4001) {
      return "Transaction rejected by user";
    }
    // Contract revert reason direct
    if (err.reason) {
      return err.reason;
    }
    // Ethers v6 nested error
    if (err.data?.message) {
      return err.data.message;
    }
    // Ganache buries the reason in the error message string
    if (err.message) {
      const match = err.message.match(/revert (.+?)"/);
      if (match) {
        return match[1];
      }
      // Try another common Ganache format
      const match2 = err.message.match(/reverted with reason string '(.+?)'/);
      if (match2) {
        return match2[1];
      }
    }
    // Check nested info object from Ganache
    if (err.info?.error?.message) {
      const match = err.info.error.message.match(/revert (.+)/);
      if (match) {
        return match[1];
      }
    }
    return err.message || "Something went wrong";
  }

  useEffect(() => {
    if (!signer) {
      return;
    }
    const c = new ethers.Contract(ballotContractAddress, abi, signer);
    const vc = new ethers.Contract(voterContractAddress, voterControlABI, signer);
    setContract(c);
    setVoterContract(vc);
    async function checkIsIssuer() {
      const address = await signer.getAddress();
      const result = await vc.issuers(address);
      setIsIssuer(result);
    }
    checkIsIssuer();
  }, [signer]);

  useEffect(() => {
    loadBallots();
  }, [contract]);


  // Create our own clock incrementing based on ganaches timestamp
  // Not super accurate but works for proof of concept
  useEffect(() => {
    let cancelled = false;

    // Uses block timestamp called baseTimestamp to increment it by one every second
    async function startClock() {
      let timestamp = baseTimestamp;

      // If timestamp is null, fetches the curernt block timestamp
      if (!timestamp) {
        const block = await window.ethereum.request({
          method: "eth_getBlockByNumber",
          params: ["latest", false]
        });
        timestamp = parseInt(block.timestamp, 16);
      }

      // If this effect was cleaned up while we were awaiting, don't start the interval
      if (cancelled) return;

      if (clockRef.current) {
        clearInterval(clockRef.current);

      }
      // Start own our clock based on the timestamp of the last block
      clockRef.current = setInterval(() => {
        timestamp += 1;
        setGanacheTime(new Date(timestamp * 1000).toLocaleString());
      }, 1000);
    }

    startClock();

    return () => {
      cancelled = true;
      if (clockRef.current) {
        clearInterval(clockRef.current);
      } 
    };
  }, [baseTimestamp]);

  // Updates every 10 secs to update ballot open or closed status
  useEffect(() => {
    if (!contract) {
      return;
    }
    const interval = setInterval(async () => {
      const ids = await contract.getBallotIds();
      const ballotData = await Promise.all(
        ids.map(async (id) => {
          const info = await contract.getBallotInfo(id);
          const active = await contract.ballotStatus(id);
          return {
            id: id.toString(),
            name: info.name,
            options: info.options,
            openTime: new Date(Number(info.openTime) * 1000).toLocaleString(),
            closeTime: new Date(Number(info.closeTime) * 1000).toLocaleString(),
            active
          };
        })
      );
      setBallots(ballotData);
    }, 10000);

    return () => clearInterval(interval);
  }, [contract]);

  return (
    <div style={{ padding: 20 }}>

      {error && <p style={{ color: "red" }}>{error}</p>}
      {success && <p style={{ color: "green" }}>{success}</p>}

      <hr />
      <p style={{ color: "grey" }}>
            Current Ganache time: <strong>{ganacheTime}</strong> — your open time must be after this
      </p>
      <button onClick={getBlockTime}>Sync Ganache Time</button>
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
      <h3>Voter Choices</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 400 }}>
        <label>
          Ballot ID
          <br />
          <input
            placeholder="e.g. 0"
            value={choicesBallotId}
            style={{ width: "100%" }}
            onChange={(e) => setChoicesBallotId(e.target.value)}
          />
        </label>
        <button onClick={getVoterChoices}>Get Voter Choices</button>
        {voterChoices.length > 0 && (
          <ul>
            {voterChoices.map((vc, idx) => (
              <li key={idx}>
                {vc.voter}: voted for <strong>{vc.choice}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>

      {isIssuer && (
        <>
          <h2>Issuers Only Below</h2>
          <h3>Create Ballot</h3>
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
          <h3>Deactivate Ballot</h3>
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
        </>
      )}
    </div>
  );
}