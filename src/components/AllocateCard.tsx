import React, { useState, useEffect } from 'react';
import { ChevronDown, Info, ArrowRightLeft } from 'lucide-react';
import { useCurrency } from '../contexts/CurrencyContext';
import { supabase } from '../supabaseClient';

const availableStrategies = [
  { id: 'steady', name: 'Steady Yield Engine', apy: 10.25, risk: 'Low' },
  { id: 'momentum', name: 'Crypto Momentum', apy: 20.0, risk: 'Medium' },
  { id: 'alpha', name: 'Commodity Alpha', apy: 35.0, risk: 'High' },
];

export default function AllocateCard({ balance = 0 }: { balance?: number }) {
  const { formatCurrency, currency } = useCurrency();
  const [mode, setMode] = useState<'allocate' | 'withdraw'>('allocate');
  const [amount, setAmount] = useState<string>('');
  const [percentage, setPercentage] = useState<number>(0);
  const [isStrategyDropdownOpen, setIsStrategyDropdownOpen] = useState(false);

  const [strategies, setStrategies] = useState<any[]>(availableStrategies);
  const [selectedStrategy, setSelectedStrategy] = useState<any>(availableStrategies[0]);

  useEffect(() => {
    const fetchSettingsAndLogs = async () => {
      try {
        // Fetch dynamic strategies
        const { data: settingsData, error: settingsError } = await supabase
          .from('support_messages')
          .select('text')
          .eq('sender', 'system_settings_strategies')
          .order('created_at', { ascending: false })
          .limit(1);

        let currentStrategies = [...availableStrategies];
        if (!settingsError && settingsData && settingsData.length > 0) {
          const parsedStrats = JSON.parse(settingsData[0].text);
          if (parsedStrats && parsedStrats.length > 0) {
            currentStrategies = parsedStrats.map((s: any) => ({
              id: s.id,
              name: s.name,
              apy: parseFloat(s.apy) || 0,
              risk: s.risk,
              color: s.color
            }));
          }
        }

        // Fetch trade logs
        const { data: logsData, error: logsError } = await supabase
          .from('support_messages')
          .select('text')
          .eq('sender', 'trade_log');

        if (!logsError && logsData && logsData.length > 0) {
          const strategyStats: Record<string, { margin: number, profit: number }> = {};
          currentStrategies.forEach(s => { strategyStats[s.id] = { margin: 0, profit: 0 }; });

          logsData.forEach(log => {
            try {
              const logData = JSON.parse(log.text);
              if (strategyStats[logData.strategyId]) {
                strategyStats[logData.strategyId].margin += Number(logData.margin);
                strategyStats[logData.strategyId].profit += Number(logData.profit);
              }
            } catch (e) {}
          });

          currentStrategies = currentStrategies.map(strat => {
            const stats = strategyStats[strat.id];
            if (stats && stats.margin > 0) {
              const rawReturn = (stats.profit / stats.margin) * 100;
              return { ...strat, apy: Math.max(strat.apy, parseFloat(rawReturn.toFixed(2))) };
            }
            return strat;
          });
        }

        setStrategies(currentStrategies);
        setSelectedStrategy(currentStrategies[0]);
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };
    fetchSettingsAndLogs();
  }, []);

  const assetIcon = currency === 'USD' ? '💵' : currency === 'EUR' ? '💶' : '💷';

  // Update amount when percentage changes
  useEffect(() => {
    if (percentage > 0) {
      const calculatedAmount = (balance * (percentage / 100)).toFixed(2);
      // Remove trailing zeros after decimal
      setAmount(parseFloat(calculatedAmount).toString());
    } else if (percentage === 0 && amount !== '') {
      // Only clear if it was set by percentage
      // setAmount('');
    }
  }, [percentage, balance]);

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '' || /^\d*\.?\d*$/.test(val)) {
      setAmount(val);
      // Update percentage based on amount
      const numVal = parseFloat(val);
      if (!isNaN(numVal) && balance > 0) {
        let newPct = (numVal / balance) * 100;
        if (newPct > 100) newPct = 100;
        setPercentage(newPct);
      } else {
        setPercentage(0);
      }
    }
  };

  const handleMax = () => {
    setPercentage(100);
    setAmount(balance.toString());
  };

  const estimatedYearlyYield = (parseFloat(amount || '0') * ((selectedStrategy?.apy || 0) / 100));
  const estimatedDailyYield = estimatedYearlyYield / 365;

  const handleConfirm = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    
    const numAmount = parseFloat(amount);
    if (mode === 'allocate' && numAmount < 100) return;
    if (mode === 'allocate' && numAmount > balance) {
      alert('Insufficient balance');
      return;
    }

    try {
      // Get current user session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const txType = mode === 'allocate' ? 'strategy_allocation' : 'strategy_withdrawal';
      
      // Insert transaction
      const { error: txError } = await supabase.from('transactions').insert([
        {
          user_id: session.user.id,
          type: txType,
          amount: numAmount,
          strategy: selectedStrategy.id,
          status: 'completed' // Auto-approve allocations
        }
      ]);

      if (txError) throw txError;

      // Update main balance
      const newBalance = mode === 'allocate' ? balance - numAmount : balance + numAmount;
      await supabase.from('profiles').update({ balance: newBalance }).eq('id', session.user.id);

      alert(`Successfully ${mode === 'allocate' ? 'allocated' : 'withdrawn'} ${numAmount} ${currency} ${mode === 'allocate' ? 'to' : 'from'} ${selectedStrategy.name}`);
      
      // Reset form
      setAmount('');
      setPercentage(0);
      
      // Reload page to reflect changes
      window.location.reload();
    } catch (error) {
      console.error('Error processing allocation:', error);
      alert('Failed to process request. Please try again.');
    }
  };

  return (
    <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 sm:p-8 w-full max-w-2xl mx-auto shadow-2xl relative">
      {/* Background Glow */}
      <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl -mr-20 -mt-20"></div>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4 sm:gap-0 relative z-10">
        <h2 className="text-2xl font-display font-bold text-white">Allocate Assets</h2>
        
        {/* Toggle */}
        <div className="flex bg-[#141414] p-1 rounded-xl border border-white/5">
          <button 
            onClick={() => setMode('allocate')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
              mode === 'allocate' 
                ? 'bg-[#2a2a2a] text-white shadow-md border border-white/10' 
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            Allocate
          </button>
          <button 
            onClick={() => setMode('withdraw')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
              mode === 'withdraw' 
                ? 'bg-[#2a2a2a] text-white shadow-md border border-white/10' 
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            Withdraw
          </button>
        </div>
      </div>

      {/* Strategy Selector */}
      <div className="mb-6 relative z-50">
        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Select Strategy</label>
        <div className="relative">
          <button 
            onClick={() => setIsStrategyDropdownOpen(!isStrategyDropdownOpen)}
            className="w-full bg-[#141414] border border-white/10 hover:border-white/20 rounded-2xl p-4 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center space-x-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                selectedStrategy?.color === 'emerald' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' :
                selectedStrategy?.color === 'blue' ? 'bg-blue-500/10 border-blue-500/20 text-blue-500' :
                'bg-orange-500/10 border-orange-500/20 text-orange-500'
              }`}>
                <ArrowRightLeft className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="font-bold text-white text-lg">{selectedStrategy?.name}</p>
                <p className="text-xs text-emerald-400 font-medium">{selectedStrategy?.apy}% APY • {selectedStrategy?.risk} Risk</p>
              </div>
            </div>
            <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${isStrategyDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {isStrategyDropdownOpen && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50">
              {strategies.map((strategy) => (
                <button
                  key={strategy.id}
                  onClick={() => {
                    setSelectedStrategy(strategy);
                    setIsStrategyDropdownOpen(false);
                  }}
                  className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors border-b border-white/5 last:border-0"
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                      strategy.color === 'emerald' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' :
                      strategy.color === 'blue' ? 'bg-blue-500/10 border-blue-500/20 text-blue-500' :
                      'bg-orange-500/10 border-orange-500/20 text-orange-500'
                    }`}>
                      <ArrowRightLeft className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-white">{strategy.name}</p>
                      <p className="text-xs text-gray-400">{strategy.risk} Risk</p>
                    </div>
                  </div>
                  <span className="text-emerald-400 font-bold">{strategy.apy}% APY</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Input Box */}
      <div className="bg-[#141414] border border-white/10 rounded-2xl p-4 sm:p-6 mb-6 relative z-10">
        <div className="flex justify-between items-center mb-2">
          <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Amount</label>
          <span className="text-sm text-gray-400 font-medium">
            Bal: {balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currency}
          </span>
        </div>
        
        <div className="flex items-center justify-between">
          <input 
            type="text" 
            value={amount}
            onChange={handleAmountChange}
            placeholder="0.00"
            className="bg-transparent text-4xl sm:text-5xl font-display font-bold text-white w-full focus:outline-none placeholder-gray-700"
          />
          
          <div className="flex items-center space-x-3 ml-4 flex-shrink-0">
            <button 
              onClick={handleMax}
              className="text-xs font-bold text-gray-300 bg-white/5 hover:bg-white/10 px-3 py-2 rounded-lg transition-colors border border-white/5"
            >
              MAX
            </button>
            
            <div className="flex items-center space-x-2 bg-[#2a2a2a] border border-white/10 px-4 py-2 rounded-xl">
              <span className="text-base">{assetIcon}</span>
              <span className="font-bold text-white">{currency}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Slider */}
      <div className="mb-8 relative z-10 px-2">
        <input 
          type="range" 
          min="0" 
          max="100" 
          value={percentage}
          onChange={(e) => setPercentage(Number(e.target.value))}
          className="w-full h-1.5 bg-[#2a2a2a] rounded-lg appearance-none cursor-pointer accent-white"
          style={{
            background: `linear-gradient(to right, white ${percentage}%, #2a2a2a ${percentage}%)`
          }}
        />
        <div className="flex justify-between items-center mt-3 text-xs font-bold text-gray-500">
          <span className={percentage === 0 ? 'text-white' : ''}>0%</span>
          <span className={percentage === 25 ? 'text-white' : ''}>25%</span>
          <span className={percentage === 50 ? 'text-white' : ''}>50%</span>
          <span className={percentage === 75 ? 'text-white' : ''}>75%</span>
          <span className={percentage === 100 ? 'text-white' : ''}>100%</span>
        </div>
      </div>

      {/* Extra Features / Summary */}
      <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 mb-8 relative z-10 space-y-3">
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-400 flex items-center">
            Estimated Daily Yield
            <Info className="w-3.5 h-3.5 ml-1.5 text-gray-500" />
          </span>
          <span className="text-emerald-400 font-bold">
            {amount ? `+${estimatedDailyYield.toFixed(4)} ${currency}` : '0.00'}
          </span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-400 flex items-center">
            Network Fee
            <Info className="w-3.5 h-3.5 ml-1.5 text-gray-500" />
          </span>
          <span className="text-white font-medium">~$2.50</span>
        </div>
      </div>

      {/* Action Button */}
      <button 
        onClick={handleConfirm}
        className={`w-full py-4 rounded-xl font-bold text-lg transition-all relative z-10 ${
          amount && parseFloat(amount) > 0 && (mode === 'withdraw' || parseFloat(amount) >= 100)
            ? 'bg-white text-black hover:bg-gray-200 shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:shadow-[0_0_30px_rgba(255,255,255,0.4)]' 
            : 'bg-[#2a2a2a] text-gray-500 cursor-not-allowed'
        }`}
        disabled={!amount || parseFloat(amount) <= 0 || (mode === 'allocate' && parseFloat(amount) < 100)}
      >
        {mode === 'allocate' && amount && parseFloat(amount) > 0 && parseFloat(amount) < 100 
          ? 'Minimum $100 Required' 
          : `Confirm ${mode === 'allocate' ? 'Allocation' : 'Withdrawal'}`}
      </button>
    </div>
  );
}
