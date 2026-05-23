const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("VoterControlModule", (m) => {
<<<<<<< HEAD

  const voterControl = m.contract("VoterControl");

  return { voterControl };
=======
  const voterControl = m.contract("VoterControl");
  const ballotControl = m.contract("BallotControl", [voterControl]);

  return { voterControl, ballotControl };
>>>>>>> 1a69c5c (Update voting app)
});