import { toModularTransport, toCircleSmartAccount } from "@circle-fin/modular-wallets-core";
import { createPublicClient } from "viem";
import { createBundlerClient } from "viem/account-abstraction";
import { privateKeyToAccount } from "viem/accounts";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const CLIENT_KEY = process.env.NEXT_PUBLIC_CIRCLE_CLIENT_KEY;
const CLIENT_URL = process.env.NEXT_PUBLIC_CIRCLE_CLIENT_URL;

const arcTestnet = {
  id: 5042002,
  name: "Arc Testnet",
  nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.testnet.arc.network"] } },
  testnet: true,
};

async function main() {
  console.log("🚀 Sending UserOperation on Arc Testnet...");
  const transport = toModularTransport(`${CLIENT_URL}/arcTestnet`, CLIENT_KEY);
  const publicClient = createPublicClient({ chain: arcTestnet, transport });
  const owner = privateKeyToAccount("0x76bb4e4b7c8de4947fe0b5e9b91c975a3bccdc537bfd8a9748aac02c2cdc0b71");
  const account = await toCircleSmartAccount({ client: publicClient, owner });
  console.log(`Smart Account: ${account.address}`);
  const bundlerClient = createBundlerClient({ account, client: publicClient, transport });
  console.log("Sending UserOp...");
  const hash = await bundlerClient.sendUserOperation({
    calls: [{ to: "0x9C50765e591663ED541B2fB863626f39fC6C12e0", data: "0x", value: 0n }],
  });
  console.log(`✅ UserOp Hash: ${hash}`);
  const receipt = await bundlerClient.waitForUserOperationReceipt({ hash });
  console.log(`✅ TX Hash: ${receipt.receipt.transactionHash}`);
}

main().catch(console.error);
