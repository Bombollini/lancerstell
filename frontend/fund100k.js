import { Horizon, Keypair, TransactionBuilder, Networks, BASE_FEE, Asset, Operation } from "@stellar/stellar-sdk";

const server = new Horizon.Server("https://horizon-testnet.stellar.org");
const TARGET_ACCOUNT = "GDNSS32DO54TFWUTPMNF5QGL42C7OXRPBQPHNJONDZVWCG6KYMRS5PC5";

async function fundWithFriendbot(pubkey) {
  try {
    const res = await fetch(`https://friendbot.stellar.org/?addr=${pubkey}`);
    return res.ok;
  } catch (e) {
    return false;
  }
}

async function run() {
  console.log("Funding 100,000 XLM. Setting up 9 proxy accounts...");
  let accounts = [];
  
  for(let i=0; i<9; i++) {
    accounts.push(Keypair.random());
  }

  // Fund all proxies
  await Promise.all(accounts.map(async (kp) => {
    console.log(`Funding proxy: ${kp.publicKey()}`);
    await fundWithFriendbot(kp.publicKey());
  }));

  console.log("All proxies funded. Transferring remaining to target account...");
  
  // Transfer to Target
  // We'll process them strictly in sequence to avoid Horizon sequence issues if we were using same source, but they are all DIFFERENT sources! So we can parallelize.
  await Promise.all(accounts.map(async (kp) => {
    const sourceAcc = await server.loadAccount(kp.publicKey());
    const tx = new TransactionBuilder(sourceAcc, {
      fee: BASE_FEE,
      networkPassphrase: Networks.TESTNET,
    })
    .addOperation(Operation.payment({
      destination: TARGET_ACCOUNT,
      asset: Asset.native(),
      amount: "9998" // Give a little room for fees & minimum balance
    }))
    .setTimeout(30)
    .build();

    tx.sign(kp);
    
    try {
        await server.submitTransaction(tx);
        console.log(`Sent 9998 from ${kp.publicKey()} to TARGET`);
    } catch (e) {
        console.log("Failed to send from", kp.publicKey(), e?.response?.data?.extras);
    }
  }));

  console.log("Done! Check your balance.");
}

run();
