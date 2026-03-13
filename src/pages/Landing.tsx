import React from 'react';
import Header from '../components/Header';
import Hero from '../components/Hero';
import LiveMarket from '../components/LiveMarket';
import Strategies from '../components/Strategies';
import Features from '../components/Features';
import Footer from '../components/Footer';
import LiveSupport from '../components/LiveSupport';

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-emerald-500/30">
      <Header />
      <main>
        <Hero />
        <LiveMarket />
        <Strategies />
        <Features />
      </main>
      <Footer />
      <LiveSupport />
    </div>
  );
}
