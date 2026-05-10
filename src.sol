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

    modifier onlyIssuer() {
        require(issuers[msg.sender], "Only an issuer can call this function");
        _;
    }
    
    modifier onlyEligibleVoter(address _voter, uint256 _ballotId) {
        require(voterStatus[_voter] == VoterStatus.Eligible, "Address is not an eligible voter");
        require(!votedOnBallot[_voter][_ballotId], "Voter has already voted on this ballot");
        _;
    }

    constructor() {
        issuers[msg.sender] = true;
        emit IssuerAdded(msg.sender);
    }

    function addIssuer(address _issuer) public onlyIssuer {
        require(!issuers[_issuer], "Address is already an issuer");
        issuers[_issuer] = true;
        emit IssuerAdded(_issuer);
    }

    function removeIssuer(address _issuer) public onlyIssuer {
        require(issuers[_issuer], "Address is not an issuer");
        // Prevents the app from not having any issuers
        require(_issuer != msg.sender, "Issuer cannot remove themselves");
        issuers[_issuer] = false;
        emit IssuerRemoved(_issuer);
    }

    function createVoter(address _voter) public onlyIssuer {
        require(voterStatus[_voter] != VoterStatus.Blacklisted, "Address is blacklisted and cannot be registered");
        require(voterStatus[_voter] != VoterStatus.Eligible, "Address is already registered");
        
        voterStatus[_voter] = VoterStatus.Eligible;
        emit VoterRegistered(_voter);
    }

    function revokeVoter(address _voter) public onlyIssuer {
        require(voterStatus[_voter] == VoterStatus.Eligible, "Address is not currently registered");
        
        voterStatus[_voter] = VoterStatus.Blacklisted;
        emit VoterRevoked(_voter);
    }

    function isEligible(address _voter, uint256 _ballotId) public view onlyEligibleVoter(_voter, _ballotId) returns (bool) {
        return true;
    }

    function hasVoted(address _voter, uint256 _ballotId) public onlyEligibleVoter(_voter, _ballotId) {
        votedOnBallot[_voter][_ballotId] = true;
    }

}