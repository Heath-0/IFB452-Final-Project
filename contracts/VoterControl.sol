// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract VoterControl {

    // Maps address to issuer status
    mapping(address => bool) public issuers;

    // Maps address to their voter status/eligibility 
    mapping(address => VoterStatus) public voterStatus;

    // Used to reveal a list of issuer addresses and list of voter addresses
    address[] private issuerAddresses;
    // Used to reveal a list of voter addresses
    address[] private voterAddresses;

    enum VoterStatus { Unregistered, Eligible, Blacklisted }

    event IssuerAdded(address indexed issuer);
    event IssuerRemoved(address indexed issuer);

    event VoterRegistered(address indexed voter);
    event VoterRevoked(address indexed voter);


    // Modifier for functions only an issuer address can call
    modifier onlyIssuer() {
        require(issuers[msg.sender], "Only an issuer can call this function");
        _;
    }

    constructor() {
        issuers[msg.sender] = true;
        issuerAddresses.push(msg.sender);
        emit IssuerAdded(msg.sender);
    }

    // Returns all addresses that have ever been added as issuers
    function viewIssuers() external view returns (address[] memory) {
        return issuerAddresses;
    }

    // Returns all addresses that have ever been registered as voters
    function viewEligibleVoters() external view returns (address[] memory) {
        return voterAddresses;
    }

    // Returns the status of a specific address 
    function getVoterStatus(address _voter) external view returns (VoterStatus) {
        return voterStatus[_voter];
    }

    // Function to add an issuer address, only able to be called by existing issuer/s
    function addIssuer(address _issuer) external onlyIssuer {
        require(!issuers[_issuer], "Address is already an issuer");
        issuers[_issuer] = true;
        issuerAddresses.push(_issuer);
        emit IssuerAdded(_issuer);
    }

    // Function to remove an issuer from issuer map
    function removeIssuer(address _issuer) external onlyIssuer {
        require(issuers[_issuer], "Address is not an issuer");
        // Prevents the app from not having any issuers by not allowing an issuer to remove themselves
        require(_issuer != msg.sender, "Issuer cannot remove themselves");
        issuers[_issuer] = false;

        // Swap and pop algo to remove adresses
        for (uint256 i = 0; i < issuerAddresses.length; i++) {
            if (issuerAddresses[i] == _issuer) {
                issuerAddresses[i] = issuerAddresses[issuerAddresses.length - 1];
                // solidity only pops from the last element
                issuerAddresses.pop();
                break;
            }
        }
        emit IssuerRemoved(_issuer);
    }

    // Add eligible voter to map, checks if address is blacklisted or already eligible
    function addVoter(address _voter) external onlyIssuer {
        require(voterStatus[_voter] != VoterStatus.Blacklisted, "Address is blacklisted");
        require(voterStatus[_voter] == VoterStatus.Unregistered, "Address has already been registered");
        
        voterStatus[_voter] = VoterStatus.Eligible;
        voterAddresses.push(_voter);
        emit VoterRegistered(_voter);
    }

    // Revoke a voters eligibility  
    function revokeVoter(address _voter) external onlyIssuer {
        require(voterStatus[_voter] == VoterStatus.Eligible, "Address is not currently registered");
        
        voterStatus[_voter] = VoterStatus.Blacklisted;

        // Swap and pop algo to remove adresses
        for (uint256 i = 0; i < voterAddresses.length; i++) {
            if (voterAddresses[i] == _voter) {
                voterAddresses[i] = voterAddresses[voterAddresses.length - 1];
                voterAddresses.pop();
                break;
            }
        }
        emit VoterRevoked(_voter);
    }

    // Function to unblacklist a voter if done by mistake
    function unblacklistVoter(address _voter) external onlyIssuer {
        require(voterStatus[_voter] == VoterStatus.Blacklisted, "Address is not blacklisted");
        
        voterStatus[_voter] = VoterStatus.Eligible;
        voterAddresses.push(_voter);
        emit VoterRegistered(_voter);
    }

    // Checks if voter address is eligible to vote, returns a bool
    function isEligible(address _voter) external view returns (bool) {
        return voterStatus[_voter] == VoterStatus.Eligible;
    }

    function getBlockTime() external {
        // Dummy function to transact and force ganache to update the blocktime 
    }
}