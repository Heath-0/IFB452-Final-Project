const hre = require("hardhat");

async function main() {
  const VOTER_CONTROL_ADDRESS = "0x290871031a5863ec835720a66F99c36C20D2d58b";

  const VOTER_TO_REGISTER = "0x5f691a94133a0Ea59148bdb70d2A918e3A3968C0";

  const voterControl = await hre.ethers.getContractAt(
    "VoterControl",
    VOTER_CONTROL_ADDRESS
  );

  const tx = await voterControl.addVoter(VOTER_TO_REGISTER);
  await tx.wait();

  console.log("Voter registered:", VOTER_TO_REGISTER);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});