import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import DashboardLayout from '../components/DashboardLayout';
import { ArrowLeft, Wallet, Smartphone, CheckCircle2, Copy, QrCode } from 'lucide-react';

export default function Deposit({ session }: { session: any }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [method, setMethod] = useState<'CRYPTO' | 'UPI'>('CRYPTO');
  
  // Crypto state
  const [cryptoMethods, setCryptoMethods] = useState<any[]>([
    { asset: 'USDT', network: 'TRC20', address: 'TR1ajLYHHKyA7LUgDVJ1i2BYzckUgACP87' },
    { asset: 'USDT', network: 'ERC20', address: '0xfa9d3cfca4c49eee44e990a64af4a3d962928bf9' },
    { asset: 'USDT', network: 'BEP20', address: '0xfa9d3cfca4c49eee44e990a64af4a3d962928bf9' },
    { asset: 'BTC', network: 'Bitcoin', address: 'bc1quez996jxpluemzuykx2m45wfs2q87kz0fu9dda' },
    { asset: 'BNB', network: 'BEP20', address: '0xfa9d3cfca4c49eee44e990a64af4a3d962928bf9' },
    { asset: 'BNB', network: 'ERC20', address: '0xfa9d3cfca4c49eee44e990a64af4a3d962928bf9' },
    { asset: 'SOL', network: 'Solana', address: '7FLnTudwmsfJ8J3W3TSdWhyG7AXxAKDM84N4bpFXT3bL' },
    { asset: 'USDC', network: 'Base', address: '0xfa9d3cfca4c49eee44e990a64af4a3d962928bf9' },
    { asset: 'USDC', network: 'TRC20', address: 'TR1ajLYHHKyA7LUgDVJ1i2BYzckUgACP87' },
    { asset: 'USDC', network: 'BEP20', address: '0xfa9d3cfca4c49eee44e990a64af4a3d962928bf9' },
    { asset: 'USDC', network: 'Solana', address: '7FLnTudwmsfJ8J3W3TSdWhyG7AXxAKDM84N4bpFXT3bL' },
    { asset: 'USDC', network: 'ERC20', address: '0xfa9d3cfca4c49eee44e990a64af4a3d962928bf9' }
  ]);
  const [cryptoAsset, setCryptoAsset] = useState('USDT');
  const [network, setNetwork] = useState('TRC20');
  const [copied, setCopied] = useState(false);

  // UPI state
  const [upiAmount, setUpiAmount] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [upiId, setUpiId] = useState('eldetrades@upi');
  const [upiQr, setUpiQr] = useState('');
  const [upiMinDeposit, setUpiMinDeposit] = useState(100);
  const [upiRate, setUpiRate] = useState(85);
  const [conversionRates, setConversionRates] = useState<any>({ 
    INR: 0.012,
    depositRates: { INR: 85, GBP: 0.8, EUR: 0.9 },
    minDepositUSD: 100
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('support_messages')
          .select('text, sender')
          .in('sender', ['system_settings', 'system_settings_crypto', 'system_settings_conversion'])
          .order('created_at', { ascending: false });

        if (!error && data) {
          const upiSettings = data.find(d => d.sender === 'system_settings');
          if (upiSettings) {
            const settings = JSON.parse(upiSettings.text);
            if (settings.upiId) setUpiId(settings.upiId);
            if (settings.upiQr) setUpiQr(settings.upiQr);
            if (settings.minDeposit) setUpiMinDeposit(settings.minDeposit);
            if (settings.upiRate) setUpiRate(settings.upiRate);
          }

          const cryptoSettings = data.find(d => d.sender === 'system_settings_crypto');
          if (cryptoSettings) {
            const methods = JSON.parse(cryptoSettings.text);
            setCryptoMethods(methods);
            if (methods.length > 0) {
              setCryptoAsset(methods[0].asset);
              setNetwork(methods[0].network);
            }
          }

          const conversionSettings = data.find(d => d.sender === 'system_settings_conversion');
          if (conversionSettings) {
            const rates = JSON.parse(conversionSettings.text);
            setConversionRates(rates);
          }
        }
      } catch (err) {
        console.error('Error fetching settings:', err);
      }
    };
    fetchSettings();
  }, []);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('full_name, balance')
          .eq('id', session.user.id)
          .single();

        if (error) throw error;
        setProfile(data);
      } catch (error) {
        console.error('Error fetching profile:', error);
      }
    }

    fetchProfile();
  }, [session.user.id]);

  // Update network when asset changes
  useEffect(() => {
    if (cryptoMethods.length > 0 && cryptoAsset) {
      const availableNetworks = cryptoMethods.filter(m => m.asset === cryptoAsset).map(m => m.network);
      if (availableNetworks.length > 0 && !availableNetworks.includes(network)) {
        setNetwork(availableNetworks[0]);
      }
    }
  }, [cryptoAsset, cryptoMethods]);

  const currentCryptoMethod = cryptoMethods.find(m => m.asset === cryptoAsset && m.network === network);

  const handleCopy = () => {
    if (currentCryptoMethod?.address) {
      navigator.clipboard.writeText(currentCryptoMethod.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCryptoSubmit = async () => {
    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('transactions').insert([
        {
          user_id: session.user.id,
          type: 'deposit',
          amount: 0, // Pending amount, admin updates it later
          strategy: cryptoAsset,
          status: 'pending'
        }
      ]);
      if (error) throw error;
      setIsSuccess(true);
    } catch (error) {
      console.error('Error submitting deposit:', error);
      alert('Failed to submit deposit request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const minInr = upiMinDeposit * upiRate;
      
      if (Number(upiAmount) < minInr) {
        alert(`Minimum deposit amount is ${upiMinDeposit} USDT (₹${minInr.toFixed(0)})`);
        setIsSubmitting(false);
        return;
      }

      const { error } = await supabase.from('transactions').insert([
        {
          user_id: session.user.id,
          type: 'deposit',
          amount: Number(upiAmount),
          strategy: 'INR',
          status: 'pending'
        }
      ]);
      if (error) throw error;
      setIsSuccess(true);
    } catch (error) {
      console.error('Error submitting deposit:', error);
      alert('Failed to submit deposit request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const userCountry = session?.user?.user_metadata?.country || '';
  const isIndia = userCountry.toLowerCase().includes('india');

  if (isSuccess) {
    return (
      <DashboardLayout session={session}>
        <div className="max-w-2xl mx-auto flex flex-col items-center justify-center py-20">
          <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6">
            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
          </div>
          <h2 className="text-3xl font-display font-bold text-white mb-4">Deposit Request Submitted</h2>
          <p className="text-gray-400 text-center mb-8">
            Your deposit request has been received. 
            Funds will be credited to your account once verified.
          </p>
          <button 
            onClick={() => navigate('/dashboard')}
            className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-3 px-8 rounded-xl transition-all"
          >
            Back to Dashboard
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout session={session}>
      <div className="max-w-3xl mx-auto space-y-8">
        <button 
          onClick={() => navigate('/dashboard')}
          className="text-gray-400 hover:text-white flex items-center space-x-2 transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>

        <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-8 md:p-10">
          <h1 className="text-3xl font-display font-bold text-white mb-2">Deposit Funds</h1>
          <p className="text-gray-400 mb-8">Add funds to your account to start trading.</p>

          {/* Method Selection */}
          <div className="flex space-x-4 mb-8">
            <button
              onClick={() => setMethod('CRYPTO')}
              className={`flex-1 flex items-center justify-center space-x-2 py-4 rounded-xl border transition-all ${
                method === 'CRYPTO' 
                  ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500' 
                  : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
              }`}
            >
              <Wallet className="w-5 h-5" />
              <span className="font-medium">Crypto Deposit</span>
            </button>
            
            {isIndia && (
              <button
                onClick={() => setMethod('UPI')}
                className={`flex-1 flex items-center justify-center space-x-2 py-4 rounded-xl border transition-all ${
                  method === 'UPI' 
                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500' 
                    : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                }`}
              >
                <Smartphone className="w-5 h-5" />
                <span className="font-medium">UPI Deposit</span>
              </button>
            )}
          </div>

          {method === 'CRYPTO' ? (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Asset Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Select Asset</label>
                  <select 
                    value={cryptoAsset}
                    onChange={(e) => setCryptoAsset(e.target.value)}
                    className="w-full bg-[#050505] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors appearance-none"
                  >
                    {Array.from(new Set(cryptoMethods.map(m => m.asset))).map(asset => (
                      <option key={asset as string} value={asset as string}>{asset as string}</option>
                    ))}
                  </select>
                </div>

                {/* Network Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Select Network</label>
                  <select 
                    value={network}
                    onChange={(e) => setNetwork(e.target.value)}
                    className="w-full bg-[#050505] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors appearance-none"
                  >
                    {cryptoMethods.filter(m => m.asset === cryptoAsset).map(net => (
                      <option key={net.network} value={net.network}>{net.network}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col items-center text-center space-y-6">
                <div className="w-48 h-48 bg-white rounded-xl p-4 flex items-center justify-center overflow-hidden">
                  {/* QR Code Image */}
                  {currentCryptoMethod?.qrCode ? (
                    <img 
                      src={currentCryptoMethod.qrCode} 
                      alt={`QR Code for ${cryptoAsset} on ${network}`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-gray-400">
                      <QrCode className="w-16 h-16 mb-2 text-black/20" />
                      <span className="text-xs text-black/50 font-medium">QR Code Placeholder</span>
                    </div>
                  )}
                </div>
                
                <div className="w-full">
                  <label className="block text-sm font-medium text-gray-400 mb-2 text-left">Deposit Address</label>
                  <div className="flex items-center space-x-2">
                    <input 
                      type="text" 
                      readOnly
                      value={currentCryptoMethod?.address || 'Address not available'}
                      className="flex-1 bg-[#050505] border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm"
                    />
                    <button 
                      onClick={handleCopy}
                      className="bg-white/10 hover:bg-white/20 p-3 rounded-xl transition-colors text-white"
                      title="Copy Address"
                    >
                      {copied ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="w-full bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 text-left">
                  <h4 className="text-yellow-500 font-medium mb-1 text-sm">Important</h4>
                  <ul className="text-yellow-500/80 text-xs space-y-1 list-disc pl-4">
                    <li>Send only {cryptoAsset} to this deposit address.</li>
                    <li>Ensure the network is {network}.</li>
                    <li>Deposits are automatically credited after network confirmations.</li>
                  </ul>
                </div>

                <button 
                  onClick={handleCryptoSubmit}
                  disabled={isSubmitting}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/50 text-black font-bold py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:shadow-[0_0_30px_rgba(16,185,129,0.4)]"
                >
                  {isSubmitting ? 'Submitting...' : 'I Have Paid'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleUpiSubmit} className="space-y-6">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col items-center text-center space-y-6">
                <div className="w-48 h-48 bg-white rounded-xl p-4 flex items-center justify-center">
                  {upiQr ? (
                    <img src={upiQr} alt="UPI QR Code" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <QrCode className="w-full h-full text-black" />
                  )}
                </div>
                <div className="text-white font-medium">
                  Scan QR or pay to: <span className="text-emerald-400 font-mono">{upiId}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Amount Sent (INR)</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="text-gray-500 font-medium">₹</span>
                  </div>
                  <input 
                    type="number" 
                    required
                    min={upiMinDeposit * upiRate}
                    step="1"
                    value={upiAmount}
                    onChange={(e) => setUpiAmount(e.target.value)}
                    placeholder={(upiMinDeposit * upiRate).toString()}
                    className="w-full bg-[#050505] border border-white/10 rounded-xl pl-8 pr-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
                {upiAmount && Number(upiAmount) > 0 && (
                  <p className="text-sm text-emerald-400 mt-2 font-medium">
                    Estimated received: ~{(Number(upiAmount) / upiRate).toFixed(2)} USDT
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-2">Minimum deposit: {upiMinDeposit} USDT (₹{upiMinDeposit * upiRate})</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">UTR / Reference Number</label>
                <input 
                  type="text" 
                  required
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  placeholder="Enter 12-digit UTR number"
                  className="w-full bg-[#050505] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              <button 
                type="submit"
                disabled={isSubmitting || !upiAmount || !utrNumber}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-4 px-8 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:shadow-[0_0_30px_rgba(16,185,129,0.4)]"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Deposit Request'}
              </button>
            </form>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
