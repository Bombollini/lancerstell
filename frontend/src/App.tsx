import { useState, useMemo } from "react";
import { useFreighter } from "./hooks/useFreighter";
import { motion, AnimatePresence } from "motion/react";
import { Client, networks } from "lancerstell";

// Constants
const RPC_URL = "https://soroban-testnet.stellar.org";
const NATIVE_XLM = "CB64D3G7SM2RTH6ISGGVGONL6YKMEG4QGMROBPMTV6WKOU56MBQGEXPE"; // Dummy address or native wrap

export default function App() {
  const { address, connectWallet, error: walletError, network, signTx } = useFreighter();
  const [activeTab, setActiveTab] = useState("explore");
  
  // UI States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  
  // Form States
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [bidPrice, setBidPrice] = useState("");

  // Initialize Client
  const client = useMemo(() => {
    return new Client({
      ...networks.testnet,
      rpcUrl: RPC_URL,
      allowHttp: true,
      publicKey: address || undefined,
      signTransaction: signTx, // Use hook's signTx
    });
  }, [address, signTx]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) return connectWallet();
    
    setLoading(true);
    setTxHash(null);
    
    try {
      // 1. Send transaction (simulate, sign, and send)
      const budgetBigInt = BigInt(parseFloat(budget) * 10_000_000); // 7 decimals for XLM
      
      const tx = await client.create_project({
        client: address,
        title,
        description,
        budget: budgetBigInt,
        token: NATIVE_XLM, // For this demo
      });

      const { result, response } = await tx.signAndSend();
      console.log("Project Created ID:", result);
      setTxHash(response.hash);
      
      // Cleanup
      setIsModalOpen(false);
      setTitle("");
      setDescription("");
      setBudget("");
      alert(`Success! Project ID: ${result} created.`);
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to create project");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) return connectWallet();
    if (selectedProjectId === null) return;

    setLoading(true);
    setTxHash(null);

    try {
      const priceBigInt = BigInt(parseFloat(bidPrice) * 10_000_000);
      
      const tx = await client.submit_bid({
        project_id: selectedProjectId,
        freelancer: address,
        price: priceBigInt,
      });

      const { response } = await tx.signAndSend();
      setTxHash(response.hash);
      
      setIsBidModalOpen(false);
      setBidPrice("");
      alert(`Success! Bid submitted for Project #${selectedProjectId}`);
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to submit bid");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white selection:bg-indigo-500/30 overflow-x-hidden font-sans">
      {/* Background FX */}
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/40 via-slate-950 to-slate-950" />
      <div className="fixed inset-0 -z-10 opacity-20 contrast-125" style={{ backgroundImage: "url('https://www.transparenttextures.com/patterns/stardust.png')" }} />

      {/* Navbar */}
      <nav className="fixed w-full z-40 top-0 border-b border-white/5 bg-slate-950/50 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center font-bold shadow-[0_0_20px_rgba(99,102,241,0.4)]">Ls</div>
            <h1 className="text-2xl font-bold tracking-tight">Lancerstell</h1>
          </div>

          <div>
            {!address ? (
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={connectWallet}
                className="px-6 py-2.5 rounded-full bg-white text-slate-950 font-semibold shadow-xl"
              >
                Connect Wallet
              </motion.button>
            ) : (
              <div className="flex items-center gap-4">
                <span className="text-[10px] tracking-widest uppercase opacity-40">{network}</span>
                <div className="px-5 py-2 rounded-full bg-white/5 border border-white/10 text-sm font-mono truncate max-w-[150px]">
                  {address.substring(0, 6)}...{address.substring(52)}
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="pt-36 pb-20 max-w-6xl mx-auto px-6">
        {walletError && (
          <div className="mb-8 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {walletError}
          </div>
        )}

        <div className="grid lg:grid-cols-[1fr_350px] gap-16">
          <div className="space-y-12">
            <section className="space-y-6">
              <h2 className="text-6xl font-extrabold leading-tight tracking-tighter">
                Direct. Secure. <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400">
                  Decentralized.
                </span>
              </h2>
              <p className="text-xl text-slate-400 max-w-xl leading-relaxed">
                Connect directly with top talent and clients globally. Protected by Stellar Smart Contracts.
              </p>
              
              <div className="flex gap-4 pt-4">
                <button 
                  onClick={() => setIsModalOpen(true)}
                  className="px-8 py-4 rounded-full bg-indigo-500 hover:bg-indigo-600 font-bold transition-all shadow-2xl shadow-indigo-500/20"
                >
                  Post a Project
                </button>
                <button className="px-8 py-4 rounded-full bg-white/5 border border-white/10 font-bold hover:bg-white/10 transition-colors">
                  Documentation
                </button>
              </div>
            </section>

            {/* Project List */}
            <section className="pt-8">
              <div className="flex items-center gap-8 mb-10 border-b border-white/5 pb-4">
                {["explore", "active"].map(tab => (
                  <button key={tab} 
                    onClick={() => setActiveTab(tab)}
                    className={`text-lg font-bold capitalize ${activeTab === tab ? "text-white" : "text-slate-500"}`}
                  >
                    {tab === 'explore' ? 'Global Bounties' : 'My Shipments'}
                  </button>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                {[
                  { id: 1, title: "Soroban AMM Integration", budget: "2,500 XLM", tags: ["Rust", "Defi"] },
                  { id: 2, title: "Freelance UI Overhaul", budget: "1,200 XLM", tags: ["Design", "React"] }
                ].map((p, idx) => (
                  <div key={idx} className="p-8 rounded-3xl bg-white/[0.03] border border-white/5 hover:border-indigo-500/30 transition-all group">
                    <div className="space-y-5">
                      <div className="flex gap-2">
                        {p.tags.map(t => <span key={t} className="text-[10px] uppercase tracking-widest py-1 px-2 rounded-md bg-white/5 text-slate-400">{t}</span>)}
                      </div>
                      <h3 className="text-2xl font-bold group-hover:text-indigo-400 transition-colors">{p.title}</h3>
                      <div className="flex items-center justify-between pt-4 border-t border-white/5">
                        <span className="font-mono text-xl font-bold text-white">{p.budget}</span>
                        <button 
                          onClick={() => {
                            setSelectedProjectId(p.id);
                            setIsBidModalOpen(true);
                          }}
                          className="text-sm font-bold opacity-60 hover:opacity-100 transition-opacity"
                        >
                          Bid Now &rarr;
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar / Stats */}
          <aside className="space-y-8">
            <div className="p-8 rounded-3xl bg-gradient-to-br from-indigo-500/10 to-transparent border border-indigo-500/20">
              <h4 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-6">Market Stats</h4>
              <div className="space-y-6">
                <div>
                  <div className="text-3xl font-bold">$124.5k</div>
                  <div className="text-xs text-slate-500 mt-1 uppercase">Total Volume Locked</div>
                </div>
                <div>
                  <div className="text-3xl font-bold">1.2s</div>
                  <div className="text-xs text-slate-500 mt-1 uppercase">Avg Settlement Time</div>
                </div>
              </div>
            </div>
            
            {txHash && (
              <div className="p-4 rounded-xl bg-green-500/5 border border-green-500/20">
                <div className="text-[10px] text-green-400 uppercase font-bold mb-2">TX Success</div>
                <a href={`https://stellar.expert/explorer/testnet/tx/${txHash}`} target="_blank" className="text-xs text-slate-400 break-all underline">
                  {txHash}
                </a>
              </div>
            )}
          </aside>
        </div>
      </main>

      {/* Modal - Post Project */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" 
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg p-10 rounded-[40px] bg-slate-900 border border-white/10 shadow-3xl"
            >
              <h3 className="text-3xl font-extrabold mb-8 italic">New Bounty</h3>
              <form onSubmit={handleCreateProject} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest opacity-40">Project Title</label>
                  <input required value={title} onChange={e => setTitle(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest opacity-40">Description</label>
                  <textarea required rows={4} value={description} onChange={e => setDescription(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-3xl px-6 py-4 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest opacity-40">Budget (XLM)</label>
                  <input required type="number" step="0.0000001" value={budget} onChange={e => setBudget(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:border-indigo-500 transition-colors"
                    placeholder="e.g. 500"
                  />
                </div>
                
                <div className="pt-6">
                  <button 
                    disabled={loading}
                    className="w-full py-5 rounded-full bg-indigo-500 hover:bg-indigo-600 font-extrabold text-lg transition-all shadow-xl disabled:opacity-50"
                  >
                    {loading ? "Deploying & Signing..." : "Publish Job"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal - Submit Bid */}
      <AnimatePresence>
        {isBidModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsBidModalOpen(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" 
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm p-10 rounded-[40px] bg-slate-900 border border-white/10 shadow-3xl"
            >
              <h3 className="text-3xl font-extrabold mb-8 italic">Submit Bid</h3>
              <p className="text-slate-400 text-sm mb-6">Offering services for Project #{selectedProjectId}</p>
              <form onSubmit={handleSubmitBid} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest opacity-40">Your Price (XLM)</label>
                  <input required type="number" step="0.0000001" value={bidPrice} onChange={e => setBidPrice(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:border-indigo-500 transition-colors"
                    placeholder="e.g. 450"
                  />
                </div>
                
                <div className="pt-6">
                  <button 
                    disabled={loading}
                    className="w-full py-5 rounded-full bg-purple-500 hover:bg-purple-600 font-extrabold text-lg transition-all shadow-xl disabled:opacity-50"
                  >
                    {loading ? "Signing..." : "Send Proposal"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
