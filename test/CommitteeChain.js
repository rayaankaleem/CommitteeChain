
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CommitteeChain", function () {
    let committeeChain;
    let owner;
    let member1;
    let member2;

    beforeEach(async function () {
        [owner, member1, member2] = await ethers.getSigners();

        const CommitteeChain = await ethers.getContractFactory("CommitteeChain");
        committeeChain = await CommitteeChain.deploy();
        await committeeChain.waitForDeployment();
    });

    it("Should create a committee successfully", async function () {
        const contribution = ethers.parseEther("0.01");

        await committeeChain.createCommittee("Family Savings", contribution, 3);

        const committee = await committeeChain.committees(1);

        expect(committee.name).to.equal("Family Savings");
        expect(committee.creator).to.equal(owner.address);
        expect(await committeeChain.totalCommittees()).to.equal(1);
    });

    it("Should automatically add creator as first member", async function () {
        await committeeChain.createCommittee(
            "Family Savings",
            ethers.parseEther("0.01"),
            3
        );

        expect(await committeeChain.isMember(1, owner.address)).to.equal(true);
        expect(await committeeChain.getMemberCount(1)).to.equal(1);
    });

    it("Should allow another user to join", async function () {
        await committeeChain.createCommittee(
            "Family Savings",
            ethers.parseEther("0.01"),
            3
        );

        await committeeChain.connect(member1).joinCommittee(1);

        expect(await committeeChain.isMember(1, member1.address)).to.equal(true);
    });

    it("Should prevent duplicate membership", async function () {
        await committeeChain.createCommittee(
            "Family Savings",
            ethers.parseEther("0.01"),
            3
        );

        await expect(
            committeeChain.joinCommittee(1)
        ).to.be.revertedWith("Already a member");
    });

    it("Should prevent joining a full committee", async function () {
        await committeeChain.createCommittee(
            "Family Savings",
            ethers.parseEther("0.01"),
            2
        );

        await committeeChain.connect(member1).joinCommittee(1);

        await expect(
            committeeChain.connect(member2).joinCommittee(1)
        ).to.be.revertedWith("Committee is full");
    });

it("Should allow creator to propose payout order", async function () {
    await committeeChain.createCommittee(
        "Family Savings",
        ethers.parseEther("0.01"),
        2
    );

    await committeeChain.connect(member1).joinCommittee(1);

    const order = [owner.address, member1.address];

    await committeeChain.proposePayoutOrder(1, order);

    expect(await committeeChain.hasPayoutProposal(1)).to.equal(true);
});

it("Should finalize payout order after all members approve", async function () {
    await committeeChain.createCommittee(
        "Family Savings",
        ethers.parseEther("0.01"),
        2
    );

    await committeeChain.connect(member1).joinCommittee(1);

    const order = [owner.address, member1.address];

    await committeeChain.proposePayoutOrder(1, order);

    await committeeChain.approvePayoutOrder(1);
    await committeeChain.connect(member1).approvePayoutOrder(1);

    expect(await committeeChain.payoutOrderFinalized(1)).to.equal(true);
});

it("Should prevent non-members from approving payout order", async function () {
    await committeeChain.createCommittee(
        "Family Savings",
        ethers.parseEther("0.01"),
        2
    );

    await committeeChain.connect(member1).joinCommittee(1);

    const order = [owner.address, member1.address];

    await committeeChain.proposePayoutOrder(1, order);

    await expect(
        committeeChain.connect(member2).approvePayoutOrder(1)
    ).to.be.revertedWith("Not a committee member");
});

it("Should allow members to contribute ETH", async function () {
    const amount = ethers.parseEther("0.01");

    await committeeChain.createCommittee("Family Savings", amount, 2);
    await committeeChain.connect(member1).joinCommittee(1);

    const order = [member1.address, owner.address];
    await committeeChain.proposePayoutOrder(1, order);

    await committeeChain.approvePayoutOrder(1);
    await committeeChain.connect(member1).approvePayoutOrder(1);

    await committeeChain.contribute(1, { value: amount });

    expect(
        await committeeChain.hasContributed(1, 1, owner.address)
    ).to.equal(true);
});

it("Should prevent duplicate contributions", async function () {
    const amount = ethers.parseEther("0.01");

    await committeeChain.createCommittee("Family Savings", amount, 2);
    await committeeChain.connect(member1).joinCommittee(1);

    const order = [member1.address, owner.address];
    await committeeChain.proposePayoutOrder(1, order);

    await committeeChain.approvePayoutOrder(1);
    await committeeChain.connect(member1).approvePayoutOrder(1);

    await committeeChain.contribute(1, { value: amount });

    await expect(
        committeeChain.contribute(1, { value: amount })
    ).to.be.revertedWith("Already contributed this round");
});

it("Should distribute the collected ETH to the correct recipient", async function () {
    const amount = ethers.parseEther("0.01");

    await committeeChain.createCommittee("Family Savings", amount, 2);
    await committeeChain.connect(member1).joinCommittee(1);

    const order = [member1.address, owner.address];
    await committeeChain.proposePayoutOrder(1, order);

    await committeeChain.approvePayoutOrder(1);
    await committeeChain.connect(member1).approvePayoutOrder(1);

    await committeeChain.contribute(1, { value: amount });
    await committeeChain.connect(member1).contribute(1, { value: amount });

    const balanceBefore = await ethers.provider.getBalance(member1.address);

    await committeeChain.distributePayout(1);

    const balanceAfter = await ethers.provider.getBalance(member1.address);

    expect(balanceAfter - balanceBefore).to.equal(
        ethers.parseEther("0.02")
    );

    const committee = await committeeChain.committees(1);
    expect(committee.currentRound).to.equal(2);
});

it("Should allow a contributing member to claim a refund after deadline", async function () {
    const amount = ethers.parseEther("0.01");

    await committeeChain.createCommittee("Family Savings", amount, 2);
    await committeeChain.connect(member1).joinCommittee(1);

    const order = [owner.address, member1.address];

    await committeeChain.proposePayoutOrder(1, order);
    await committeeChain.approvePayoutOrder(1);
    await committeeChain.connect(member1).approvePayoutOrder(1);

    await committeeChain.contribute(1, { value: amount });

    // Move blockchain time forward by more than 7 days
    await ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60 + 1]);
    await ethers.provider.send("evm_mine", []);

    await committeeChain.claimRefund(1);

    expect(
        await committeeChain.refundClaimed(1, 1, owner.address)
    ).to.equal(true);

    expect(
        await ethers.provider.getBalance(await committeeChain.getAddress())
    ).to.equal(0n);
});

});
