import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { CurrencyProvider } from './contexts/CurrencyContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { supabase } from './supabaseClient';

// Pages
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import Portfolio from './pages/Portfolio';
import Strategies from './pages/Strategies';
import StrategyDetail from './pages/StrategyDetail';
import History from './pages/History';
import Deposit from './pages/Deposit';
import Withdraw from './pages/Withdraw';
import SellCrypto from './pages/SellCrypto';
import Referral from './pages/Referral';
import Settings from './pages/Settings';
import Notifications from './pages/Notifications';
import Verify from './pages/Verify';
import AdminDashboard from './pages/AdminDashboard';
import Markets from './pages/Markets';
import Support from './pages/Support';
import Blog from './pages/Blog';
import FAQs from './pages/FAQs';
import TradeHistory from './pages/TradeHistory';

function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    }).catch(err => {
      console.error("Supabase getSession error:", err);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div className="min-h-screen bg-black flex items-center justify-center text-emerald-500">Loading...</div>;
  }

  return (
    <ThemeProvider>
      <CurrencyProvider>
        <Router>
          <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/markets" element={<Markets />} />
          <Route path="/support" element={<Support />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/faqs" element={<FAQs />} />
          
          {/* Protected Routes */}
          <Route 
            path="/dashboard" 
            element={session ? <Dashboard session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/portfolio" 
            element={session ? <Portfolio session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/strategies" 
            element={session ? <Strategies session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/strategies/:id" 
            element={session ? <StrategyDetail session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/history" 
            element={session ? <History session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/deposit" 
            element={session ? <Deposit session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/withdraw" 
            element={session ? <Withdraw session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/sell" 
            element={session ? <SellCrypto session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/referral" 
            element={session ? <Referral session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/settings" 
            element={session ? <Settings session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/notifications" 
            element={session ? <Notifications session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/verify" 
            element={session ? <Verify session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/trade-history" 
            element={session ? <TradeHistory session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/admin" 
            element={session ? <AdminDashboard session={session} /> : <Navigate to="/" />} 
          />
          
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </CurrencyProvider>
  </ThemeProvider>
);
}

export default App;
