// SPDX-License-Identifier: MIT
pragma solidity ^0.8.18;

import "./VoterControl.sol";

contract BallotControl {

    // Need to add events to the contract

    // To call functions from votercontrol contract
    VoterControl public voterControl;
    

    constructor(address _voterControlAddress) {
        voterControl = VoterControl(_voterControlAddress);
    }

    // Characteristics of a ballot
    // Times are represented in Unix time, easier to compare values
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
    uint256 public ballotCount;
    // List of ballot ids
    uint256[] ballotIDs;

    // Maps to store vote counts
    mapping(uint256 => mapping(uint256 => uint256)) public voteCounts;   
    mapping(uint256 => mapping(address => bool)) public hasVotedOnBallot; 
    mapping(uint256 => mapping(address => uint256)) public voterChoice;  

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

    // Issuer can call to manually deactivate
    function deactivateBallot(uint256 _ballotID) public onlyIssuer {
        require(_ballotID < ballotCount, "This ballot ID does not exist");
        require(ballots[_ballotID].active == true, "Ballot is already inactive");

        // Set ballot active var to false
        ballots[_ballotID].active = false;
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

    function castVote(uint256 _ballotID, uint256 _optionIndex) public notIssuer {
        require(_ballotID < ballotCount, "This ballot ID does not exist");
        require(_optionIndex < ballots[_ballotID].options.length, "Invalid option chosen");
        require(voterControl.isEligible(msg.sender, _ballotID), "Voter is not eligible to vote or has already voted");
        require(!hasVotedOnBallot[_ballotID][msg.sender], "Voter has already voted on this ballot");
        require(ballotStatus(_ballotID), "Ballot is not avaliable");
        
        // Increment voters option by one
        voteCounts[_ballotID][_optionIndex]++;
        voterChoice[_ballotID][msg.sender] = _optionIndex;
        hasVotedOnBallot[_ballotID][msg.sender] = true;
    }

    function getCount(uint256 _ballotID) public view returns (string[] memory, uint256[] memory) {
        require(_ballotID < ballotCount, "Ballot does not exist");

        uint256 noOfOptions = ballots[_ballotID].options.length;

        string[] memory namesOfOptions = new string[](noOfOptions);
        uint256[] memory countOfOptions = new uint256[](noOfOptions);


        // Need to make a loop to iterate through

        // will return 2 arrays
        // eg [option 1, option 2, option 3] [102, 465, 548] so they are linked together
        // Might bother sorting them? if time permits
        for (uint256 i = 0; i < noOfOptions; i++) {
            namesOfOptions[i] = ballots[_ballotID].options[i];
            countOfOptions[i] = voteCounts[_ballotID][i];
        }

        return (namesOfOptions, countOfOptions);
    }
}