import { useState } from "react";
import Link from "next/link";

const CLIENT_KEY = process.env.NEXT_PUBLIC_CIRCLE_CLIENT_KEY!;
const CLIENT_URL = process.env.NEXT_PUBLIC_CIRCLE_CLIENT_URL!;

const arcTestnet = {
  id: 5042002,
  name: "Arc Testnet",
  nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.testnet.arc.network"] } },
  testnet: true,
};

export default function ModularWallet() {
  const [status, setStatus] = useState("idle");
  const [walletAddress, setWalletAddress] = useState("");
  const [credential, setCredential] = useState<any>(null);
  const [username, setUsername] = useState("arc-agent-" + Date.now());
  const [log, setLog] = useState<string[]>([]);

  const addLog = (msg: string) => setLog(prev => [...prev, `${new Date().toLocaleTimeString()} — ${msg}`]);

  async function registerPasskey() {
    setStatus("loading");
    addLog("Registering Passkey...");
    try {
      const { toModularTransport, toCircleSmartAccount } = await import("@circle-fin/modular-wallets-core");
      const { createPublicClient } = await import("viem");
      const { toWebAuthnAccount, createWebAuthnCredential } = await import("viem/account-abstraction");
      const transport = toModularTransport(`${CLIENT_URL}/arcTestnet`, CLIENT_KEY);
      const publicClient = createPublicClient({ chain: arcTestnet as any, transport });
      addLog("Creating WebAuthn credential...");
      const cred = await createWebAuthnCredential({ name: username });
      setCredential(cred);
      addLog(`Passkey registered: ${cred.id.slice(0, 20)}...`);
      addLog("Creating smart account...");
      const owner = toWebAuthnAccount({ credential: cred });
      const account = await toCircleSmartAccount({ client: publicClient, owner, name: username });
      setWalletAddress(account.address);
      addLog(`Smart Account: ${account.address}`);
      setStatus("ready");
    } catch (e: any) {
      addLog(`Error: ${e.message}`);
      setStatus("error");
    }
  }

  async function sendUserOp() {
    if (!credential) { addLog("Register passkey first!"); return; }
    setStatus("loading");
    addLog("Sending UserOperation...");
    try {
      const { toModularTransport, toCircleSmartAccount } = await import("@circle-fin/modular-wallets-core");
      const { createPublicClient } = await import("viem");
      const { toWebAuthnAccount, createBundlerClient } = await import("viem/account-abstraction");
      const transport = toModularTransport(`${CLIENT_URL}/arcTestnet`, CLIENT_KEY);
      const publicClient = createPublicClient({ chain: arcTestnet as any, transport });
      const owner = toWebAuthnAccount({ credential });
      const account = await toCircleSmartAccount({ client: publicClient, owner, name: username });
      const bundlerClient = createBundlerClient({ account, client: publicClient, transport, paymaster: true });
      addLog("Sending UserOp to EventLogger...");
      const hash = await bundlerClient.sendUserOperation({
        calls: [{ to: "0x9C50765e591663ED541B2fB863626f39fC6C12e0" as `0x${string}`, data: "0x" as `0x${string}`, value: 0n }],
        callGasLimit: 200000n,
        verificationGasLimit: 1700000n,
        preVerificationGas: 100000n,
        maxFeePerGas: 56496072396n,
        maxPriorityFeePerGas: 8496072396n,
      });
      addLog(`UserOp Hash: ${hash}`);
      const receipt = await bundlerClient.waitForUserOperationReceipt({ hash });
      addLog(`TX Hash: ${receipt.receipt.transactionHash}`);
      setStatus("done");
    } catch (e: any) {
      addLog(`UserOp Error: ${e.message}`);
      setStatus("error");
    }
  }

  return (
    <main className="min-h-screen bg-gray-950 text-white p-8 font-mono">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/" className="text-gray-400 text-sm hover:text-white">Back</Link>
          <h1 className="text-2xl font-bold text-purple-400">Arc Modular Wallet</h1>
        </div>
        <p className="text-gray-400 text-sm mb-6">ERC-4337 Smart Account with Passkey on Arc Testnet</p>
        <div className="mb-4">
          <label className="text-xs text-gray-400 block mb-1">Username</label>
          <input className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-xs text-white" value={username} onChange={e => setUsername(e.target.value)} />
        </div>
        <div className="flex gap-3 mb-8">
          <button onClick={registerPasskey} disabled={status === "loading"} className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition">
            {credential ? "Re-register Passkey" : "Register Passkey"}
          </button>
          <button onClick={sendUserOp} disabled={status === "loading" || !credential} className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition">
            Send UserOperation
          </button>
        </div>
        {walletAddress && (
          <div className="bg-purple-900/30 border border-purple-700 rounded-lg p-4 mb-6">
            <p className="text-xs text-purple-400 font-semibold mb-1">Smart Wallet Address</p>
            <p className="text-xs text-white break-all">{walletAddress}</p>
            <a href={`https://testnet.arcscan.app/address/${walletAddress}`} target="_blank" rel="noopener noreferrer" className="text-xs text-purple-400 mt-1 block">View on Explorer</a>
          </div>
        )}
        <div className="bg-gray-900 rounded-lg p-4 h-56 overflow-y-auto mb-4">
          <p className="text-xs text-gray-500 mb-2">Logs</p>
          {log.map((l, i) => <p key={i} className="text-xs text-gray-300">{l}</p>)}
        </div>
        <div className="p-4 bg-gray-900 rounded-lg">
          <p className="text-xs text-gray-500 mb-2">Config</p>
          <p className="text-xs text-gray-400">Chain: Arc Testnet (5042002)</p>
          <p className="text-xs text-gray-400">Passkey: {credential ? "Registered" : "Not registered"}</p>
          <p className="text-xs text-gray-400">Status: {status}</p>
        </div>
      </div>
    </main>
  );
}
