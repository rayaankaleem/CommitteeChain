
const { ethers } = require("hardhat");

async function main() {
    const CommitteeChain = await ethers.getContractFactory("CommitteeChain");

    const committeeChain = await CommitteeChain.deploy();

    await committeeChain.waitForDeployment();

    console.log(
        "CommitteeChain deployed to:",
        await committeeChain.getAddress()
    );
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
