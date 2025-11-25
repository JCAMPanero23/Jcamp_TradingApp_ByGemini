import React, { useState } from 'react';
import { MarketSymbol, BacktestResult } from '../types';
import { Play, TrendingUp, Calendar, BarChart2, AlertCircle, CheckSquare, Square } from 'lucide-react';
import { bridgeService } from '../services/bridgeService';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const Backtester: React.FC = () => {
    const config = bridgeService.getConfig();
    const [selectedSymbols, setSelectedSymbols] = useState<string[]>(['EURUSD']);
    const [duration, setDuration] = useState(30);
    const [startDate, setStartDate] = useState('2023-01-01');
    const [endDate, setEndDate] = useState('2023-02-01');
    const [isRunning, setIsRunning] = useState(false);
    const [result, setResult] = useState<BacktestResult | null>(null);

    const toggleSymbol = (sym: string) => {
        if (selectedSymbols.includes(sym)) {
            setSelectedSymbols(selectedSymbols.filter(s => s !== sym));
        } else {
            setSelectedSymbols([...selectedSymbols, sym]);
        }
    };

    const runBacktest = async () => {
        if (selectedSymbols.length === 0) return;
        setIsRunning(true);
        setResult(null);
        // Calculate days from dates approx
        const d1 = new Date(startDate).getTime();
        const d2 = new Date(endDate).getTime();
        const days = Math.max(1, Math.floor((d2 - d1) / (1000 * 3600 * 24)));
        
        const data = await bridgeService.runBacktest(selectedSymbols, days, startDate, endDate);
        setResult(data);
        setIsRunning(false);
    };

    return (
        <div className="h-full grid grid-cols-12 gap-6 overflow-y-auto p-1">
            {/* Configuration Panel */}
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
                <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
                    <div className="flex items-center gap-2 mb-6 border-b border-slate-700 pb-4">
                        <BarChart2 className="w-5 h-5 text-indigo-400" />
                        <h2 className="text-lg font-bold text-white">Backtest Portfolio</h2>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="block text-xs text-slate-500 uppercase font-bold mb-2">Select Assets</label>
                            <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-1">
                                {config.activePairs.concat(['BTCUSD', 'ETHUSD', 'SP500']).map(pair => (
                                    <div 
                                        key={pair}
                                        onClick={() => toggleSymbol(pair)}
                                        className={`flex items-center gap-2 p-2 rounded cursor-pointer border ${
                                            selectedSymbols.includes(pair) 
                                            ? 'bg-indigo-900/30 border-indigo-500 text-white' 
                                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                                        }`}
                                    >
                                        {selectedSymbols.includes(pair) ? <CheckSquare className="w-4 h-4 text-indigo-400"/> : <Square className="w-4 h-4"/>}
                                        <span className="text-sm">{pair}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs text-slate-500 uppercase font-bold mb-2">Start Date</label>
                                <input 
                                    type="date" 
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded p-2 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-slate-500 uppercase font-bold mb-2">End Date</label>
                                <input 
                                    type="date" 
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded p-2 text-sm"
                                />
                            </div>
                        </div>

                        <div className="pt-2">
                            <button 
                                onClick={runBacktest}
                                disabled={isRunning || selectedSymbols.length === 0}
                                className={`w-full py-3 rounded font-bold flex items-center justify-center gap-2 transition-all ${
                                    isRunning || selectedSymbols.length === 0
                                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/20'
                                }`}
                            >
                                {isRunning ? (
                                    <>Running Portfolio Sim...</>
                                ) : (
                                    <><Play className="w-4 h-4" /> Start Backtest</>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="bg-indigo-900/20 border border-indigo-500/30 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-indigo-200 leading-relaxed">
                            Simulates portfolio performance with correlation checks.
                            Includes slippage, swap rates, and commission models.
                        </p>
                    </div>
                </div>
            </div>

            {/* Results Panel */}
            <div className="col-span-12 lg:col-span-8 flex flex-col gap-6 h-full min-h-0">
                {result ? (
                    <>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            <ResultCard label="Net Profit" value={`$${result.netProfit.toFixed(2)}`} color={result.netProfit > 0 ? "text-emerald-400" : "text-rose-400"} />
                            <ResultCard label="Win Rate" value={`${result.winRate.toFixed(1)}%`} color="text-blue-400" />
                            <ResultCard label="Profit Factor" value={result.profitFactor.toFixed(2)} color="text-yellow-400" />
                            <ResultCard label="Max Drawdown" value={`${result.maxDrawdown.toFixed(1)}%`} color="text-rose-400" />
                        </div>

                        <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 flex-1 flex flex-col min-h-[300px]">
                            <h3 className="text-sm font-bold text-slate-400 mb-4 flex items-center gap-2">
                                <TrendingUp className="w-4 h-4" /> Portfolio Equity Curve
                            </h3>
                            <div className="flex-1 w-full min-h-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={result.equityCurve}>
                                        <defs>
                                            <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                                        <XAxis dataKey="time" stroke="#475569" tick={{fontSize: 10}} />
                                        <YAxis stroke="#475569" tick={{fontSize: 10}} domain={['auto', 'auto']} />
                                        <Tooltip 
                                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }}
                                            itemStyle={{ color: '#818cf8' }}
                                        />
                                        <Area type="monotone" dataKey="value" stroke="#6366f1" fillOpacity={1} fill="url(#colorEquity)" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-600 border border-dashed border-slate-800 rounded-lg">
                        <BarChart2 className="w-16 h-16 opacity-20 mb-4" />
                        <p>Select assets and click Start to run simulation</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const ResultCard = ({ label, value, color }: { label: string, value: string, color: string }) => (
    <div className="bg-slate-900 border border-slate-700 rounded-lg p-4">
        <div className="text-xs text-slate-500 uppercase font-medium">{label}</div>
        <div className={`text-xl font-bold font-mono mt-1 ${color}`}>{value}</div>
    </div>
);

export default Backtester;