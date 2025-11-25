import React, { useEffect, useState } from 'react';
import { Candle, LogMessage, MarketSymbol, AccountInfo, AppConfig, MarketAnalysis, CurrencyStrength, StrategyPerformance } from '../types';
import CandleChart from './Chart';
import BridgeConsole from './BridgeConsole';
import { bridgeService } from '../services/bridgeService';
import { TrendingUp, TrendingDown, DollarSign, Activity, PlayCircle, StopCircle, Zap, Grid, Maximize2, Settings, Gauge, Power, Layers, ShieldCheck, ShieldAlert, Download, Code } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';

interface ChartCardProps {
    symbol: string;
    data: Candle[];
    analysis: MarketAnalysis | undefined;
    config: AppConfig;
    selectedPair: string | 'ALL';
    setSelectedPair: (value: string | 'ALL') => void;
}

const ChartCard: React.FC<ChartCardProps> = ({ symbol, data, analysis, config, selectedPair, setSelectedPair }) => {
    const lastPrice = data.length > 0 ? data[data.length - 1].close : 0;
    const isUp = data.length > 1 ? data[data.length - 1].close >= data[data.length - 2].close : true;

    return (
      <div className="bg-slate-900 border border-slate-700 rounded-lg relative overflow-hidden flex flex-col min-h-0 h-full group shadow-lg">
          {/* Header */}
          <div className="absolute top-0 left-0 right-0 z-10 flex justify-between items-start p-3 bg-gradient-to-b from-slate-900/90 to-transparent">
              <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-100 text-sm">{symbol}<span className="text-slate-500 text-xs font-normal">{config.suffix}</span></span>
                    {analysis && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${
                            analysis.regime === 'TRENDING' ? 'border-purple-500 text-purple-400 bg-purple-500/10' : 'border-blue-500 text-blue-400 bg-blue-500/10'
                        }`}>
                            {analysis.regime}
                        </span>
                    )}
                  </div>
                  <div className={`text-xs font-mono flex items-center gap-1 mt-1 ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {lastPrice.toFixed(symbol.includes('JPY') ? 3 : 5)}
                  </div>
              </div>
              
               <button onClick={() => setSelectedPair(selectedPair === 'ALL' ? symbol : 'ALL')} className="opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 p-1.5 rounded hover:bg-slate-700 text-slate-400">
                    {selectedPair === 'ALL' ? <Maximize2 className="w-3 h-3"/> : <Grid className="w-3 h-3"/>}
               </button>
          </div>

          {/* Brain Status Overlay */}
          {analysis && (
            <div className="absolute top-12 left-3 z-10 space-y-1 opacity-80 pointer-events-none">
                <div className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Layers className="w-3 h-3"/>
                    <span>Strat: <span className="text-indigo-300 font-semibold">{analysis.activeStrategy}</span></span>
                </div>
                 <div className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Power className="w-3 h-3"/>
                    <span>ADX: <span className="text-slate-300 font-mono">{analysis.adx.toFixed(1)}</span></span>
                </div>
            </div>
          )}

          <div className="flex-1 mt-4 min-h-0">
            <CandleChart data={data} symbol={symbol} />
          </div>

          <div className="p-2 border-t border-slate-800 grid grid-cols-2 gap-2 bg-slate-900/50">
             <button 
                onClick={() => bridgeService.sendOrder(symbol + config.suffix, 'BUY', 0.1, 'Manual')} 
                className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 py-1.5 rounded text-xs font-bold transition-colors border border-emerald-500/20"
            >
                BUY
             </button>
             <button 
                onClick={() => bridgeService.sendOrder(symbol + config.suffix, 'SELL', 0.1, 'Manual')} 
                className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 py-1.5 rounded text-xs font-bold transition-colors border border-rose-500/20"
            >
                SELL
             </button>
          </div>
      </div>
    );
};

const Dashboard: React.FC = () => {
  const [config, setConfig] = useState<AppConfig>(bridgeService.getConfig());
  
  const [marketData, setMarketData] = useState<Record<string, Candle[]>>({});
  const [analysisData, setAnalysisData] = useState<Record<string, MarketAnalysis>>({});
  const [csm, setCsm] = useState<CurrencyStrength[]>([]);
  const [logs, setLogs] = useState<LogMessage[]>([]);
  const [stats, setStats] = useState<StrategyPerformance[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedPair, setSelectedPair] = useState<string | 'ALL'>('ALL');
  const [showSettings, setShowSettings] = useState(false);
  
  const [account, setAccount] = useState<AccountInfo>({
      balance: 50000,
      equity: 50000,
      margin: 0,
      freeMargin: 50000,
      profit: 0,
      dailyDrawdown: 0
  });

  // Equity History for mini-chart
  const [equityHistory, setEquityHistory] = useState<{time: string, value: number}[]>([]);

  // Init Data Structures on Load
  useEffect(() => {
      const initialData: Record<string, Candle[]> = {};
      config.activePairs.forEach(p => initialData[p] = []);
      setMarketData(initialData);
  }, []);

  useEffect(() => {
    const unsubMarket = bridgeService.subscribeToMarket(({ symbol, candle, analysis }) => {
      setMarketData((prev) => {
        const currentSeries = prev[symbol] || [];
        const newSeries = [...currentSeries, candle];
        return {
          ...prev,
          [symbol]: newSeries.slice(-60)
        };
      });

      setAnalysisData(prev => ({
          ...prev,
          [symbol]: analysis
      }));
    });

    const unsubAccount = bridgeService.subscribeToAccount((info) => {
        setAccount(info);
        setEquityHistory(prev => {
            const now = new Date().toLocaleTimeString();
            const newHist = [...prev, { time: now, value: info.equity }];
            return newHist.slice(-50); // Keep last 50 points
        });
    });

    const unsubPerformance = bridgeService.subscribeToPerformance((s) => setStats(s));

    const unsubCsm = bridgeService.subscribeToCSM((data) => {
        setCsm(data);
    });

    const unsubLogs = bridgeService.subscribeToLogs((log) => {
        setLogs(prev => [...prev, log]);
    });

    return () => {
      unsubMarket();
      unsubCsm();
      unsubLogs();
      unsubAccount();
      unsubPerformance();
      bridgeService.stopSimulation();
    };
  }, []);

  const toggleBridge = () => {
      if (isRunning) {
          bridgeService.stopSimulation();
          bridgeService.emitLog({
              id: crypto.randomUUID(),
              timestamp: new Date().toLocaleTimeString(),
              source: 'SYSTEM',
              message: 'Bridge Disconnected',
              type: 'info'
          })
      } else {
          bridgeService.startSimulation();
      }
      setIsRunning(!isRunning);
  };

  const handleSaveSettings = () => {
      bridgeService.updateConfig(config);
      // Reset Data buffers
      const initialData: Record<string, Candle[]> = {};
      config.activePairs.forEach(p => initialData[p] = []);
      setMarketData(initialData);
      setShowSettings(false);
  };

  const handleDownloadBridge = () => {
      const code = bridgeService.generateBridgePythonScript();
      const blob = new Blob([code], { type: 'text/x-python' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bridge.py';
      a.click();
      URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col gap-4">
      
      {/* Top Bar Stats & Brain Monitor */}
      <div className="flex-none flex flex-col xl:flex-row gap-4 h-auto">
        
        {/* Account Stats & Equity Curve */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 h-24">
            <StatCard label="Balance" value={`$${account.balance.toFixed(0)}`} icon={<DollarSign className="w-4 h-4 text-slate-400"/>} />
            <div className="bg-slate-900 border border-slate-700 rounded-lg p-3 flex flex-col justify-between relative overflow-hidden">
                <div className="flex justify-between items-center z-10">
                    <span className="text-xs text-slate-500 font-medium uppercase">Equity</span>
                    <Activity className="w-4 h-4 text-emerald-400"/>
                </div>
                <div className="text-lg font-bold font-mono text-emerald-400 z-10">${account.equity.toFixed(2)}</div>
                <div className="absolute inset-0 opacity-20 mt-4 ml-[-10px]">
                    <ResponsiveContainer width="110%" height="100%">
                        <AreaChart data={equityHistory}>
                            <Area type="monotone" dataKey="value" stroke="#34d399" fill="#34d399" strokeWidth={2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
            
            {/* Drawdown Monitor */}
            <div className={`bg-slate-900 border rounded-lg p-3 flex items-center gap-3 h-full transition-colors ${
                account.dailyDrawdown > 3 ? 'border-rose-500/50 bg-rose-900/10' : 'border-slate-700'
            }`}>
                <div className={`p-2 rounded-lg ${account.dailyDrawdown > 3 ? 'bg-rose-500/20 text-rose-500' : 'bg-slate-800 text-slate-400'}`}>
                    {account.dailyDrawdown > 3 ? <ShieldAlert className="w-4 h-4"/> : <ShieldCheck className="w-4 h-4"/>}
                </div>
                <div>
                    <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">Daily DD</div>
                    <div className={`text-lg font-bold font-mono ${account.dailyDrawdown > 3 ? 'text-rose-400' : 'text-slate-200'}`}>
                        {account.dailyDrawdown.toFixed(2)}% <span className="text-xs text-slate-500">/ {config.protection.maxDailyDrawdown}%</span>
                    </div>
                </div>
            </div>
        </div>

        {/* CSM & Strategy Tally */}
        <div className="flex-1 flex gap-4 h-24">
            {/* CSM Widget */}
            <div className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 flex flex-col justify-center min-w-[200px]">
                <div className="flex items-center gap-2 mb-2 px-2">
                    <Gauge className="w-4 h-4 text-indigo-400"/>
                    <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Currency Strength</span>
                </div>
                <div className="flex items-end justify-between px-2 gap-2 h-8">
                    {csm.map((c) => (
                        <div key={c.currency} className="flex flex-col items-center gap-1 flex-1">
                            <div className="w-full bg-slate-800 rounded-sm h-full relative overflow-hidden">
                                <div 
                                    className={`absolute bottom-0 w-full transition-all duration-500 ${
                                        c.score > 70 ? 'bg-emerald-500' : c.score < 30 ? 'bg-rose-500' : 'bg-blue-500'
                                    }`} 
                                    style={{ height: `${c.score}%` }} 
                                />
                            </div>
                            <span className="text-[10px] font-mono font-bold text-slate-300">{c.currency}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Strategy Tally */}
            <div className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 overflow-y-auto">
                 <div className="flex items-center gap-2 mb-1 px-1">
                    <Layers className="w-3 h-3 text-indigo-400"/>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Strategy Tally</span>
                </div>
                <div className="space-y-1">
                    {stats.map(s => (
                        <div key={s.name} className="flex justify-between items-center text-[10px] bg-slate-800/50 p-1 rounded px-2">
                            <span className="text-slate-300">{s.name}</span>
                            <div className="flex gap-2 font-mono">
                                <span className="text-emerald-400">{s.wins}W</span>
                                <span className="text-rose-400">{s.losses}L</span>
                                <span className={`${s.rMultiples > 0 ? 'text-blue-400' : 'text-slate-400'}`}>{s.rMultiples.toFixed(1)}R</span>
                            </div>
                        </div>
                    ))}
                    {stats.length === 0 && <div className="text-[10px] text-slate-600 text-center mt-2">No Trades Yet</div>}
                </div>
            </div>
        </div>

        {/* Controls */}
        <div className="flex gap-2 min-w-[160px] h-24">
            <div className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-3 flex flex-col justify-between">
                <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">Bridge</span>
                    <Settings 
                        className="w-4 h-4 text-slate-500 hover:text-slate-300 cursor-pointer" 
                        onClick={() => setShowSettings(true)}
                    />
                </div>
                <div className="flex items-center justify-between mt-1">
                     <span className={`text-sm font-bold ${isRunning ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {isRunning ? 'ON' : 'OFF'}
                    </span>
                    <button 
                        onClick={toggleBridge}
                        className={`p-2 rounded-full transition-all ${isRunning ? 'bg-rose-500/10 text-rose-500 hover:bg-rose-500/20' : 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'}`}
                    >
                        {isRunning ? <StopCircle className="w-6 h-6" /> : <PlayCircle className="w-6 h-6" />}
                    </button>
                </div>
            </div>
        </div>
      </div>

      {/* Main Chart Area */}
      <div className="flex-1 min-h-0 relative">
         {selectedPair === 'ALL' ? (
             <div className="grid grid-cols-2 grid-rows-2 gap-4 h-full">
                 {config.activePairs.slice(0, 4).map(pair => (
                     <div key={pair} className="min-h-0 relative">
                         <ChartCard 
                            symbol={pair} 
                            data={marketData[pair] || []}
                            analysis={analysisData[pair]}
                            config={config}
                            selectedPair={selectedPair}
                            setSelectedPair={setSelectedPair}
                         />
                     </div>
                 ))}
             </div>
         ) : (
             <ChartCard 
                symbol={selectedPair} 
                data={marketData[selectedPair] || []}
                analysis={analysisData[selectedPair]}
                config={config}
                selectedPair={selectedPair}
                setSelectedPair={setSelectedPair}
             />
         )}
      </div>

      {/* Bottom Panel: Bridge Console */}
      <div className="h-40 flex-none">
        <BridgeConsole logs={logs} />
      </div>

      {/* Settings Modal */}
      {showSettings && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center">
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 w-[500px] shadow-2xl max-h-[90vh] overflow-y-auto">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <Settings className="w-5 h-5 text-indigo-400"/> System Config
                    </h3>
                    <button onClick={handleDownloadBridge} className="text-xs bg-slate-800 hover:bg-slate-700 text-blue-400 px-3 py-1 rounded flex items-center gap-2 border border-slate-600">
                        <Download className="w-3 h-3"/> Download bridge.py
                    </button>
                  </div>
                  
                  <div className="space-y-6">
                      
                      {/* Connection */}
                      <div className="space-y-2">
                          <label className="text-xs text-slate-500 uppercase font-bold">Broker & Symbols</label>
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="text-[10px] text-slate-400">Suffix</label>
                                  <input 
                                    type="text" 
                                    value={config.suffix} 
                                    onChange={(e) => setConfig({...config, suffix: e.target.value})}
                                    placeholder="e.g. .sml"
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded p-2 text-sm"
                                  />
                              </div>
                              <div>
                                  <label className="text-[10px] text-slate-400">Risk per Trade (%)</label>
                                  <input 
                                    type="number" 
                                    value={config.risk.riskPerTrade} 
                                    onChange={(e) => setConfig({...config, risk: {...config.risk, riskPerTrade: parseFloat(e.target.value)}})}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded p-2 text-sm"
                                  />
                              </div>
                          </div>
                      </div>

                      {/* Regime Mapping */}
                      <div className="space-y-2">
                          <label className="text-xs text-slate-500 uppercase font-bold">Regime Strategy Mapping</label>
                          <div className="bg-slate-950 p-3 rounded border border-slate-700 space-y-3">
                              <div className="flex items-center justify-between">
                                  <span className="text-sm text-purple-400 font-bold">TRENDING (ADX {'>'} 25)</span>
                                  <select 
                                    value={config.regimeMap.TRENDING}
                                    onChange={(e) => setConfig({...config, regimeMap: {...config.regimeMap, TRENDING: e.target.value}})}
                                    className="bg-slate-900 border border-slate-700 rounded text-xs p-1"
                                  >
                                      <option value="Trend-Rider">Trend-Rider</option>
                                      <option value="Breakout-King">Breakout-King</option>
                                  </select>
                              </div>
                              <div className="flex items-center justify-between">
                                  <span className="text-sm text-blue-400 font-bold">RANGING (ADX {'<'} 25)</span>
                                  <select 
                                    value={config.regimeMap.RANGING}
                                    onChange={(e) => setConfig({...config, regimeMap: {...config.regimeMap, RANGING: e.target.value}})}
                                    className="bg-slate-900 border border-slate-700 rounded text-xs p-1"
                                  >
                                      <option value="Range-Rider">Range-Rider</option>
                                      <option value="Mean-Reversion">Mean-Reversion</option>
                                  </select>
                              </div>
                          </div>
                      </div>

                      {/* Trade Protection */}
                      <div className="space-y-2">
                          <label className="text-xs text-slate-500 uppercase font-bold flex items-center gap-2">
                              <ShieldCheck className="w-3 h-3"/> Protection
                          </label>
                          <div className="grid grid-cols-2 gap-3">
                              <div>
                                  <label className="text-[10px] text-slate-400">Max Daily DD (%)</label>
                                  <input 
                                    type="number" 
                                    value={config.protection.maxDailyDrawdown}
                                    onChange={(e) => setConfig({...config, protection: {...config.protection, maxDailyDrawdown: parseFloat(e.target.value)}})}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded p-2 text-sm"
                                  />
                              </div>
                              <div>
                                  <label className="text-[10px] text-slate-400">Max Spread (pips)</label>
                                  <input 
                                    type="number" 
                                    value={config.protection.maxSpread}
                                    onChange={(e) => setConfig({...config, protection: {...config.protection, maxSpread: parseFloat(e.target.value)}})}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded p-2 text-sm"
                                  />
                              </div>
                              <div className="flex items-center gap-2 mt-2">
                                  <input 
                                    type="checkbox" 
                                    checked={config.protection.trailingStop}
                                    onChange={(e) => setConfig({...config, protection: {...config.protection, trailingStop: e.target.checked}})}
                                    className="rounded bg-slate-800 border-slate-600"
                                  />
                                  <span className="text-sm text-slate-300">Use Trailing Stop</span>
                              </div>
                          </div>
                      </div>

                      <div className="pt-4 flex gap-3">
                          <button 
                            onClick={() => setShowSettings(false)}
                            className="flex-1 py-2 text-sm text-slate-400 hover:text-white"
                          >
                              Cancel
                          </button>
                          <button 
                            onClick={handleSaveSettings}
                            className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-2 rounded text-sm font-bold shadow-lg shadow-indigo-500/20"
                          >
                              Apply Configuration
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};

const StatCard = ({ label, value, highlight = false, icon }: { label: string, value: string, highlight?: boolean, icon: React.ReactNode }) => (
    <div className="bg-slate-900 border border-slate-700 rounded-lg p-3 flex items-center gap-3 h-full">
        <div className="p-2 bg-slate-800 rounded-lg">{icon}</div>
        <div>
            <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">{label}</div>
            <div className={`text-lg font-bold font-mono ${highlight ? 'text-emerald-400' : 'text-slate-200'}`}>{value}</div>
        </div>
    </div>
);

export default Dashboard;