require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: "0.8.18",

  networks: {
    ganache: {
      url: "http://127.0.0.1:7545",
      accounts: ["0xf2dce09c58cf767e01070f7db2e63eac20f321d4c75f9a8024801acbdeec2bd8"],
    },
  },
};