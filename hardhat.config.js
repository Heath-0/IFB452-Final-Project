<<<<<<< HEAD
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: "0.8.18",

  networks: {
    ganache: {
      url: process.env.GANACHE_RPC_URL,
      accounts: [process.env.PRIVATE_KEY],
    },
  },
=======
require("@nomicfoundation/hardhat-ignition-ethers");

module.exports = {
  solidity: "0.8.18",
  networks: {
    ganache: {
      url: "http://127.0.0.1:7545",
      accounts: [
        "0x075caea151cb50729e82e479815126e1ef16aa3e7f04998d20801d5d359fa56f"
      ]
    }
  }
>>>>>>> 1a69c5c (Update voting app)
};