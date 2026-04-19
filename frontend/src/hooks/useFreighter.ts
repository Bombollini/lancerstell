import { useState, useEffect, useCallback } from 'react';
import { isConnected, requestAccess, getAddress, getNetworkDetails, signTransaction } from '@stellar/freighter-api';

export function useFreighter() {
  const [address, setAddress] = useState<string | null>(null);
  const [hasFreighter, setHasFreighter] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [network, setNetwork] = useState<string>("TESTNET");

  useEffect(() => {
    async function checkFreighter() {
      try {
        const connected = await isConnected();
        setHasFreighter(connected);
        
        if (connected) {
            const { address: pubKey } = await getAddress();
            const networkInfo = await getNetworkDetails();
            if (pubKey) setAddress(pubKey);
            if (networkInfo) setNetwork(networkInfo.network);
        }
      } catch (err) {
        console.error("Error checking Freighter", err);
      }
    }
    checkFreighter();
  }, []);

  const connectWallet = useCallback(async () => {
    setError(null);
    try {
      if (!hasFreighter) {
        setError("Freighter wallet is not installed");
        return;
      }
      const access = await requestAccess();
      if (access) {
        const { address: pubKey } = await getAddress();
        setAddress(pubKey);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to connect wallet");
    }
  }, [hasFreighter]);

  const signTx = useCallback(async (xdr: string, opts?: any) => {
    try {
      const res = await signTransaction(xdr, {
        networkPassphrase: opts?.networkPassphrase || "Test SDF Network ; September 2015",
      });
      return res;
    } catch (err: any) {
      throw new Error(err?.message || "User cancelled signing");
    }
  }, []);

  return { address, hasFreighter, connectWallet, error, network, signTx };
}
