// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract VoterControl {

    // Maps address to issuer status
    // Test comment
    mapping(address => bool) public issuers;

    // Maps address to their voter status/eligibility 
    mapping(address => VoterStatus) public voterStatus;
    
    // Tracks which ballots each voter has voted on
    mapping(address => mapping(uint256 => bool)) public votedOnBallot;

    // Used to reveal a list of issuer addresses and list of voter addresses
    address[] public issuerAddresses;
    // Used to reveal a list of voter addresses
    address[] public voterAddresses;

    enum VoterStatus { Unregistered, Eligible, Blacklisted }

    event IssuerAdded(address issuer);
    event IssuerRemoved(address issuer);

    event VoterRegistered(address voter);
    event VoterRevoked(address voter);
    event VoteCast(address voter, uint256 ballotId);


    // Modifier for functions only an issuer address can call
    modifier onlyIssuer() {
        require(issuers[msg.sender], "Only an issuer can call this function");
        _;
    }
    
    // Modifier to check if voter is eligible / has voted on a ballot
    modifier onlyEligibleVoter(address _voter, uint256 _ballotId) {
        require(voterStatus[_voter] == VoterStatus.Eligible, "Address is not an eligible voter");
        require(!votedOnBallot[_voter][_ballotId], "Voter has already voted on this ballot");
        _;
    }

    constructor() {
        issuers[msg.sender] = true;
        issuerAddresses.push(msg.sender);
        emit IssuerAdded(msg.sender);
    }

    // Returns all addresses that have ever been added as issuers
    function viewIssuers() public view returns (address[] memory) {
        return issuerAddresses;
    }

    // Returns all addresses that have ever been registered as voters
    function viewEligibleVoters() public view returns (address[] memory) {
        return voterAddresses;
    }

    // Returns the status of a specific address
    function getVoterStatus(address _voter) public view returns (VoterStatus) {
        return voterStatus[_voter];
    }

    // Function to add an issuer address, only able to be called by existing issuer/s
    function addIssuer(address _issuer) public onlyIssuer {
        require(!issuers[_issuer], "Address is already an issuer");
        issuers[_issuer] = true;
        issuerAddresses.push(_issuer);
        emit IssuerAdded(_issuer);
    }

    // Function to remove an issuer from issuer map
    function removeIssuer(address _issuer) public onlyIssuer {
        require(issuers[_issuer], "Address is not an issuer");
        // Prevents the app from not having any issuers by not allowing an issuer to remove themselves
        require(_issuer != msg.sender, "Issuer cannot remove themselves");
        issuers[_issuer] = false;

        // Swap and pop algo to remove adresses
        for (uint i = 0; i < issuerAddresses.length; i++) {
            if (issuerAddresses[i] == _issuer) {
                issuerAddresses[i] = issuerAddresses[issuerAddresses.length - 1];
                issuerAddresses.pop();
                break;
            }
        }
        emit IssuerRemoved(_issuer);
    }

    // Add eligible voter to map, checks if address is blacklisted or already eligible
    function addVoter(address _voter) public onlyIssuer {
        require(voterStatus[_voter] == VoterStatus.Unregistered, "Address has already been registered");
        
        voterStatus[_voter] = VoterStatus.Eligible;
        voterAddresses.push(_voter);
        emit VoterRegistered(_voter);
    }

    // Revoke a voters eligibility  
    function revokeVoter(address _voter) public onlyIssuer {
        require(voterStatus[_voter] == VoterStatus.Eligible, "Address is not currently registered");
        
        voterStatus[_voter] = VoterStatus.Blacklisted;

        // Swap and pop algo to remove adresses
        for (uint i = 0; i < voterAddresses.length; i++) {
            if (voterAddresses[i] == _voter) {
                voterAddresses[i] = voterAddresses[voterAddresses.length - 1];
                voterAddresses.pop();
                break;
            }
        }
        emit VoterRevoked(_voter);
    }

    // Function to unblacklist a voter if done by mistake
    function unblacklistVoter(address _voter) public onlyIssuer {
        require(voterStatus[_voter] == VoterStatus.Blacklisted, "Address is not blacklisted");
        
        voterStatus[_voter] = VoterStatus.Eligible;
        voterAddresses.push(_voter);
        emit VoterRegistered(_voter);
    }

    // Checks if voter address is eligible to vote on a specific ballot, currently references nothing, ballotID is just a placeholder
    function isEligible(address _voter, uint256 _ballotId) public view onlyEligibleVoter(_voter, _ballotId) returns (bool) {
        return true;
    }


    function recordVote(uint256 _ballotId) public onlyEligibleVoter(msg.sender, _ballotId) {
        votedOnBallot[msg.sender][_ballotId] = true;
        emit VoteCast(msg.sender, _ballotId);
    }

    // Marks an address as has voted
    function hasVoted(address _voter, uint256 _ballotId) public view returns (bool) {
        return votedOnBallot[_voter][_ballotId];
    }

    // TODO: Add functionality to see what ballots an address has voted on

}