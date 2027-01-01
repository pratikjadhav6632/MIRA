import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { 
  Calendar, 
  Clock, 
  Brain, 
  Zap, 
  Mic, 
  ArrowRight, 
  Sparkles,
  MessageSquareQuote
} from "lucide-react";

const Landing = () => {
  return (
    <div className="bg-black text-white font-body selection:bg-white selection:text-black overflow-x-hidden min-h-screen">
      
      {/* Background Gradient Orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[50vw] h-[50vw] rounded-full bg-zinc-800/20 blur-[120px]" />
        <div className="absolute top-[50%] -right-[10%] w-[40vw] h-[40vw] rounded-full bg-zinc-800/20 blur-[120px]" />
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-8 py-3.5 sm:py-5 flex items-center justify-between bg-black/80 backdrop-blur-xl border-b border-white/10 transition-all">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <img src="/Logo.png" alt="MIRA Logo" className="w-7 h-7 sm:w-8 sm:h-8 object-contain rounded-md" />
          <span className="font-heading font-bold text-lg sm:text-xl tracking-wide">MIRA</span>
        </div>
        <div className="flex items-center gap-3 sm:gap-6 text-sm sm:text-base">
          <Link to="/login" className="text-zinc-300 hover:text-white transition-colors font-medium text-xs sm:text-sm">
            Sign In
          </Link>
          <Link to="/signup" className="px-4 sm:px-5 py-2 sm:py-2.5 bg-white text-black rounded-full font-semibold text-xs sm:text-sm hover:scale-105 transition-transform shadow">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section - Fullscreen 100dvh */}
      <section className="relative min-h-[100dvh] h-[100dvh] flex flex-col items-center justify-between pt-20 sm:pt-28 pb-6 sm:pb-8 px-4 sm:px-8">
        <div className="flex-1 flex flex-col items-center justify-center relative z-10 max-w-4xl mx-auto text-center w-full my-auto">
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs sm:text-sm font-medium mb-4 sm:mb-6 shadow-sm"
          >
            <Sparkles size={14} className="text-white" />
            <span>Your personal AI assistant.</span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold font-heading tracking-tight sm:tracking-tighter leading-[1.12] sm:leading-[1.05] mb-4 sm:mb-6"
          >
            Just talk. <br />
            <span className="text-zinc-400">MIRA gets it done.</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="text-sm sm:text-base md:text-xl text-zinc-400 mb-6 sm:mb-8 max-w-2xl mx-auto leading-relaxed font-light px-2"
          >
            MIRA is a voice-powered AI assistant that helps you manage your day, schedule meetings, set reminders, answer questions, and handle everyday tasks.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto mb-4"
          >
            <Link to="/signup" className="group flex items-center justify-center gap-2 px-7 sm:px-8 py-3 sm:py-3.5 bg-white text-black rounded-full font-semibold hover:bg-zinc-200 transition-all text-xs sm:text-sm w-full sm:w-auto shadow-lg">
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/signup" className="flex items-center justify-center gap-2 px-7 sm:px-8 py-3 sm:py-3.5 bg-zinc-900 border border-zinc-700 text-white rounded-full font-semibold hover:bg-zinc-800 transition-all text-xs sm:text-sm w-full sm:w-auto shadow">
              <Mic size={15} />
              <span>Talk to MIRA</span>
            </Link>
          </motion.div>

          <p className="text-zinc-500 text-xs sm:text-sm tracking-wide">
            Your voice. Your assistant.
          </p>
        </div>

        {/* Subtle Bottom Scroll Cue */}
        <div className="relative z-10 flex flex-col items-center gap-1.5 opacity-60 hover:opacity-100 transition-opacity">
          <span className="text-[10px] sm:text-xs text-zinc-500 uppercase tracking-widest font-medium">Scroll down</span>
          <div className="w-[1px] h-5 sm:h-8 bg-gradient-to-b from-zinc-500 to-transparent animate-pulse" />
        </div>
      </section>

      {/* 01 — TALK TO MIRA */}
      <section className="relative z-20 py-16 sm:py-28 px-4 sm:px-8 bg-black border-t border-zinc-900">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8 sm:mb-12">
            <span className="text-xs font-mono uppercase tracking-widest text-zinc-500 font-semibold block mb-2">
              01 — TALK TO MIRA
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold font-heading tracking-tight mb-3 text-white">
              Say it. Don’t type it.
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base max-w-xl">
              MIRA understands natural conversation, so you don't need commands or complicated prompts.
            </p>
          </div>

          {/* Natural Conversation Quotes */}
          <div className="space-y-3 sm:space-y-4 mb-8">
            <div className="p-4 sm:p-5 bg-[#121212] border border-zinc-800 rounded-xl sm:rounded-2xl flex items-center gap-3.5 shadow-md">
              <div className="p-2 bg-zinc-800 rounded-lg text-white shrink-0">
                <MessageSquareQuote size={18} />
              </div>
              <p className="text-zinc-200 text-sm sm:text-base font-medium">
                “MIRA, schedule a meeting with Rahul tomorrow afternoon.”
              </p>
            </div>

            <div className="p-4 sm:p-5 bg-[#121212] border border-zinc-800 rounded-xl sm:rounded-2xl flex items-center gap-3.5 shadow-md">
              <div className="p-2 bg-zinc-800 rounded-lg text-white shrink-0">
                <MessageSquareQuote size={18} />
              </div>
              <p className="text-zinc-200 text-sm sm:text-base font-medium">
                “Remind me to call Mom at 7.”
              </p>
            </div>

            <div className="p-4 sm:p-5 bg-[#121212] border border-zinc-800 rounded-xl sm:rounded-2xl flex items-center gap-3.5 shadow-md">
              <div className="p-2 bg-zinc-800 rounded-lg text-white shrink-0">
                <MessageSquareQuote size={18} />
              </div>
              <p className="text-zinc-200 text-sm sm:text-base font-medium">
                “What’s on my calendar today?”
              </p>
            </div>
          </div>

          <p className="text-zinc-400 text-xs sm:text-sm font-medium">
            Speak naturally. MIRA handles the rest.
          </p>
        </div>
      </section>

      {/* 02 — GET THINGS DONE */}
      <section className="relative z-20 py-16 sm:py-28 px-4 sm:px-8 bg-black border-t border-zinc-900">
        <div className="max-w-5xl mx-auto">
          <div className="mb-10 sm:mb-14">
            <span className="text-xs font-mono uppercase tracking-widest text-zinc-500 font-semibold block mb-2">
              02 — GET THINGS DONE
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold font-heading tracking-tight mb-3 text-white">
              Your day, handled.
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base max-w-xl">
              MIRA helps with the things that usually slow you down.
            </p>
          </div>

          {/* 4 Feature Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-8">
            {/* Card 1: Schedule */}
            <div className="bg-[#121212] border border-zinc-800 p-5 sm:p-7 rounded-2xl sm:rounded-3xl shadow-lg">
              <div className="w-10 h-10 bg-zinc-800 border border-zinc-700 rounded-xl flex items-center justify-center mb-4 text-white">
                <Calendar size={20} />
              </div>
              <h3 className="text-lg sm:text-xl font-bold font-heading mb-1.5 text-white">
                Schedule
              </h3>
              <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                Meetings, calendar & availability.
              </p>
            </div>

            {/* Card 2: Remind */}
            <div className="bg-[#121212] border border-zinc-800 p-5 sm:p-7 rounded-2xl sm:rounded-3xl shadow-lg">
              <div className="w-10 h-10 bg-zinc-800 border border-zinc-700 rounded-xl flex items-center justify-center mb-4 text-white">
                <Clock size={20} />
              </div>
              <h3 className="text-lg sm:text-xl font-bold font-heading mb-1.5 text-white">
                Remind
              </h3>
              <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                Never forget what matters.
              </p>
            </div>

            {/* Card 3: Remember */}
            <div className="bg-[#121212] border border-zinc-800 p-5 sm:p-7 rounded-2xl sm:rounded-3xl shadow-lg">
              <div className="w-10 h-10 bg-zinc-800 border border-zinc-700 rounded-xl flex items-center justify-center mb-4 text-white">
                <Brain size={20} />
              </div>
              <h3 className="text-lg sm:text-xl font-bold font-heading mb-1.5 text-white">
                Remember
              </h3>
              <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                Your preferences & important context.
              </p>
            </div>

            {/* Card 4: Assist */}
            <div className="bg-[#121212] border border-zinc-800 p-5 sm:p-7 rounded-2xl sm:rounded-3xl shadow-lg">
              <div className="w-10 h-10 bg-zinc-800 border border-zinc-700 rounded-xl flex items-center justify-center mb-4 text-white">
                <Zap size={20} />
              </div>
              <h3 className="text-lg sm:text-xl font-bold font-heading mb-1.5 text-white">
                Assist
              </h3>
              <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                Questions, planning & everyday tasks.
              </p>
            </div>
          </div>

          <div className="p-4 bg-zinc-950 border border-zinc-800/80 rounded-xl text-center">
            <p className="text-zinc-300 text-xs sm:text-sm font-medium">
              One assistant. Less switching.
            </p>
          </div>
        </div>
      </section>

      {/* 03 — MADE FOR YOU */}
      <section className="relative z-20 py-16 sm:py-28 px-4 sm:px-8 bg-black border-t border-zinc-900">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8 sm:mb-12">
            <span className="text-xs font-mono uppercase tracking-widest text-zinc-500 font-semibold block mb-2">
              03 — MADE FOR YOU
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold font-heading tracking-tight mb-4 text-white">
              An assistant that gets to know you.
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base leading-relaxed mb-4">
              The more you use MIRA, the more personalized your experience becomes.
            </p>
            <p className="text-zinc-300 text-sm sm:text-base leading-relaxed">
              MIRA remembers useful context, understands your preferences, and keeps conversations flowing naturally.
            </p>
          </div>

          <div className="p-6 sm:p-8 bg-[#121212] border border-zinc-800 rounded-2xl sm:rounded-3xl shadow-lg">
            <p className="text-base sm:text-xl font-heading font-semibold text-white">
              No starting over. No repeating yourself.
            </p>
          </div>
        </div>
      </section>

      {/* 04 — FINAL CTA */}
      <section className="py-20 sm:py-32 px-4 sm:px-8 relative z-20 border-t border-zinc-900 bg-black">
        <div className="max-w-4xl mx-auto text-center">
          <span className="text-xs font-mono uppercase tracking-widest text-zinc-500 font-semibold block mb-3">
            04 — FINAL CTA
          </span>
          <h2 className="text-3xl sm:text-5xl md:text-6xl font-bold font-heading tracking-tight mb-3 text-white">
            Stop managing everything yourself.
          </h2>
          <p className="text-xl sm:text-3xl font-heading font-medium text-zinc-400 mb-6">
            Just talk to MIRA.
          </p>
          <p className="text-zinc-400 text-xs sm:text-base mb-8 sm:mb-10 max-w-md mx-auto">
            Your personal AI assistant for work, life, and everything in between.
          </p>
          <Link to="/signup" className="inline-flex items-center justify-center gap-2 px-8 sm:px-10 py-3.5 sm:py-4 bg-white text-black rounded-full font-semibold hover:bg-zinc-200 transition-all text-xs sm:text-base shadow-xl">
            <span>Start with MIRA →</span>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-8 border-t border-zinc-900 text-center bg-black">
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-2">
            <img src="/Logo.png" alt="MIRA" className="w-5 h-5 object-contain" />
            <span className="font-heading font-bold text-sm tracking-wide">MIRA</span>
          </div>
          <p className="text-zinc-500 text-xs">
            Your personal AI assistant.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
