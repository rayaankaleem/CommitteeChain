import { useState } from "react";
import { ethers } from "ethers";
import "./App.css";
import contractArtifact from "./CommitteeChain.json";

const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const contractABI = contractArtifact.abi;

function App() {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [walletAddress, setWalletAddress] = useState("");
  const [myCommittees, setMyCommittees] = useState([]);
  const [transactionHistory, setTransactionHistory] = useState([]);
const [dashboardStats, setDashboardStats] = useState({
  totalCommittees: 0,
  myContributions: "0.00",
  upcomingPayout: "No upcoming payout"
});
  // Connect MetaMask wallet
  async function connectWallet() {
    try {
      if (!window.ethereum) {
        alert("Please install MetaMask!");
        return;
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      const network = await provider.getNetwork();

      if (Number(network.chainId) !== 31337) {
        alert("Please select Hardhat Local network!");
        return;
      }

      setWalletAddress(accounts[0]);
      alert("Wallet connected successfully!");
    } catch (error) {
      console.error(error);
      alert("Wallet connection failed!");
    }
  }

  // Connect to smart contract
  async function getContract() {
    if (!window.ethereum) {
      throw new Error("MetaMask not found!");
    }

    const provider = new ethers.BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();

    if (Number(network.chainId) !== 31337) {
      throw new Error("Please select Hardhat Local network!");
    }

    const signer = await provider.getSigner();

    return new ethers.Contract(
      contractAddress,
      contractABI,
      signer
    );
  }

  // Create a new committee
  async function createCommittee() {
    try {
      const name = document.getElementById("committeeName").value.trim();
      const amount = document.getElementById("contributionAmount").value;
      const members = document.getElementById("memberLimit").value;

      if (!name || !amount || !members) {
        alert("Please fill all fields!");
        return;
      }

      if (Number(amount) <= 0 || Number(members) < 2) {
        alert("Enter a valid contribution amount and at least 2 members!");
        return;
      }

      const contract = await getContract();

      const tx = await contract.createCommittee(
        name,
        ethers.parseEther(amount),
        Number(members)
      );

      alert("Transaction submitted! Please wait...");
      await tx.wait();

      alert("Committee created successfully!");

      document.getElementById("committeeName").value = "";
      document.getElementById("contributionAmount").value = "";
      document.getElementById("memberLimit").value = "";

    } catch (error) {
      console.error("Create Committee Error:", error);
      alert(error.reason || error.shortMessage || error.message || "Committee creation failed!");
    }
  }

  // Join an existing committee
  async function joinCommittee() {
    try {
      const committeeId = document.getElementById("committeeId").value;

      if (!committeeId || Number(committeeId) < 1) {
        alert("Please enter a valid Committee ID!");
        return;
      }

      const contract = await getContract();

      const tx = await contract.joinCommittee(Number(committeeId));

      alert("Joining transaction submitted! Please wait...");
      await tx.wait();

      alert("You have successfully joined the committee!");

      document.getElementById("committeeId").value = "";

    } catch (error) {
      console.error("Join Committee Error:", error);
      alert(error.reason || error.shortMessage || error.message || "Joining failed!");
    }
  }

  // Load committees belonging to connected wallet
  async function loadMyCommittees() {
    try {
      if (!walletAddress) {
        alert("Please connect your wallet first!");
        return;
      }

      const contract = await getContract();
      const total = Number(await contract.totalCommittees());
      const results = [];

      for (let id = 1; id <= total; id++) {
        const isMember = await contract.isMember(id, walletAddress);

        if (isMember) {
          const data = await contract.committees(id);
          const members = await contract.getCommitteeMembers(id);

          results.push({
            id: Number(data[0]),
            name: data[1],
            creator: data[2],
            amount: ethers.formatEther(data[3]),
            memberLimit: Number(data[4]),
            totalRounds: Number(data[5]),
            currentRound: Number(data[6]),
            isActive: data[7],
            members: Array.from(members)
          });
        }
      }

      setMyCommittees(results);

      if (results.length === 0) {
        alert("You have not joined any committees yet!");
      }

    } catch (error) {
      console.error("Load Committees Error:", error);
      alert(error.reason || error.shortMessage || error.message || "Could not load committees!");
    }
  }

  // Load on-chain transaction history for all committees
  async function loadTransactionHistory() {
    try {
      if (!walletAddress) {
        alert("Please connect your wallet first!");
        return;
      }

      const contract = await getContract();
      const provider = new ethers.BrowserProvider(window.ethereum);
      const latestBlock = await provider.getBlockNumber();

      const eventFilters = [
        contract.filters.CommitteeCreated(),
        contract.filters.MemberJoined(),
        contract.filters.ContributionMade(),
        contract.filters.PayoutDistributed(),
        contract.filters.PayoutOrderProposed(),
        contract.filters.PayoutOrderApproved(),
        contract.filters.PayoutOrderFinalized()
      ];

      let logs = [];

      for (const eventFilter of eventFilters) {
        const eventLogs = await contract.queryFilter(
          eventFilter,
          0,
          latestBlock
        );

        logs = logs.concat(eventLogs);
      }

      const history = await Promise.all(
        logs.map(async (log) => {
          const block = await provider.getBlock(log.blockNumber);
          const eventName = log.fragment.name;
          const args = log.args;
          const committeeId = Number(args.committeeId ?? args[0]);

          let description = eventName;
          let details = "";

          if (eventName === "CommitteeCreated") {
            description = "Committee Created";
            details = `Name: ${args.name} | Creator: ${args.creator}`;
          } else if (eventName === "MemberJoined") {
            description = "Member Joined";
            details = `Member: ${args.member}`;
          } else if (eventName === "ContributionMade") {
            description = "ETH Contribution";
            details = `Round ${args.round} | ${ethers.formatEther(args.amount)} ETH | Member: ${args.member}`;
          } else if (eventName === "PayoutDistributed") {
            description = "Payout Distributed";
            details = `Round ${args.round} | ${ethers.formatEther(args.amount)} ETH | Recipient: ${args.recipient}`;
          } else if (eventName === "PayoutOrderProposed") {
            description = "Payout Order Proposed";
          } else if (eventName === "PayoutOrderApproved") {
            description = "Payout Order Approved";
            details = `Approved by: ${args.member}`;
          } else if (eventName === "PayoutOrderFinalized") {
            description = "Payout Order Finalized";
          }

          return {
            id: `${log.transactionHash}-${log.index}`,
            committeeId,
            description,
            details,
            timestamp: block ? Number(block.timestamp) : 0,
            transactionHash: log.transactionHash,
            blockNumber: log.blockNumber
          };
        })
      );

      history.sort((a, b) => b.blockNumber - a.blockNumber);
      setTransactionHistory(history);

      if (history.length === 0) {
        alert("No transaction history found yet.");
      }

    } catch (error) {
      console.error("Transaction History Error:", error);
      alert(error.reason || error.shortMessage || error.message || "Could not load transaction history!");
    }
  }
// Load dynamic dashboard statistics
async function loadDashboardStats() {
  try {
    if (!walletAddress) {
      alert("Please connect your wallet first!");
      return;
    }

    const contract = await getContract();
    const provider = new ethers.BrowserProvider(window.ethereum);

    const total = Number(await contract.totalCommittees());
    const latestBlock = await provider.getBlockNumber();

    let myContributions = 0n;
    let upcomingPayout = "No upcoming payout";

    for (let id = 1; id <= total; id++) {

      const isMember = await contract.isMember(id, walletAddress);

      if (!isMember) continue;

      // Calculate this wallet's contributions
      const contributionLogs = await contract.queryFilter(
        contract.filters.ContributionMade(id),
        0,
        latestBlock
      );

      for (const log of contributionLogs) {
        if (
          log.args.member.toLowerCase() === walletAddress.toLowerCase()
        ) {
          myContributions += log.args.amount;
        }
      }

      // Find the next payout
      const committee = await contract.committees(id);
      const isFinalized = await contract.payoutOrderFinalized(id);

      if (
        committee[7] &&
        isFinalized &&
        Number(committee[6]) <= Number(committee[5])
      ) {
        const order = await contract.getPayoutOrder(id);
        const round = Number(committee[6]);
        const recipient = order[round - 1];

        const recipientName =
          recipient.toLowerCase() === walletAddress.toLowerCase()
            ? "You"
            : `${recipient.slice(0, 6)}...${recipient.slice(-4)}`;

        upcomingPayout =
          `${committee[1]} - Round ${round}: ${recipientName}`;

        break;
      }
    }

    setDashboardStats({
      totalCommittees: total,
      myContributions: ethers.formatEther(myContributions),
      upcomingPayout
    });

    alert("Dashboard updated successfully!");

  } catch (error) {
    console.error("Dashboard Error:", error);
    alert(
      error.reason ||
      error.shortMessage ||
      error.message ||
      "Could not load dashboard statistics!"
    );
  }
}
  // Make ETH contribution
  async function makeContribution() {
    try {
      const committeeId = document.getElementById("contributionCommitteeId").value;

      if (!committeeId || Number(committeeId) < 1) {
        alert("Please enter a valid Committee ID!");
        return;
      }

      if (!walletAddress) {
        alert("Please connect your wallet first!");
        return;
      }

      const contract = await getContract();
      const committee = await contract.committees(Number(committeeId));
      const contributionAmount = committee[3];

      if (contributionAmount <= 0n) {
        alert("Invalid contribution amount!");
        return;
      }

      const tx = await contract.contribute(Number(committeeId), {
        value: contributionAmount
      });

      alert("Contribution submitted! Please confirm and wait...");
      await tx.wait();

      alert(
        "Contribution successful! " +
        ethers.formatEther(contributionAmount) +
        " ETH contributed."
      );

      document.getElementById("contributionCommitteeId").value = "";

    } catch (error) {
      console.error("Contribution Error:", error);
      alert(error.reason || error.shortMessage || error.message || "Contribution failed!");
    }
  }
    // Propose payout order
  async function proposeOrder() {
    try {
      const committeeId = 1;
      const contract = await getContract();

      const members = await contract.getCommitteeMembers(committeeId);

      if (members.length !== 2) {
        alert("Committee must have all members before proposing!");
        return;
      }

      const payoutOrder = Array.from(members);

      const tx = await contract.proposePayoutOrder(
        committeeId,
        payoutOrder
      );

      alert("Payout order proposal submitted!");
      await tx.wait();

      alert("Payout order proposed successfully! Now approve it.");

    } catch (error) {
      console.error("Proposal Error:", error);
      alert(error.reason || error.shortMessage || error.message || "Proposal failed!");
    }
  }

  // Approve payout order
  async function approveOrder() {
    try {
      const contract = await getContract();

      const tx = await contract.approvePayoutOrder(1);

      alert("Approval submitted! Please wait...");
      await tx.wait();

      const finalized = await contract.payoutOrderFinalized(1);

      if (finalized) {
        alert("Payout order successfully finalized!");
      } else {
        alert("Your approval is recorded! Waiting for the other member.");
      }

    } catch (error) {
      console.error("Approval Error:", error);
      alert(error.reason || error.shortMessage || error.message || "Approval failed!");
    }
  }

  // Distribute committee payout
  async function distributePayout() {
    try {
      const committeeId = 1;
      const contract = await getContract();

      const finalized = await contract.payoutOrderFinalized(committeeId);

      if (!finalized) {
        alert("Payout order is not finalized yet!");
        return;
      }

      const tx = await contract.distributePayout(committeeId);

      alert("Payout transaction submitted! Please confirm in MetaMask...");
      await tx.wait();

      alert("Payout distributed successfully! Round 1 is complete.");

    } catch (error) {
      console.error("Payout Distribution Error:", error);
      alert(
        error.reason ||
        error.shortMessage ||
        error.message ||
        "Payout distribution failed!"
      );
    }
  }

  const menuItems = [
    "Dashboard",
    "Create Committee",
    "Join Committee",
    "My Committees",
    "Contributions",
    "Payouts",
    "Transaction History"
  ];

  return (
    <div className="app">

      <aside className="sidebar">
        <h2 className="logo">◈ CommitteeChain</h2>

        <p className="menu-label">MENU</p>

        {menuItems.map((item) => (
          <button
            key={item}
            className={`menu-item ${activeTab === item ? "active" : ""}`}
            onClick={() => setActiveTab(item)}
          >
            {item}
          </button>
        ))}

        <div className="sidebar-bottom">
          <p>Decentralized Savings</p>
          <small>Powered by Ethereum</small>
        </div>
      </aside>

      <main className="main">

        <header className="topbar">
          <div>
            <h1>{activeTab}</h1>
            <p>Manage your savings committees easily.</p>
          </div>

          <button className="wallet-btn" onClick={connectWallet}>
            {walletAddress
              ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
              : "Connect Wallet"}
          </button>
        </header>

        {/* DASHBOARD */}
        {activeTab === "Dashboard" && (
          <>
            <section className="welcome">
              <h2>Welcome to CommitteeChain</h2>
              <p>
                Save together, contribute securely and receive
                your committee payout transparently.
              </p>
            </section>
<section className="stats">
  <div className="stat-card">
    <span>Total Committees</span>
    <h2>{dashboardStats.totalCommittees}</h2>
  </div>

  <div className="stat-card">
    <span>My Contributions</span>
    <h2>{Number(dashboardStats.myContributions).toFixed(3)} ETH</h2>
  </div>

  <div className="stat-card">
    <span>Upcoming Payout</span>
    <h2>{dashboardStats.upcomingPayout}</h2>
  </div>
</section>

<button
  className="primary-btn"
  onClick={loadDashboardStats}
>
  Refresh Dashboard
</button>

            <section className="content-card">
              <h2>Quick Actions</h2>
              <p>Start managing your savings today.</p>

              <div className="actions">
                <button onClick={() => setActiveTab("Create Committee")}>
                  + Create Committee
                </button>

                <button onClick={() => setActiveTab("Join Committee")}>
                  Join a Committee
                </button>
              </div>
            </section>

            <section className="content-card">
              <h2>Recent Activity</h2>
              <p>View your on-chain committee activity.</p>

              <button
                className="primary-btn"
                onClick={loadTransactionHistory}
              >
                Load Transaction History
              </button>

              {transactionHistory.slice(0, 5).map((item) => (
                <div className="stat-card" key={item.id}>
                  <h3>{item.description}</h3>
                  <p>Committee ID: {item.committeeId}</p>
                  <p>{item.details}</p>
                  <small>
                    {new Date(item.timestamp * 1000).toLocaleString()}
                  </small>
                </div>
              ))}

              {transactionHistory.length === 0 && (
                <p className="empty">
                  Click the button to load your recent activity.
                </p>
              )}
            </section>
          </>
        )}

        {/* CREATE COMMITTEE */}
        {activeTab === "Create Committee" && (
          <section className="content-card form-card">
            <h2>Create a New Committee</h2>
            <p>Set up your savings group.</p>

            <label>Committee Name</label>
            <input
              id="committeeName"
              placeholder="e.g. Family Savings"
            />

            <label>Contribution Amount (ETH)</label>
            <input
              id="contributionAmount"
              type="number"
              step="0.001"
              placeholder="0.01"
            />

            <label>Maximum Members</label>
            <input
              id="memberLimit"
              type="number"
              min="2"
              placeholder="5"
            />

            <button className="primary-btn" onClick={createCommittee}>
              Create Committee
            </button>
          </section>
        )}

        {/* JOIN COMMITTEE */}
        {activeTab === "Join Committee" && (
          <section className="content-card form-card">
            <h2>Join a Committee</h2>
            <p>Enter the committee ID to join.</p>

            <label>Committee ID</label>
            <input
              id="committeeId"
              type="number"
              min="1"
              placeholder="Enter committee ID"
            />

            <button className="primary-btn" onClick={joinCommittee}>
              Join Committee
            </button>
          </section>
        )}

        {/* MY COMMITTEES */}
        {activeTab === "My Committees" && (
          <section className="content-card">
            <h2>My Committees</h2>
            <p>View the committees you have joined.</p>

            <button className="primary-btn" onClick={loadMyCommittees}>
              Load My Committees
            </button>

            {myCommittees.map((committee) => (
              <div className="stat-card" key={committee.id}>
                <h2>{committee.name}</h2>
                <p>Committee ID: {committee.id}</p>
                <p>Contribution: {committee.amount} ETH</p>
                <p>
                  Members: {committee.members.length} / {committee.memberLimit}
                </p>
                <p>Total Rounds: {committee.totalRounds}</p>
                <p>Current Round: {committee.currentRound}</p>
                <p>Status: {committee.isActive ? "Active" : "Inactive"}</p>
                <p>Creator: {committee.creator}</p>

                <h3>Committee Members</h3>

                {committee.members.map((member, index) => (
                  <p key={member}>
                    Member {index + 1}: {member}
                  </p>
                ))}
              </div>
            ))}
          </section>
        )}

        {/* PAYOUTS */}
        {activeTab === "Payouts" && (
          <section className="content-card form-card">
            <h2>Payout Order</h2>
            <p>Propose and approve the payout order for Committee 1.</p>

            <div className="stat-card">
              <h3>Round 1</h3>
              <p>Account #0 - Committee Creator</p>
            </div>

            <div className="stat-card">
              <h3>Round 2</h3>
              <p>Account #1 - Second Member</p>
            </div>

            <button className="primary-btn" onClick={proposeOrder}>
              Propose Payout Order
            </button>

            <button className="primary-btn" onClick={approveOrder}>
              Approve Payout Order
            </button>

            <button className="primary-btn" onClick={distributePayout}>
              Distribute Payout
            </button>
          </section>
        )}

        {/* CONTRIBUTIONS */}
        {activeTab === "Contributions" && (
          <section className="content-card form-card">
            <h2>Make a Contribution</h2>
            <p>Contribute the required ETH amount to your committee.</p>

            <label>Committee ID</label>
            <input
              id="contributionCommitteeId"
              type="number"
              min="1"
              placeholder="Enter committee ID"
            />

            <button className="primary-btn" onClick={makeContribution}>
              Contribute ETH
            </button>
          </section>
        )}

        {/* TRANSACTION HISTORY */}
        {activeTab === "Transaction History" && (
          <section className="content-card">
            <h2>Transaction History</h2>
            <p>
              On-chain records of committee creation, membership,
              contributions and payouts.
            </p>

            <button
              className="primary-btn"
              onClick={loadTransactionHistory}
            >
              Load Transaction History
            </button>

            {transactionHistory.length === 0 ? (
              <p className="empty">
                No history loaded. Click the button above.
              </p>
            ) : (
              transactionHistory.map((item) => (
                <div className="stat-card" key={item.id}>
                  <h3>{item.description}</h3>
                  <p>Committee ID: {item.committeeId}</p>

                  {item.details && <p>{item.details}</p>}

                  <p>
                    Time: {new Date(item.timestamp * 1000).toLocaleString()}
                  </p>

                  <p>Block: {item.blockNumber}</p>

                  <p>
                    Transaction: {item.transactionHash.slice(0, 10)}...
                    {item.transactionHash.slice(-8)}
                  </p>
                </div>
              ))
            )}
          </section>
        )}

      </main>
    </div>
  );
}

export default App;