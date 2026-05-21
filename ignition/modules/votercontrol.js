const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("VoterControlModule", (m) => {

  const voterControl = m.contract("VoterControl");

  return { voterControl };
});