import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { 
  LogOut, Wallet, Activity, ArrowUpRight, ArrowDownRight, 
  Settings, LayoutDashboard, PieChart, Bell, Zap, ChevronDown, 
  CandlestickChart, Headset, Users, Sun, Moon
} from 'lucide-react';
import { useCurrency, Currency } from '../contexts/CurrencyContext';
import { useTheme } from '../contexts/ThemeContext';
import Logo from './Logo';
import LiveSupport from './LiveSupport';
import Footer from './Footer';
import CompleteProfileModal from './CompleteProfileModal';

interface Profile {
  full_name: string;
  balance: number;
  dob?: string;
  country?: string;
}

export default function DashboardLayout({ children, session }: { children: React.ReactNode, session: any }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { currency, setCurrency } = useCurrency();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const [isAdmin, setIsAdmin] = useState(false);
  const [verificationLevel, setVerificationLevel] = useState(1);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showCompleteProfile, setShowCompleteProfile] = useState(false);
  const ADMIN_EMAILS = ['kffatima44@gmail.com', 'mohammadizhan0112@gmail.com', 'wajiuddin65@gmail.com'];

  useEffect(() => {
    if (session?.user?.email && ADMIN_EMAILS.includes(session.user.email.toLowerCase())) {
      setIsAdmin(true);
    }
  }, [session]);

  const fetchProfileData = async () => {
    if (!session?.user?.id) return;

    try {
      const { data: profileData, error } = await supabase
        .from('profiles')
        .select('full_name, balance, dob, country')
        .eq('id', session.user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      if (!profileData || !profileData.dob || !profileData.country) {
        // Check if user metadata says it's completed (sometimes DB is slow)
        if (!session.user.user_metadata?.profile_completed) {
          setShowCompleteProfile(true);
        }
      }

      setProfile(profileData);

      // Check verification level from profiles table
      const { data: profileExtended, error: profileExtendedError } = await supabase
        .from('profiles')
        .select('phone, address, document_verified, document_status')
        .eq('id', session.user.id)
        .single();

      if (!profileExtendedError && profileExtended) {
        let level = 1;
        if (profileExtended.phone && profileExtended.address) level = 2;
        if (profileExtended.document_verified) level = 3;
        setVerificationLevel(level);
      }

      // Fetch unread notifications
      const { data: notifications } = await supabase
        .from('support_messages')
        .select('id')
        .eq('user_id', session.user.id)
        .eq('sender', 'admin')
        .eq('status', 'unread');
      
      setUnreadCount(notifications?.length || 0);
    } catch (error) {
      console.error('Error fetching profile data:', error);
    }
  };

  useEffect(() => {
    fetchProfileData();

    // Real-time notifications listener
    const notificationSubscription = supabase
      .channel('realtime_notifications')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'support_messages',
        filter: `user_id=eq.${session.user.id}`
      }, (payload) => {
        if (payload.new.sender === 'admin') {
          setUnreadCount(prev => prev + 1);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(notificationSubscription);
    };
  }, [session.user.id]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const navItems = [
    { name: 'Overview', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Portfolio', path: '/portfolio', icon: PieChart },
    { name: 'Strategies', path: '/strategies', icon: Zap },
    { name: 'History', path: '/history', icon: Activity },
  ];

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Dashboard';
    if (path === '/portfolio') return 'Portfolio';
    if (path === '/strategies') return 'Strategies';
    if (path === '/history') return 'History';
    if (path === '/settings') return 'Settings';
    if (path === '/admin') return 'Admin Panel';
    return 'Dashboard';
  };

  return (
    <div className="flex h-screen bg-[#050505] text-white font-sans overflow-hidden selection:bg-emerald-500/30">
      
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/5 bg-[#0a0a0a] flex flex-col hidden md:flex">
        <div className="h-20 flex items-center px-8 border-b border-white/5">
          <div className="flex items-center cursor-pointer" onClick={() => navigate('/')}>
            <Logo iconSize="md" />
          </div>
        </div>
        
        <nav className="flex-1 py-8 px-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.name}
                to={item.path} 
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                  isActive 
                    ? 'bg-white/5 text-white border border-white/5' 
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-500' : ''}`} />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/5">
          {isAdmin && (
            <Link 
              to="/admin" 
              className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all mb-2 ${
                location.pathname === '/admin'
                  ? 'bg-white/5 text-white border border-white/5'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users className={`w-5 h-5 ${location.pathname === '/admin' ? 'text-emerald-500' : ''}`} />
              <span className="font-medium">Admin Panel</span>
            </Link>
          )}
          <Link 
            to="/settings" 
            className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
              location.pathname === '/settings'
                ? 'bg-white/5 text-white border border-white/5'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Settings className={`w-5 h-5 ${location.pathname === '/settings' ? 'text-emerald-500' : ''}`} />
            <span className="font-medium">Settings</span>
          </Link>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all mt-2"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Topbar */}
        <header className="h-20 border-b border-white/5 bg-[#0a0a0a]/80 backdrop-blur-md flex items-center justify-between px-4 sm:px-8 sticky top-0 z-20">
          <div>
            <h1 className="text-xl font-display font-bold text-white">{getPageTitle()}</h1>
          </div>
          <div className="flex items-center space-x-4 sm:space-x-6">
            <div className="relative group">
              <div className="flex items-center space-x-2 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 hover:bg-white/10 transition-all cursor-pointer">
                <span className="text-xs font-bold text-gray-400 uppercase">{currency}</span>
                <ChevronDown className="w-3 h-3 text-gray-400 group-hover:text-white transition-colors" />
              </div>
              <select 
                value={currency} 
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              >
                <option value="USD" className="bg-[#0a0a0a]">USD - US Dollar</option>
                <option value="EUR" className="bg-[#0a0a0a]">EUR - Euro</option>
                <option value="GBP" className="bg-[#0a0a0a]">GBP - British Pound</option>
                <option value="INR" className="bg-[#0a0a0a]">INR - Indian Rupee</option>
              </select>
            </div>
            
            <button
              onClick={toggleTheme}
              className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-xl"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <Link to="/notifications" className="relative text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-xl">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse"></span>
              )}
            </Link>

            <div className="h-8 w-px bg-white/10 mx-2"></div>
            
            {/* Top Right Toggle Menu */}
            <div className="relative">
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="flex items-center space-x-3 hover:bg-white/5 p-1.5 rounded-xl transition-colors"
              >
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold text-white leading-tight">{profile?.full_name || session.user.email.split('@')[0]}</p>
                  {verificationLevel === 3 ? (
                    <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-wider">Verified Member</p>
                  ) : (
                    <Link to="/settings" className="text-[10px] text-yellow-500 font-bold uppercase tracking-wider hover:text-yellow-400 bg-yellow-500/10 px-2 py-0.5 rounded border border-yellow-500/20 transition-colors">Complete Profile</Link>
                  )}
                </div>
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-500 flex items-center justify-center text-black font-bold text-sm sm:text-base no-invert">
                  {(profile?.full_name || session.user.email || 'U').charAt(0).toUpperCase()}
                </div>
                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 sm:w-64 bg-[#0a0a0a] border border-white/10 rounded-2xl shadow-2xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-white/5">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center"><CandlestickChart className="w-3 h-3 mr-1"/> Trading</p>
                    <Link to="/portfolio" className="block px-2 py-1.5 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors">Performance</Link>
                    <Link to="/trade-history" className="block px-2 py-1.5 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors">History of trades</Link>
                  </div>
                  <div className="px-4 py-2 border-b border-white/5">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center"><Wallet className="w-3 h-3 mr-1"/> Payment & Wallet</p>
                    <Link to="/deposit" className="block px-2 py-1.5 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors">Deposit</Link>
                    <Link to="/withdraw" className="block px-2 py-1.5 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors">Withdrawal</Link>
                    <Link to="/sell" className="block px-2 py-1.5 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors">Sell Crypto</Link>
                    <Link to="/history" className="block px-2 py-1.5 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors">Transaction history</Link>
                  </div>
                  <div className="px-4 py-2 border-b border-white/5">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center"><Users className="w-3 h-3 mr-1"/> Referrals</p>
                    <Link to="/referral" className="block px-2 py-1.5 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors flex justify-between items-center">
                      <span>Referral Earnings</span>
                      <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">New</span>
                    </Link>
                  </div>
                  <div className="px-4 py-2 border-b border-white/5">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center"><Headset className="w-3 h-3 mr-1"/> Support Hub</p>
                    <Link to="/support" className="block px-2 py-1.5 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors">Live support</Link>
                  </div>
                  <div className="px-4 py-2">
                    <button 
                      onClick={handleLogout}
                      className="w-full flex items-center space-x-2 px-2 py-1.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 pb-24 sm:pb-8 custom-scrollbar bg-[#050505]">
          {children}
          <div className="mt-12">
            <Footer />
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0a0a0a]/90 backdrop-blur-md border-t border-white/5 px-6 py-4 flex justify-between items-center z-50">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.name}
                to={item.path} 
                className={`flex flex-col items-center space-y-1 transition-colors ${
                  isActive ? 'text-emerald-500' : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                <Icon className="w-6 h-6" />
                <span className="text-[10px] font-medium">{item.name}</span>
              </Link>
            );
          })}
          {isAdmin && (
            <Link 
              to="/admin" 
              className={`flex flex-col items-center space-y-1 transition-colors ${
                location.pathname === '/admin' ? 'text-emerald-500' : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              <Users className="w-6 h-6" />
              <span className="text-[10px] font-medium">Admin</span>
            </Link>
          )}
        </div>
        <LiveSupport />
        <CompleteProfileModal 
          isOpen={showCompleteProfile} 
          session={session} 
          onComplete={() => {
            setShowCompleteProfile(false);
            fetchProfileData();
          }} 
        />
      </main>
    </div>
  );
}
