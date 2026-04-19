import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useFreighter } from "./hooks/useFreighter";
import { motion, AnimatePresence } from "motion/react";
import { Client, networks } from "lancerstell";
import WorkTimer from "./components/WorkTimer";
import DocsModal from "./components/DocsModal";

// Constants
const RPC_URL = "https://soroban-testnet.stellar.org";
const NATIVE_XLM = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"; // Official Stellar Testnet XLM Contract

export default function App() {
  const { address, connectWallet, error: walletError, network, signTx } = useFreighter();
  const [activeTab, setActiveTab] = useState("explore");
  
  // UI States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);
  const [isDocsOpen, setIsDocsOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  
  // Form States
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [bidPrice, setBidPrice] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  
  // Tracking
  const [logHours, setLogHours] = useState("");
  const [approveHours, setApproveHours] = useState("");

  // Accept Bid
  const [acceptFreelancer, setAcceptFreelancer] = useState("");

  // On-chain projects
  const [projects, setProjects] = useState<any[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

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

  // Fetch all projects from on-chain
  const fetchProjects = useCallback(async () => {
    setLoadingProjects(true);
    try {
      const countTx = await client.get_project_count();
      const count = countTx.result;
      const fetched: any[] = [];
      for (let i = 1; i <= count; i++) {
        try {
          const projTx = await client.get_project({ project_id: i });
          const p = projTx.result;

          // Fetch bidders for this project
          let bidders: any[] = [];
          try {
            const biddersTx = await client.get_bidders({ project_id: i });
            const bidderAddresses = biddersTx.result;
            for (const addr of bidderAddresses) {
              try {
                const bidTx = await client.get_bid({ project_id: i, freelancer: addr.toString() });
                const b = bidTx.result;
                bidders.push({
                  freelancer: addr.toString(),
                  price: b.price,
                  hourly_rate: b.hourly_rate,
                });
              } catch { /* skip */ }
            }
          } catch { /* no bids yet */ }

          fetched.push({
            id: i,
            title: p.title.toString(),
            description: p.description.toString(),
            budget: p.budget,
            state: p.state,
            client: p.client.toString(),
            hourly_rate: p.hourly_rate,
            total_hours_logged: p.total_hours_logged,
            total_hours_approved: p.total_hours_approved,
            selected_freelancer: p.selected_freelancer,
            bidders,
          });
        } catch { /* skip if project not found */ }
      }
      setProjects(fetched);
    } catch (err) {
      console.error("Failed to fetch projects", err);
    } finally {
      setLoadingProjects(false);
    }
  }, [client]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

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

      const sentTx = await tx.signAndSend();
      console.log("Project Created ID:", sentTx.result);
      setTxHash(sentTx.sendTransactionResponse?.hash || "unknown");
      
      // Cleanup
      setIsModalOpen(false);
      setTitle("");
      setDescription("");
      setBudget("");
      alert(`Success! Project ID: ${sentTx.result} created.`);
      fetchProjects(); // Refresh list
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
      const hourlyRateBigInt = BigInt(parseFloat(hourlyRate) * 10_000_000);
      
      const tx = await client.submit_bid({
        project_id: selectedProjectId,
        freelancer: address,
        price: priceBigInt,
        hourly_rate: hourlyRateBigInt,
      });

      const sentTx = await tx.signAndSend();
      setTxHash(sentTx.sendTransactionResponse?.hash || "unknown");
      
      setIsBidModalOpen(false);
      setBidPrice("");
      setHourlyRate("");
      alert(`Success! Bid submitted for Project #${selectedProjectId}`);
      fetchProjects();
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to submit bid");
    } finally {
      setLoading(false);
    }
  };

  const handleLogHoursAction = async (pid: number, hoursToLog?: number) => {
    if (!address) return connectWallet();
    const hours = hoursToLog || parseInt(logHours);
    if (!hours || hours <= 0) return alert("Invalid hours");
    setLoading(true); setTxHash(null);
    try {
      const tx = await client.log_hours({ project_id: pid, freelancer: address, hours });
      const sentTx = await tx.signAndSend();
      setTxHash(sentTx.sendTransactionResponse?.hash || "unknown");
      alert(`Successfully logged ${hours} hour(s)!`);
    } catch (e: any) { alert(e.message); }
    finally { setLoading(false); }
  };

  const handleApproveHoursAction = async (pid: number) => {
    if (!address) return connectWallet();
    setLoading(true); setTxHash(null);
    try {
      const tx = await client.approve_and_pay_hours({ project_id: pid, client: address, hours: parseInt(approveHours) });
      const sentTx = await tx.signAndSend();
      setTxHash(sentTx.sendTransactionResponse?.hash || "unknown");
      alert("Successfully approved and paid!");
    } catch (e: any) { alert(e.message); }
    finally { setLoading(false); fetchProjects(); }
  };

  const handleAcceptBid = async (pid: number, freelancerAddr?: string) => {
    if (!address) return connectWallet();
    const fl = freelancerAddr || acceptFreelancer.trim();
    if (!fl) return alert("Enter freelancer address");
    setLoading(true); setTxHash(null);
    try {
      const tx = await client.accept_bid({ project_id: pid, client: address, freelancer: fl });
      const sentTx = await tx.signAndSend();
      setTxHash(sentTx.sendTransactionResponse?.hash || "unknown");
      setAcceptFreelancer("");
      alert("Bid accepted! Funds moved to escrow. Project is now In Progress.");
      fetchProjects();
    } catch (e: any) { alert(e.message); }
    finally { setLoading(false); }
  };

  const handleMarkCompleted = async (pid: number) => {
    if (!address) return connectWallet();
    setLoading(true); setTxHash(null);
    try {
      const tx = await client.mark_completed({ project_id: pid, client: address });
      const sentTx = await tx.signAndSend();
      setTxHash(sentTx.sendTransactionResponse?.hash || "unknown");
      alert("Project marked as completed! Remaining funds settled.");
      fetchProjects();
    } catch (e: any) { alert(e.message); }
    finally { setLoading(false); }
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
                <button 
                  onClick={() => setIsDocsOpen(true)}
                  className="px-8 py-4 rounded-full bg-white/5 border border-white/10 font-bold hover:bg-white/10 transition-colors"
                >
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

              {loadingProjects ? (
                <div className="text-center py-12 text-slate-500">Loading bounties from blockchain...</div>
              ) : (() => {
                // Filter based on tab
                const displayProjects = activeTab === 'explore'
                  ? projects
                  : projects.filter(p => {
                      if (!address) return false;
                      const isOwner = p.client === address;
                      const isFreelancer = p.selected_freelancer && p.selected_freelancer === address;
                      return isOwner || isFreelancer;
                    });

                if (displayProjects.length === 0) {
                  return (
                    <div className="text-center py-12 text-slate-500">
                      <p className="text-lg">{activeTab === 'explore' ? 'No bounties yet.' : 'No active projects.'}</p>
                      <p className="text-sm mt-2">
                        {activeTab === 'explore'
                          ? 'Be the first \u2014 click "Post a Project" above!'
                          : 'Post a bounty or bid on one to get started.'}
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="grid sm:grid-cols-2 gap-6">
                    {displayProjects.map((p) => {
                      const budgetXlm = (Number(p.budget) / 10_000_000).toFixed(2);
                      const stateLabels = ['Open', 'In Progress', 'Completed', 'Canceled'];
                      const stateColors = ['bg-emerald-500/20 text-emerald-400', 'bg-amber-500/20 text-amber-400', 'bg-blue-500/20 text-blue-400', 'bg-red-500/20 text-red-400'];
                      const stateIdx = typeof p.state === 'number' ? p.state : 0;
                      const isOwner = address && p.client === address;
                      const isFreelancer = address && p.selected_freelancer === address;
                      const hourlyRateXlm = (Number(p.hourly_rate) / 10_000_000).toFixed(2);
                      const totalPaid = ((p.total_hours_approved) * Number(p.hourly_rate) / 10_000_000).toFixed(2);

                      return (
                        <div key={p.id} className="p-8 rounded-3xl bg-white/[0.03] border border-white/5 hover:border-indigo-500/30 transition-all group">
                          <div className="space-y-5">
                            {/* Badges */}
                            <div className="flex flex-wrap gap-2 items-center">
                              <span className={`text-[10px] uppercase tracking-widest py-1 px-2 rounded-md ${stateColors[stateIdx]}`}>{stateLabels[stateIdx]}</span>
                              <span className="text-[10px] uppercase tracking-widest py-1 px-2 rounded-md bg-white/5 text-slate-400">#{p.id}</span>
                              {isOwner && <span className="text-[10px] uppercase tracking-widest py-1 px-2 rounded-md bg-indigo-500/20 text-indigo-400">Client (You)</span>}
                              {isFreelancer && <span className="text-[10px] uppercase tracking-widest py-1 px-2 rounded-md bg-purple-500/20 text-purple-400">Freelancer (You)</span>}
                              {Number(p.hourly_rate) > 0
                                ? <span className="text-[10px] uppercase tracking-widest py-1 px-2 rounded-md bg-cyan-500/20 text-cyan-400">Hourly</span>
                                : <span className="text-[10px] uppercase tracking-widest py-1 px-2 rounded-md bg-white/5 text-slate-400">Fixed Price</span>
                              }
                            </div>

                            <h3 className="text-2xl font-bold group-hover:text-indigo-400 transition-colors">{p.title}</h3>
                            <p className="text-sm text-slate-400 line-clamp-2">{p.description}</p>

                            {/* === EXPLORE TAB === */}
                            {activeTab === 'explore' ? (
                              <div className="flex items-center justify-between pt-4 border-t border-white/5">
                                <span className="font-mono text-xl font-bold text-white">{budgetXlm} XLM</span>
                                {stateIdx === 0 && (
                                  <button
                                    onClick={() => { setSelectedProjectId(p.id); setIsBidModalOpen(true); }}
                                    className="text-sm font-bold opacity-60 hover:opacity-100 transition-opacity"
                                  >
                                    Bid Now &rarr;
                                  </button>
                                )}
                              </div>
                            ) : (
                              /* === MY SHIPMENTS TAB === */
                              <div className="space-y-4 pt-4 border-t border-white/5">
                                {/* Tracking Stats */}
                                {Number(p.hourly_rate) > 0 && stateIdx >= 1 && (
                                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
                                    <div className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">Tracking Dashboard</div>
                                    <div className="grid grid-cols-2 gap-3">
                                      <div>
                                        <div className="text-2xl font-bold text-white">{p.total_hours_logged}h</div>
                                        <div className="text-[10px] uppercase text-slate-500">Hours Logged</div>
                                      </div>
                                      <div>
                                        <div className="text-2xl font-bold text-emerald-400">{p.total_hours_approved}h</div>
                                        <div className="text-[10px] uppercase text-slate-500">Hours Approved</div>
                                      </div>
                                      <div>
                                        <div className="text-lg font-bold text-white">{hourlyRateXlm} XLM</div>
                                        <div className="text-[10px] uppercase text-slate-500">Rate / Hour</div>
                                      </div>
                                      <div>
                                        <div className="text-lg font-bold text-emerald-400">{totalPaid} XLM</div>
                                        <div className="text-[10px] uppercase text-slate-500">Total Paid</div>
                                      </div>
                                    </div>
                                    {/* Progress bar */}
                                    <div className="mt-2">
                                      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                                        <div
                                          className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all"
                                          style={{ width: `${p.total_hours_logged > 0 ? (p.total_hours_approved / p.total_hours_logged * 100) : 0}%` }}
                                        />
                                      </div>
                                      <div className="text-[10px] text-slate-500 mt-1">Approved: {p.total_hours_logged > 0 ? Math.round(p.total_hours_approved / p.total_hours_logged * 100) : 0}%</div>
                                    </div>
                                  </div>
                                )}

                                {/* OPEN: Client can accept bids */}
                                {stateIdx === 0 && isOwner && (
                                  <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-3">
                                    <div className="text-xs font-bold text-amber-400 uppercase">Incoming Bids</div>
                                    {(!p.bidders || p.bidders.length === 0) ? (
                                      <p className="text-xs text-slate-400">No bids yet. Share your bounty to attract freelancers!</p>
                                    ) : (
                                      <div className="space-y-2">
                                        {p.bidders.map((bid: any, idx: number) => (
                                          <div key={idx} className="flex items-center justify-between p-3 bg-white/[0.03] border border-white/5 rounded-lg">
                                            <div className="space-y-1 min-w-0 flex-1">
                                              <div className="font-mono text-xs text-slate-300 truncate">{bid.freelancer}</div>
                                              <div className="flex gap-3 text-[10px] text-slate-500">
                                                <span>Price: {(Number(bid.price) / 10_000_000).toFixed(2)} XLM</span>
                                                <span>Rate: {(Number(bid.hourly_rate) / 10_000_000).toFixed(2)} XLM/hr</span>
                                              </div>
                                            </div>
                                            <button
                                              onClick={() => handleAcceptBid(p.id, bid.freelancer)}
                                              disabled={loading}
                                              className="ml-3 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-sm font-bold rounded-lg transition-colors disabled:opacity-50 shrink-0"
                                            >
                                              Accept
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* OPEN: Show bids on explore too (non-owner view) */}
                                {stateIdx === 0 && !isOwner && p.bidders && p.bidders.length > 0 && (
                                  <div className="text-xs text-slate-500">{p.bidders.length} bid(s) submitted</div>
                                )}

                                {/* IN PROGRESS: Freelancer logs hours */}
                                {stateIdx === 1 && isFreelancer && (
                                  <WorkTimer
                                    projectId={p.id}
                                    loading={loading}
                                    onSubmitHours={(pid, hours, _proofImages) => {
                                      handleLogHoursAction(pid, hours);
                                    }}
                                  />
                                )}

                                {/* IN PROGRESS: Client approves hours + can mark complete */}
                                {stateIdx === 1 && isOwner && (
                                  <>
                                    <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-3">
                                      <div className="text-xs font-bold text-emerald-400 uppercase">Approve & Pay Hours</div>
                                      <p className="text-xs text-slate-400">
                                        {p.total_hours_logged - p.total_hours_approved > 0
                                          ? `${p.total_hours_logged - p.total_hours_approved} hours pending your approval.`
                                          : 'No pending hours to approve.'}
                                      </p>
                                      {p.total_hours_logged - p.total_hours_approved > 0 && (
                                        <div className="flex gap-2">
                                          <input
                                            type="number" min="1"
                                            max={p.total_hours_logged - p.total_hours_approved}
                                            placeholder="Hours"
                                            value={approveHours} onChange={e => setApproveHours(e.target.value)}
                                            className="w-24 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm"
                                          />
                                          <button
                                            onClick={() => handleApproveHoursAction(p.id)}
                                            disabled={loading}
                                            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-sm font-bold rounded-lg transition-colors disabled:opacity-50"
                                          >
                                            Approve & Pay
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                    <button
                                      onClick={() => handleMarkCompleted(p.id)}
                                      disabled={loading}
                                      className="w-full py-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-bold hover:bg-blue-500/20 transition-colors disabled:opacity-50"
                                    >
                                      Mark as Completed & Settle
                                    </button>
                                  </>
                                )}

                                {/* COMPLETED */}
                                {stateIdx === 2 && (
                                  <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 text-center">
                                    <div className="text-blue-400 font-bold">\u2705 Project Completed</div>
                                    <div className="text-xs text-slate-500 mt-1">All funds have been settled.</div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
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
                  <label className="text-xs font-bold uppercase tracking-widest opacity-40">Your Price (Max Budget in XLM)</label>
                  <input required type="number" step="0.0000001" value={bidPrice} onChange={e => setBidPrice(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:border-indigo-500 transition-colors"
                    placeholder="e.g. 450"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest opacity-40">Hourly Rate (XLM / hr)</label>
                  <input required type="number" step="0.0000001" value={hourlyRate} onChange={e => setHourlyRate(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:border-indigo-500 transition-colors"
                    placeholder="e.g. 10 (Set 0 for fixed price)"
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

        {isDocsOpen && (
          <DocsModal onClose={() => setIsDocsOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
