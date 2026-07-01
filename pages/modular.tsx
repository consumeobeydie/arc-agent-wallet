import { useEffect, useState } from "react";
import Link from "next/link";

const CLIENT_KEY = process.env.NEXT_PUBLIC_CIRCLE_CLIENT_KEY!;
const CLIENT_URL = process.env.NEXT_PUBLIC_CIRCLE_CLIENT_URL!;

export default function ModularWallet() {
  const [status, setStatus] = useState("idle");
  const [walletAddress, setWalletAddress] = useState("");
  const [log, setLog] = useState<string[]>([]);

  const addLog = (msg: string) => setLog(prev => [...prev, `${new Date().toLocaleTimeString()} — ${msg}`]);

  async function createModularWallet() {
    setStatus("loading");
    addLog("Initializing Modular Wallet...");

    try {
      const { toModularTransport, toCircleSmartAccount } = await import("@circle-fin/modular-wallets-core");
      const { createPublicClient } = await import("viem");
      const { createBundlerClient } = await import("viem/account-abstraction");

      addLog("Creating modular transport...");
      const transport = toModularTransport(`${CLIENT_URL}/arcTestnet`, CLIENT_KEY);

      const arcTestnet = {
        id: 5042002,
        name: "Arc Testnet",
        nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
        rpcUrls: { default: { http: ["https://rpc.testnet.arc.network"] } },
        testnet: true,
      };

      addLog("Creating public client...");
      const publicClient = createPublicClient({ chain: arcTestnet as any, transport });

      addLog("Creating smart account...");
      const { privateKeyToAccount } = await import("viem/accounts");
      const owner = privateKeyToAccount("0x76bb4e4b7c8de4947fe0b5e9b91c975a3bccdc537bfd8a9748aac02c2cdc0b71");
      const account = await toCircleSmartAccount({ client: publicClient, owner });
      const address = account.address;
      setWalletAddress(address);
      addLog(`✅ Modular Wallet created: ${address}`);
      setStatus("done");
    } catch (e: any) {
      addLog(`❌ Error: ${e.message}`);
      setStatus("error");
    }
  }

  return (
    <main className="min-h-screen bg-gray-950 text-white p-8 font-mono">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/" className="text-gray-400 text-sm hover:text-white">← Back</Link>
          <h1 className="text-2xl font-bold text-purple-400">Arc Modular Wallet</h1>
        </div>
        <p className="text-gray-400 text-sm mb-8">ERC-4337 Smart Contract Account on Arc Testnet</p>

        <button
          onClick={createModularWallet}
          disabled={status === "loading"}
          className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition mb-8"
        >
          {status === "loading" ? "Creating..." : "Create Modular Wallet"}
        </button>

        {walletAddress && (
          <div className="bg-purple-900/30 border border-purple-700 rounded-lg p-4 mb-6">
            <p className="text-xs text-purple-400 font-semibold mb-1">✅ Smart Wallet Address</p>
            <p className="text-xs text-white break-all">{walletAddress}</p>
            <a href={`https://testnet.arcscan.app/address/${walletAddress}`} target="_blank" rel="noopener noreferrer" className="text-xs text-purple-400 mt-1 block">View on Explorer</a>
          </div>
        )}

        <div className="bg-gray-900 rounded-lg p-4 h-48 overflow-y-auto">
          <p className="text-xs text-gray-500 mb-2">Logs</p>
          {log.map((l, i) => <p key={i} className="text-xs text-gray-300">{l}</p>)}
        </div>

        <div className="mt-6 p-4 bg-gray-900 rounded-lg">
          <p className="text-xs text-gray-500 mb-2">Config</p>
          <p className="text-xs text-gray-400">Client URL: {CLIENT_URL}</p>
          <p className="text-xs text-gray-400">Chain: Arc Testnet (5042002)</p>
        </div>
      </div>
    </main>
  );
}
