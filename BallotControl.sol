// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "./VoterControl.sol";


contract BallotControl {

    // To call functions from votercontrol contract
    VoterControl public voterControl;

    // Basic characteristics of a ballot
    // Times are represented in Unix time, lots easier to compare values
    struct Ballot {
        uint256 id;
        string name;
        string[] options;
        uint256 openTime;
        uint256 closeTime;
        bool active;
    }

    mapping(uint256 => Ballot) public ballots;
    // Used to assign a ballot an ID
    uint256 ballotCount;
    // List of ballot ids
    uint256[] ballotIDs;

    modifier onlyIssuer() {
        require(voterControl.issuers(msg.sender), "Only an issuer can call this function");
        _;
    }

    // Issuer not allowed to vote
    modifier notIssuer() {
        require(!voterControl.issuers(msg.sender), "Issuers are not allowed to cast a vote");
        _;
    }

    function createBallot(
        string memory _name,
        string[] memory _options,
        uint256 _openTime,
        uint256 _closeTime
    ) public onlyIssuer {

        require(_options.length >= 2, "A ballot must have at least two options");
        require(_closeTime > _openTime, "Close time must be after open time");
        require(_openTime >= block.timestamp, "Open time must be in the future");

        // Each time a ballot is created ballotCount is used to give it a unique ID
        uint256 ballotId = ballotCount++;

        // Storage is used to store info on chain
        Ballot storage b = ballots[ballotId];
        b.id = ballotId;
        b.name = _name;
        b.options = _options;
        b.openTime = _openTime;
        b.closeTime = _closeTime;
        b.active = true;
        ballotIDs.push(ballotId);
    }

    function ballotStatus(uint256 _ballotID) public view returns (bool) {
        bool ballotActive;
        require(_ballotID < ballotCount, "This ballot ID does not exist");
        Ballot storage b = ballots[_ballotID];
        if (b.active && block.timestamp >= b.openTime && block.timestamp <= b.closeTime) {
            ballotActive = true;
        }
       
       return ballotActive;
  
    }

    function getBallotInfo(uint256 _ballotID) public view 
        returns (
            string memory name, 
            string[] memory options, 
            uint256 openTime,
            uint256 closeTime, 
            bool active
            )
        {
            require(_ballotID < ballotCount, "Ballot does not exist");
            Ballot storage b = ballots[_ballotID];
            return (b.name, b.options, b.openTime, b.closeTime, b.active);
        }


    // Returns all ballot IDs issued
    function getBallotIds() public view returns (uint256[] memory) {
        return ballotIDs;
    }

}