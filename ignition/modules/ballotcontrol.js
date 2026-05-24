const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");
const VoterControlModule = require("./votercontrol");

module.exports = buildModule("BallotControlModule", (m) => {
  const { voterControl } = m.useModule(VoterControlModule);

  const ballotControl = m.contract("BallotControl", [voterControl]);

  return { voterControl, ballotControl };
});