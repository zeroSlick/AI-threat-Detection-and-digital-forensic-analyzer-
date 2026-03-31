import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';

const UnauthorizedPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-rose-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-12 rounded-[3rem] shadow-2xl relative z-10 text-center"
      >
        <div className="w-20 h-20 bg-rose-600/10 border border-rose-500/20 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-rose-600/20">
          <ShieldAlert className="w-10 h-10 text-rose-500" />
        </div>

        <h1 className="text-4xl font-black text-white uppercase tracking-tighter mb-4">Clearance Denied</h1>
        
        <div className="space-y-4 mb-10">
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.3em] leading-relaxed">
            Access to this sector is restricted. Your current neural-link credentials do not possess the required clearance level.
          </p>
          <div className="p-4 bg-rose-500/5 border border-rose-500/10 rounded-2xl">
            <p className="text-[9px] text-rose-400 font-black uppercase tracking-widest">
              Security Violation Logged: Sector Access Attempt Without Authorization
            </p>
          </div>
        </div>

        <button 
          onClick={() => navigate(-1)}
          className="w-full py-5 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Return to Previous Station
        </button>
      </motion.div>

      <div className="mt-12 text-center opacity-30">
        <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.5em]">CyberShield AI Security Operations - Protocol 403</p>
      </div>
    </div>
  );
};

export default UnauthorizedPage;
