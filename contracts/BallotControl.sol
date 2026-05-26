// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "./VoterControl.sol";

contract BallotControl {

    // To call functions from votercontrol contract
    VoterControl public voterControl;

    constructor(address _voterControl) {
        voterControl = VoterControl(_voterControl);
    }

    // Characteristics of a ballot
    // Times are represented in Unix time, easier to compare values
    struct Ballot {
        uint64 ID;
        string name;
        string[] options;
        uint64 openTime;
        uint64 closeTime;
        bool active;
    }

    mapping(uint64 => Ballot) public ballots;

    // Used to assign a ballot an ID
    uint64 public ballotCount;

    // List of ballot ids
    uint64[] private ballotIDs;

    // Maps to store vote counts and if the voter has voted on ballot
    mapping(uint64 => mapping(uint8 => uint32)) private voteCounts;
    mapping(uint64 => mapping(address => bool)) private hasVotedOnBallot;
    mapping(uint64 => mapping(address => uint8)) private voterChoice;  

    // Modifier to only allow issuer addresses to call certain functions
    modifier onlyIssuer() {
        require(voterControl.issuers(msg.sender), "Only an issuer can call this function");
        _;
    }

    // Issuer not allowed to vote
    modifier notIssuer() {
        require(!voterControl.issuers(msg.sender), "Issuers are not allowed to cast a vote");
        _;
    }

    // Checks ballotID is valid
    modifier realBallot(uint64 _ballotID) {
        require(_ballotID < ballotCount, "This ballot ID does not exist");
        _;
    }

    event BallotCreated(uint64 indexed ballotID, string name);
    event BallotDeactivated(uint64 indexed ballotID);
    event VoteCast(uint64 indexed ballotID, address indexed voter, uint64 optionIndex);

    // Function to create ballot, storage keyword is used to store the info immutably on-chain
    function createBallot(
        string memory _name,
        string[] memory _options,
        uint64 _openTime,
        uint64 _closeTime
    ) external onlyIssuer {
        require(_options.length >= 2, "A ballot must have at least two options");
        require(_closeTime > _openTime, "Close time must be after open time");
        require(_openTime >= block.timestamp, "Open time must be in the future");

        // Each time a ballot is created ballotCount is used to give it a unique ID
        uint64 ballotID = ballotCount++;

        // Storage is used to store info on chain
        Ballot storage b = ballots[ballotID];

        b.ID = ballotID;
        b.name = _name;
        b.options = _options;
        b.openTime = _openTime;
        b.closeTime = _closeTime;
        b.active = true; // Used for ballot deactivation
        ballotIDs.push(ballotID);

        emit BallotCreated(ballotID, _name);
    }

    // Ballot init at false only marked as active if meets the requirements in the conditional
    function ballotStatus(uint64 _ballotID) public view realBallot(_ballotID) returns (bool) {
        
        bool ballotActive = false;
        
        Ballot storage b = ballots[_ballotID];
        if (b.active && block.timestamp >= b.openTime && block.timestamp <= b.closeTime) {
            ballotActive = true;
        }

       return ballotActive;
    }

    // Issuer can call to manually deactivate
    function deactivateBallot(uint64 _ballotID) external onlyIssuer realBallot(_ballotID) {
        require(ballots[_ballotID].active == true, "Ballot is already inactive");

        // Set ballot active var to false
        ballots[_ballotID].active = false;

        emit BallotDeactivated(_ballotID);
    }

    // Returns ballot info
    function getBallotInfo(uint64 _ballotID) external view realBallot(_ballotID) returns (string memory name, string[] memory options, uint256 openTime, uint256 closeTime, bool active) {
            Ballot storage b = ballots[_ballotID];
            return (b.name, b.options, b.openTime, b.closeTime, b.active);
        }

    // Returns all ballot IDs issued
    function getBallotIds() external view returns (uint64[] memory) {
        return ballotIDs;
    }

    function castVote(uint64 _ballotID, uint64 _optionIndex) public notIssuer realBallot(_ballotID) {
        require(_optionIndex < ballots[_ballotID].options.length, "Invalid option chosen");
        require(voterControl.isEligible(msg.sender), "Voter is not eligible to vote or has already voted");
        require(!hasVotedOnBallot[_ballotID][msg.sender], "Voter has already voted on this ballot");
        require(ballotStatus(_ballotID), "Ballot is not available");
        
        // Increment voters option by one
        voteCounts[_ballotID][uint8(_optionIndex)]++;
        voterChoice[_ballotID][msg.sender] = uint8(_optionIndex);
        hasVotedOnBallot[_ballotID][msg.sender] = true;

        emit VoteCast(_ballotID, msg.sender, _optionIndex);
    }

    function getCount(uint64 _ballotID) external view realBallot(_ballotID) returns (string[] memory, uint32[] memory) {
        require(!ballotStatus(_ballotID), "Ballot must be closed to view vote counts");

        uint256 noOfOptions = ballots[_ballotID].options.length;

        string[] memory namesOfOptions = new string[](noOfOptions);
        uint32[] memory countOfOptions = new uint32[](noOfOptions);

        for (uint256 i = 0; i < noOfOptions; i++) {
            namesOfOptions[i] = ballots[_ballotID].options[i];
            countOfOptions[i] = voteCounts[_ballotID][uint8(i)];
        }

        return (namesOfOptions, countOfOptions);
    }

    // Returns what each voter chose for a given ballot, only callable after ballot has closed
    function getVoterChoices(uint64 _ballotID) public view realBallot(_ballotID) returns (address[] memory, uint8[] memory) {
        // To stop voting being biased you can only see what the votes are after ballot is closed
        require(!ballotStatus(_ballotID), "Ballot must be closed to view voter choices");
        
        // Calls from other contract VoterControl
        address[] memory voters = voterControl.viewEligibleVoters();
        
        // Count how many voters actually voted on this ballot
        // Needed to allocate array sizes
        uint256 voteCount = 0;
        for (uint256 i = 0; i < voters.length; i++) {
            if (hasVotedOnBallot[_ballotID][voters[i]]) {
                voteCount++;
            }
        }
        
        // Build arrays of voters and their choices
        address[] memory votedAddresses = new address[](voteCount);
        uint8[] memory choices = new uint8[](voteCount);
        
        uint256 index = 0;
        for (uint256 i = 0; i < voters.length; i++) {
            if (hasVotedOnBallot[_ballotID][voters[i]]) {
                votedAddresses[index] = voters[i];
                choices[index] = voterChoice[_ballotID][voters[i]];
                index++;
            }
        }
        
        return (votedAddresses, choices);
    }
}