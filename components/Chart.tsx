import React from 'react';
import { ComposedChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { Candle } from '../types';

interface ChartProps {
  data: Candle[];
  symbol: string;
}

const CandleChart: React.FC<ChartProps> = ({ data, symbol }) => {
  const formatTime = (time: number) => {
    return new Date(time).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' });
  };

  const processedData = data.map(d => ({
    ...d,
    // Bar needs [min, max] for body
    body: [Math.min(d.open, d.close), Math.max(d.open, d.close)],
    color: d.close > d.open ? '#10b981' : '#f43f5e'
  }));

  // IMPORTANT: The parent container must have a defined height (e.g. h-full, min-h-0)
  // for ResponsiveContainer to work correctly within Flex/Grid layouts.
  return (
    <div className="w-full h-full min-h-0 relative select-none">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={processedData}>
          <defs>
             <linearGradient id={`grad${symbol}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={symbol === 'BTCUSD' ? '#f59e0b' : '#3b82f6'} stopOpacity={0.2}/>
                <stop offset="95%" stopColor={symbol === 'BTCUSD' ? '#f59e0b' : '#3b82f6'} stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          <XAxis 
            dataKey="time" 
            tickFormatter={formatTime} 
            stroke="#475569" 
            tick={{fontSize: 10}}
            minTickGap={30}
            hide={data.length < 5}
          />
          <YAxis 
            domain={['auto', 'auto']} 
            orientation="right" 
            stroke="#475569"
            tick={{fontSize: 10}}
            width={50}
            tickFormatter={(val) => val.toFixed(symbol.includes('JPY') ? 2 : symbol === 'BTCUSD' ? 0 : 5)}
          />
          <Tooltip 
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const d = payload[0].payload as Candle;
                const isUp = d.close > d.open;
                return (
                  <div className="bg-slate-900 border border-slate-700 p-2 rounded shadow-xl text-xs z-50">
                    <div className="font-bold text-slate-300 mb-1">{formatTime(d.time)}</div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                      <span className="text-slate-500">Open:</span> <span className="text-right font-mono text-slate-300">{d.open.toFixed(5)}</span>
                      <span className="text-slate-500">High:</span> <span className="text-right font-mono text-emerald-400">{d.high.toFixed(5)}</span>
                      <span className="text-slate-500">Low:</span> <span className="text-right font-mono text-rose-400">{d.low.toFixed(5)}</span>
                      <span className="text-slate-500">Close:</span> <span className={`text-right font-mono ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}>{d.close.toFixed(5)}</span>
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          
          <Bar dataKey="body" stroke="none" isAnimationActive={false}>
            {processedData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
          
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default CandleChart;