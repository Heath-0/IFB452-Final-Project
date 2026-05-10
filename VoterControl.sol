// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract VoterControl {

    // Maps address to issuer status
    mapping(address => bool) public issuers;

    enum VoterStatus { Unregistered, Eligible, Blacklisted }

    // Maps address to their voter status
    mapping(address => VoterStatus) public voterStatus;
    
    // Tracks which ballots each voter has voted on
    mapping(address => mapping(uint256 => bool)) public votedOnBallot;

    event IssuerAdded(address issuer);
    event IssuerRemoved(address issuer);

    event VoterRegistered(address voter);
    event VoterRevoked(address voter);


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
        emit IssuerAdded(msg.sender);
    }

    // Function to add an issuer address, only able to be called by existing issuer/s
    function addIssuer(address _issuer) public onlyIssuer {
        require(!issuers[_issuer], "Address is already an issuer");
        issuers[_issuer] = true;
        emit IssuerAdded(_issuer);
    }

    // Function to remove an issuer from issuer map
    function removeIssuer(address _issuer) public onlyIssuer {
        require(issuers[_issuer], "Address is not an issuer");
        // Prevents the app from not having any issuers by not allowing an issuer to remove themselves
        require(_issuer != msg.sender, "Issuer cannot remove themselves");
        issuers[_issuer] = false;
        emit IssuerRemoved(_issuer);
    }

    // Add eligible voter to map, checks if address is blacklisted or already eligible
    function addVoter(address _voter) public onlyIssuer {
        require(voterStatus[_voter] != VoterStatus.Blacklisted, "Address is blacklisted and cannot be registered");
        require(voterStatus[_voter] != VoterStatus.Eligible, "Address is already registered");
        
        voterStatus[_voter] = VoterStatus.Eligible;
        emit VoterRegistered(_voter);
    }

    // Revoke a voters eligibility  
    function revokeVoter(address _voter) public onlyIssuer {
        require(voterStatus[_voter] == VoterStatus.Eligible, "Address is not currently registered");
        
        voterStatus[_voter] = VoterStatus.Blacklisted;
        emit VoterRevoked(_voter);
    }

    // Checks if voter address is eligible to vote on a specific ballot, currently references nothing, ballotID is just a placeholder
    function isEligible(address _voter, uint256 _ballotId) public view onlyEligibleVoter(_voter, _ballotId) returns (bool) {
        return true;
    }

    // Checks if voter address has voted on ballot, currently ballotID doesn't reference anything as that logic hasnt been implemented
    function hasVoted(address _voter, uint256 _ballotId) public onlyEligibleVoter(_voter, _ballotId) {
        votedOnBallot[_voter][_ballotId] = true;
    }

}