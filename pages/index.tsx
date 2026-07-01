import { useEffect, useRef, useState } from "react";

const CIRCLE_APP_ID = "e4ba4a5d-8d67-5536-86d2-345164da0006";

export default function Home() {
  const sdkRef = useRef<any>(null);
  const [step, setStep] = useState<"idle" | "loading" | "ready" | "done" | "error">("idle");
  const [userToken, setUserToken] = useState("");
  const [encryptionKey, setEncryptionKey] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [log, setLog] = useState<string[]>([]);

  const addLog = (msg: string) => setLog(prev => [...prev, `${new Date().toLocaleTimeString()} — ${msg}`]);

  useEffect(() => {
    import("@circle-fin/w3s-pw-web-sdk").then(({ W3SSdk }) => {
      const sdk = new W3SSdk({ appSettings: { appId: CIRCLE_APP_ID } });
      sdkRef.current = sdk;
      const deviceId = sdk.getDeviceId();
      addLog("Device ID: " + deviceId);
      addLog("Circle Web SDK initialized");
      setStep("ready");
    });
  }, []);

  async function handleSetup() {
    if (!userToken || !encryptionKey || !challengeId) {
      addLog("ERROR: Fill in all fields");
      return;
    }
    setStep("loading");
    addLog("Executing challenge...");
    const sdk = sdkRef.current;
    sdk.setAuthentication({ userToken, encryptionKey });
    sdk.execute(challengeId, (err: any, result: any) => {
      if (err) {
        addLog(`ERROR: ${err.message}`);
        setStep("error");
        return;
      }
      addLog(`Challenge complete! Type: ${result?.type}`);
      if (result?.data?.wallets?.length > 0) {
        setWalletAddress(result.data.wallets[0].address);
        addLog(`Wallet created: ${result.data.wallets[0].address}`);
      }
      setStep("done");
    });
  }

  return (
    <main className="min-h-screen bg-gray-950 text-white p-8 font-mono">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-2 text-blue-400">Arc Agent Wallet</h1>
        <p className="text-gray-400 text-sm mb-8">PIN Korumalı User Controlled Wallet Kurulumu</p>

        <div className="space-y-4 mb-8">
          <div>
            <label className="text-xs text-gray-400 block mb-1">User Token</label>
            <input
              className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              value={userToken}
              onChange={e => setUserToken(e.target.value)}
              placeholder="eyJhbGci..."
            />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Encryption Key</label>
            <input
              className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              value={encryptionKey}
              onChange={e => setEncryptionKey(e.target.value)}
              placeholder="Psv556Q1..."
            />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Challenge ID</label>
            <input
              className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              value={challengeId}
              onChange={e => setChallengeId(e.target.value)}
              placeholder="815ff067-..."
            />
          </div>
        </div>

        <button
          onClick={handleSetup}
          disabled={step === "loading"}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition mb-8"
        >
          {step === "loading" ? "Processing..." : "Set PIN & Create Wallet"}
        </button>

        {walletAddress && (
          <div className="bg-green-900/30 border border-green-700 rounded-lg p-4 mb-6">
            <p className="text-xs text-green-400 font-semibold mb-1">✅ Wallet Created!</p>
            <p className="text-xs text-white break-all">{walletAddress}</p>
          </div>
        )}

        <div className="bg-gray-900 rounded-lg p-4 h-48 overflow-y-auto">
          <p className="text-xs text-gray-500 mb-2">Logs</p>
          {log.map((l, i) => (
            <p key={i} className="text-xs text-gray-300">{l}</p>
          ))}
        </div>

        <div className="mt-6 p-4 bg-gray-900 rounded-lg">
          <p className="text-xs text-gray-500 mb-2">App Info</p>
          <p className="text-xs text-gray-400">App ID: {CIRCLE_APP_ID}</p>
          <p className="text-xs text-gray-400">SDK Status: <span className={step === "ready" || step === "done" ? "text-green-400" : "text-yellow-400"}>{step}</span></p>
        </div>
      </div>
    </main>
  );
}
