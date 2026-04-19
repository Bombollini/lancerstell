import React from "react";
import { motion } from "motion/react";

interface DocsModalProps {
  onClose: () => void;
}

export default function DocsModal({ onClose }: DocsModalProps) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
      />
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="relative w-full max-w-4xl max-h-[85vh] overflow-y-auto p-10 rounded-[40px] bg-slate-900 border border-white/10 shadow-3xl text-slate-300"
      >
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-extrabold text-white">How Lancerstell Works</h2>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white font-bold transition-colors">
            ✕
          </button>
        </div>

        <div className="space-y-10">
          <section>
            <h3 className="text-xl font-bold text-white mb-4 border-b border-white/10 pb-2">For Clients (Project Owners)</h3>
            <ol className="list-decimal pl-5 space-y-4 text-sm leading-relaxed">
              <li>
                <strong className="text-indigo-400">Post a Bounty:</strong> Click "Post a Project", fill in the details and your maximum budget, then sign the transaction.
              </li>
              <li>
                <strong className="text-indigo-400">Review & Accept Bids:</strong> Navigate to "My Shipments". Check out incoming bids. When you find the right freelancer, click "Accept". Your funds will be securely held in the Smart Contract Escrow.
              </li>
              <li>
                <strong className="text-indigo-400">Monitor & Approve:</strong> As the freelancer works and logs hours, review them. Input the hours you wish to approve and click "Approve & Pay". Payment is released instantly.
              </li>
              <li>
                <strong className="text-indigo-400">Complete the Project:</strong> When all work is finalized, click "Mark as Completed & Settle". Any unused budget is refunded immediately to your wallet.
              </li>
            </ol>
          </section>

          <section>
            <h3 className="text-xl font-bold text-white mb-4 border-b border-white/10 pb-2">For Freelancers</h3>
            <ol className="list-decimal pl-5 space-y-4 text-sm leading-relaxed">
              <li>
                <strong className="text-purple-400">Browse & Bid:</strong> On the "Global Bounties" tab, browse open projects. Click "Bid Now" and propose your maximum price and hourly rate.
              </li>
              <li>
                <strong className="text-purple-400">Start Working:</strong> Once a client accepts your bid, go to "My Shipments". You'll find a Real-Time Work Timer.
              </li>
              <li>
                <strong className="text-purple-400">Track & Upload:</strong> Use Play/Pause to track your work. Add screenshot attachments as proof of work. Your progress is saved automatically!
              </li>
              <li>
                <strong className="text-purple-400">Submit Hours:</strong> Click "Stop & Submit". Your hours are recorded on the blockchain for the client to review and approve.
              </li>
              <li>
                <strong className="text-purple-400">Get Paid:</strong> Approved hours trigger instant payments directly from the contract escrow. No intermediaries needed!
              </li>
            </ol>
          </section>

          <section>
            <h3 className="text-xl font-bold text-white mb-4 border-b border-white/10 pb-2">Smart Contract Guarantees</h3>
            <ul className="list-disc pl-5 space-y-2 text-sm text-slate-400">
              <li><strong>Secure Escrow:</strong> Client funds are locked before work begins, ensuring freelancers get paid.</li>
              <li><strong>Fair Payment:</strong> Clients review logged hours before approving payment releases.</li>
              <li><strong>Automatic Settlement:</strong> On project completion, any untouched budget is fairly routed (refunded to client for hourly tracking, or paid fully to freelancer for fixed-price).</li>
              <li><strong>No Platform Fees:</strong> Direct P2P transactions on the Stellar blockchain.</li>
            </ul>
          </section>
        </div>
      </motion.div>
    </div>
  );
}
