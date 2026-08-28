import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import { BrainCircuit, Mic, Target, Scale, Sparkles, ArrowRight, Activity } from "lucide-react";

const Landing = () => {
  const containerRef = useRef(null);
  
  // Track scroll progress for the whole page
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  // Hero Section Parallax
  const heroY = useTransform(scrollYProgress, [0, 0.2], [0, 150]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);

  // Features Section Parallax
  const featuresY = useTransform(scrollYProgress, [0.1, 0.3], [100, 0]);
  const featuresOpacity = useTransform(scrollYProgress, [0.15, 0.3], [0, 1]);

  return (
    <div ref={containerRef} className="bg-black text-white font-body selection:bg-white selection:text-black overflow-x-hidden">
      
      {/* Background Gradient Orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          style={{ 
            y: useTransform(scrollYProgress, [0, 1], [0, 500]),
            opacity: useTransform(scrollYProgress, [0, 0.5, 1], [0.1, 0.05, 0])
          }}
          className="absolute -top-[20%] -left-[10%] w-[50vw] h-[50vw] rounded-full bg-white blur-[150px]"
        />
        <motion.div 
          style={{ 
            y: useTransform(scrollYProgress, [0, 1], [0, -500]),
            opacity: useTransform(scrollYProgress, [0, 0.5, 1], [0, 0.08, 0.1])
          }}
          className="absolute top-[60%] -right-[10%] w-[40vw] h-[40vw] rounded-full bg-white blur-[150px]"
        />
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-8 py-6 flex items-center justify-between bg-black/50 backdrop-blur-xl border-b border-white/5 transition-all">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-white rounded flex items-center justify-center text-black font-bold">
            M
          </div>
          <span className="font-heading font-bold text-xl tracking-wide">MIRA</span>
        </div>
        <div className="flex items-center gap-6">
          <Link to="/login" className="text-zinc-400 hover:text-white transition-colors font-medium">
            Sign In
          </Link>
          <Link to="/signup" className="px-5 py-2.5 bg-white text-black rounded-full font-medium hover:scale-105 transition-transform">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-[100vh] flex flex-col items-center justify-center pt-32 px-8">
        <motion.div 
          style={{ y: heroY, opacity: heroOpacity, scale: heroScale }}
          className="relative z-10 max-w-5xl mx-auto flex flex-col items-center text-center"
        >
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-zinc-300 text-sm font-medium mb-12 backdrop-blur-md"
          >
            <Sparkles size={16} className="text-white" />
            <span>The AI Memory Engine</span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="text-6xl md:text-8xl font-bold font-heading tracking-tighter leading-[1.05] mb-8"
          >
            Talk to your <span className="text-zinc-500 italic">past.</span><br />
            Design your <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-500">future.</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="text-xl md:text-2xl text-zinc-400 mb-12 max-w-2xl mx-auto leading-relaxed font-light"
          >
            A deeply personal intelligence that safely records your thoughts, analyzes your decisions, and acts as your lifelong sounding board.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col sm:flex-row items-center justify-center gap-6"
          >
            <Link to="/signup" className="group flex items-center gap-3 px-8 py-4 bg-white text-black rounded-full font-semibold hover:scale-105 transition-all text-lg">
              Begin your archive
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </motion.div>

        {/* Scroll Indicator */}
        <motion.div 
          style={{ opacity: heroOpacity }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 1 }}
          className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        >
          <span className="text-xs text-zinc-500 uppercase tracking-widest font-medium">Scroll to explore</span>
          <div className="w-[1px] h-12 bg-gradient-to-b from-zinc-500 to-transparent" />
        </motion.div>
      </section>

      {/* Features Section */}
      <motion.section 
        style={{ y: featuresY, opacity: featuresOpacity }}
        className="relative z-20 py-40 px-8 bg-black"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-32">
            <h2 className="text-5xl md:text-7xl font-bold font-heading tracking-tighter mb-8">
              A second brain,<br/><span className="text-zinc-600">built for you.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            {/* Feature 1: Large Box */}
            <motion.div 
              whileHover={{ scale: 0.98 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="md:col-span-2 bg-gradient-to-b from-[#111] to-[#050505] border border-white/10 p-12 rounded-[2rem] relative overflow-hidden group cursor-crosshair"
            >
              <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-[100px] group-hover:bg-white/10 transition-colors duration-700 pointer-events-none" />
              
              <div className="relative z-10 w-full md:w-1/2">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mb-8">
                  <BrainCircuit className="w-8 h-8 text-black" />
                </div>
                <h3 className="text-4xl font-bold font-heading mb-6 tracking-tight">Conversational Retrieval</h3>
                <p className="text-zinc-400 text-lg leading-relaxed mb-8">
                  Stop searching through endless notes. Simply ask MIRA a question about your past thoughts, and it dynamically searches your memory graph to give you a personalized answer.
                </p>
                <div className="inline-flex items-center gap-2 text-white font-medium group-hover:gap-4 transition-all">
                  <span>See how it works</span>
                  <ArrowRight size={18} />
                </div>
              </div>
            </motion.div>

            {/* Feature 2 */}
            <motion.div 
              whileHover={{ scale: 0.98 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="bg-[#0a0a0a] border border-white/5 p-12 rounded-[2rem] hover:border-white/20 transition-all duration-500 group"
            >
              <div className="w-16 h-16 bg-zinc-900 border border-white/10 rounded-2xl flex items-center justify-center mb-8 group-hover:rotate-12 transition-transform duration-500">
                <Mic className="w-8 h-8 text-zinc-300" />
              </div>
              <h3 className="text-3xl font-bold font-heading mb-4 tracking-tight">Audio Journaling</h3>
              <p className="text-zinc-400 text-lg leading-relaxed">
                Speak naturally. MIRA transcribes your voice in real-time, extracts key insights, and seamlessly stores them into your long-term memory archive.
              </p>
            </motion.div>

            {/* Feature 3 */}
            <motion.div 
              whileHover={{ scale: 0.98 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="bg-[#0a0a0a] border border-white/5 p-12 rounded-[2rem] hover:border-white/20 transition-all duration-500 group"
            >
              <div className="w-16 h-16 bg-zinc-900 border border-white/10 rounded-2xl flex items-center justify-center mb-8 group-hover:-rotate-12 transition-transform duration-500">
                <Activity className="w-8 h-8 text-zinc-300" />
              </div>
              <h3 className="text-3xl font-bold font-heading mb-4 tracking-tight">Decision Tracking</h3>
              <p className="text-zinc-400 text-lg leading-relaxed">
                Log the factors behind major life choices. Months later, review what you were thinking and constantly refine your decision-making frameworks.
              </p>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* Footer CTA */}
      <section className="py-40 px-8 relative z-20 border-t border-white/5 bg-black">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-5xl md:text-7xl font-bold font-heading tracking-tighter mb-12">
            Ready to remember?
          </h2>
          <Link to="/signup" className="inline-flex items-center gap-3 px-10 py-5 bg-white text-black rounded-full font-semibold hover:scale-105 transition-transform text-xl">
            Create your account
            <ArrowRight className="w-6 h-6" />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Landing;
