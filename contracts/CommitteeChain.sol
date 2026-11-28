
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CommitteeChain {

    string public projectName = "CommitteeChain";

    uint256 public totalCommittees;

    struct Committee {
        uint256 id;
        string name;
        address creator;
        uint256 contributionAmount;
        uint256 memberLimit;
        uint256 totalRounds;
        uint256 currentRound;
        bool isActive;
    }

    mapping(uint256 => Committee) public committees;

    mapping(uint256 => address[]) private committeeMembers;

    mapping(uint256 => mapping(address => bool)) public isMember;
    event PayoutOrderProposed(uint256 indexed committeeId);

event PayoutOrderApproved(
    uint256 indexed committeeId,
    address member
);

event PayoutOrderFinalized(uint256 indexed committeeId);
    // Payout order management
mapping(uint256 => address[]) private proposedPayoutOrder;
mapping(uint256 => address[]) private finalPayoutOrder;

mapping(uint256 => mapping(address => bool)) public hasApprovedPayoutOrder;

mapping(uint256 => uint256) public approvalCount;

mapping(uint256 => bool) public hasPayoutProposal;
mapping(uint256 => bool) public payoutOrderFinalized;
// ETH contribution tracking
mapping(uint256 => mapping(uint256 => mapping(address => bool))) public hasContributed;

mapping(uint256 => mapping(uint256 => uint256)) public contributionCount;
// Missed payment and refund tracking
uint256 public constant CONTRIBUTION_WINDOW = 7 days;

mapping(uint256 => mapping(uint256 => uint256)) public roundDeadline;

mapping(uint256 => mapping(uint256 => mapping(address => bool))) public refundClaimed;
    event CommitteeCreated(
        uint256 indexed committeeId,
        string name,
        address creator
    );

    event MemberJoined(
        uint256 indexed committeeId,
        address member
    );
    event ContributionMade(
    uint256 indexed committeeId,
    uint256 indexed round,
    address member,
    uint256 amount
);

event PayoutDistributed(
    uint256 indexed committeeId,
    uint256 indexed round,
    address recipient,
    uint256 amount
);

    // Create a new savings committee
    function createCommittee(
        string memory _name,
        uint256 _contributionAmount,
        uint256 _memberLimit
    ) public {

        require(bytes(_name).length > 0, "Name is required");
        require(bytes(_name).length <= 50, "Name is too long");
        require(_contributionAmount > 0, "Contribution must be greater than zero");
        require(_memberLimit >= 2, "Minimum 2 members required");
        require(_memberLimit <= 20, "Maximum 20 members allowed");

        totalCommittees++;

        uint256 newCommitteeId = totalCommittees;

        committees[newCommitteeId] = Committee({
            id: newCommitteeId,
            name: _name,
            creator: msg.sender,
            contributionAmount: _contributionAmount,
            memberLimit: _memberLimit,
            totalRounds: _memberLimit,
            currentRound: 1,
            isActive: true
        });

        // Creator automatically becomes the first member
        committeeMembers[newCommitteeId].push(msg.sender);

        isMember[newCommitteeId][msg.sender] = true;

        emit CommitteeCreated(
            newCommitteeId,
            _name,
            msg.sender
        );

        emit MemberJoined(
            newCommitteeId,
            msg.sender
        );
    }

    // Join an existing committee
    function joinCommittee(uint256 _committeeId) public {

        require(_committeeId > 0, "Invalid committee ID");
        require(_committeeId <= totalCommittees, "Committee does not exist");

        Committee storage committee = committees[_committeeId];

        require(committee.isActive, "Committee is not active");
        require(
            !isMember[_committeeId][msg.sender],
            "Already a member"
        );

        require(
            committeeMembers[_committeeId].length < committee.memberLimit,
            "Committee is full"
        );

        committeeMembers[_committeeId].push(msg.sender);

        isMember[_committeeId][msg.sender] = true;

        emit MemberJoined(
            _committeeId,
            msg.sender
        );
    }

    // Get all members of a committee
    function getCommitteeMembers(
        uint256 _committeeId
    ) public view returns (address[] memory) {

        require(
            _committeeId > 0 && _committeeId <= totalCommittees,
            "Committee does not exist"
        );

        return committeeMembers[_committeeId];
    }

    // Get the current number of members
    function getMemberCount(
        uint256 _committeeId
    ) public view returns (uint256) {

        require(
            _committeeId > 0 && _committeeId <= totalCommittees,
            "Committee does not exist"
        );

        return committeeMembers[_committeeId].length;
    }

// Creator proposes the payout order
function proposePayoutOrder(
    uint256 _committeeId,
    address[] memory _order
) public {

    require(
        _committeeId > 0 && _committeeId <= totalCommittees,
        "Committee does not exist"
    );

    Committee storage committee = committees[_committeeId];

    require(msg.sender == committee.creator, "Only creator can propose");
    require(committee.isActive, "Committee is not active");
    require(
        committeeMembers[_committeeId].length == committee.memberLimit,
        "Committee is not full"
    );
    require(!hasPayoutProposal[_committeeId], "Order already proposed");
    require(
        _order.length == committee.memberLimit,
        "Incorrect order length"
    );

    // Check that every member appears exactly once
    for (uint256 i = 0; i < _order.length; i++) {
        require(isMember[_committeeId][_order[i]], "Invalid member");

        for (uint256 j = i + 1; j < _order.length; j++) {
            require(_order[i] != _order[j], "Duplicate member");
        }

        proposedPayoutOrder[_committeeId].push(_order[i]);
    }

    hasPayoutProposal[_committeeId] = true;

    emit PayoutOrderProposed(_committeeId);
}

// Each member approves the proposed order
function approvePayoutOrder(uint256 _committeeId) public {

    require(hasPayoutProposal[_committeeId], "No payout proposal");
    require(!payoutOrderFinalized[_committeeId], "Order already finalized");
    require(isMember[_committeeId][msg.sender], "Not a committee member");
    require(
        !hasApprovedPayoutOrder[_committeeId][msg.sender],
        "Already approved"
    );

    hasApprovedPayoutOrder[_committeeId][msg.sender] = true;
    approvalCount[_committeeId]++;

    emit PayoutOrderApproved(_committeeId, msg.sender);

    // Finalize when all members approve
    if (
        approvalCount[_committeeId] ==
        committeeMembers[_committeeId].length
    ) {
        for (
            uint256 i = 0;
            i < proposedPayoutOrder[_committeeId].length;
            i++
        ) {
            finalPayoutOrder[_committeeId].push(
                proposedPayoutOrder[_committeeId][i]
            );
        }

        payoutOrderFinalized[_committeeId] = true;

        emit PayoutOrderFinalized(_committeeId);
    }
}

// View the final payout order
function getPayoutOrder(
    uint256 _committeeId
) public view returns (address[] memory) {

    require(payoutOrderFinalized[_committeeId], "Order not finalized");

    return finalPayoutOrder[_committeeId];
}

// Members contribute ETH for the current round
function contribute(uint256 _committeeId) public payable {

    require(
        _committeeId > 0 && _committeeId <= totalCommittees,
        "Committee does not exist"
    );

    Committee storage committee = committees[_committeeId];

    require(committee.isActive, "Committee is not active");
    require(payoutOrderFinalized[_committeeId], "Payout order not finalized");
    require(committee.currentRound <= committee.totalRounds, "All rounds completed");
    require(isMember[_committeeId][msg.sender], "Not a committee member");

    require(
        msg.value == committee.contributionAmount,
        "Incorrect contribution amount"
    );

    uint256 round = committee.currentRound;
    // Start a 7-day deadline with the first contribution
if (roundDeadline[_committeeId][round] == 0) {
    roundDeadline[_committeeId][round] =
        block.timestamp + CONTRIBUTION_WINDOW;
}

require(
    block.timestamp <= roundDeadline[_committeeId][round],
    "Contribution deadline passed"
);

    require(
        !hasContributed[_committeeId][round][msg.sender],
        "Already contributed this round"
    );

    hasContributed[_committeeId][round][msg.sender] = true;
    contributionCount[_committeeId][round]++;

    emit ContributionMade(
        _committeeId,
        round,
        msg.sender,
        msg.value
    );
}

// Distribute the collected ETH to the current round's recipient
function distributePayout(uint256 _committeeId) public {

    require(
        _committeeId > 0 && _committeeId <= totalCommittees,
        "Committee does not exist"
    );

    Committee storage committee = committees[_committeeId];

    require(committee.isActive, "Committee is not active");
    require(payoutOrderFinalized[_committeeId], "Payout order not finalized");

    uint256 round = committee.currentRound;

    require(round <= committee.totalRounds, "All rounds completed");

    require(
        contributionCount[_committeeId][round] == committee.memberLimit,
        "All members must contribute first"
    );

    address payable recipient = payable(
        finalPayoutOrder[_committeeId][round - 1]
    );

    uint256 payoutAmount =
        committee.contributionAmount * committee.memberLimit;

    // Update state before transferring ETH
    committee.currentRound++;

    if (committee.currentRound > committee.totalRounds) {
        committee.isActive = false;
    }

    (bool success, ) = recipient.call{value: payoutAmount}("");

    require(success, "Payout transfer failed");

    emit PayoutDistributed(
        _committeeId,
        round,
        recipient,
        payoutAmount
    );
}

function claimRefund(uint256 _committeeId) public {

    require(
        _committeeId > 0 && _committeeId <= totalCommittees,
        "Committee does not exist"
    );

    Committee storage committee = committees[_committeeId];

    uint256 round = committee.currentRound;

    require(
        roundDeadline[_committeeId][round] != 0,
        "Round has not started"
    );

    require(
        block.timestamp > roundDeadline[_committeeId][round],
        "Deadline not passed"
    );

    require(
        contributionCount[_committeeId][round] < committee.memberLimit,
        "All members contributed"
    );

    require(
        hasContributed[_committeeId][round][msg.sender],
        "No contribution to refund"
    );

    require(
        !refundClaimed[_committeeId][round][msg.sender],
        "Refund already claimed"
    );

    // Mark refund and stop the committee before transferring ETH
    refundClaimed[_committeeId][round][msg.sender] = true;
    committee.isActive = false;

    uint256 refundAmount = committee.contributionAmount;

    (bool success, ) = payable(msg.sender).call{value: refundAmount}("");

    require(success, "Refund transfer failed");
}

}
