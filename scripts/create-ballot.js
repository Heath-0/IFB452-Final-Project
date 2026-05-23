const hre = require("hardhat");

async function main() {
  const BALLOT_CONTROL_ADDRESS = "0x2CfAc399883d64263C71c577465ED0199A3fB33E";

  const ballotControl = await hre.ethers.getContractAt(
    "BallotControl",
    BALLOT_CONTROL_ADDRESS
  );

  const name = "john";
  const options = ["yes", "no"];
  const openTime = 1893456000;
  const closeTime = 1893542400;

  const tx = await ballotControl.createBallot(
    name,
    options,
    openTime,
    closeTime
  );

  await tx.wait();

  console.log("Ballot created");
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});