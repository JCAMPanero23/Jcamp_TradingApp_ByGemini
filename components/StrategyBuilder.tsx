import React, { useState } from 'react';
import { StrategyRule } from '../types';
import { Sparkles, Code, Play, Save, Cpu, Eye, EyeOff } from 'lucide-react';
import { generateMQL5Code } from '../services/geminiService';

const StrategyBuilder: React.FC = () => {
  const [rules, setRules] = useState<StrategyRule[]>([
    { id: '1', indicator: 'RSI(14)', operator: '<', value: 30, action: 'BUY', isExposed: true, paramName: 'RSI_Oversold' },
    { id: '2', indicator: 'MACD', operator: '>', value: 'Signal', action: 'SELL', isExposed: false }
  ]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const toggleExposure = (id: string) => {
      setRules(rules.map(r => r.id === id ? { ...r, isExposed: !r.isExposed } : r));
  };

  const handleAiGenerate = async () => {
      if (!aiPrompt) return;
      setIsGenerating(true);
      const code = await generateMQL5Code(aiPrompt);
      setGeneratedCode(code);
      setIsGenerating(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
      {/* Visual Builder */}
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-4">
            <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-bold text-white">Logic Engine</h2>
            </div>
            <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded text-sm flex items-center gap-2 transition-colors">
                <Save className="w-4 h-4" /> Save Strategy
            </button>
        </div>

        <div className="space-y-3 overflow-y-auto flex-1 pr-2">
            {rules.map((rule, idx) => (
                <div key={rule.id} className="bg-slate-800 p-4 rounded border border-slate-700 flex items-center gap-3">
                    <span className="text-slate-500 font-mono text-xs">#{idx + 1}</span>
                    <div className="flex-1 flex items-center gap-2 bg-slate-950 p-2 rounded">
                        <span className="text-yellow-400 font-mono text-sm">IF</span>
                        <span className="bg-slate-800 px-2 py-1 rounded text-cyan-300 text-sm font-medium">{rule.indicator}</span>
                        <span className="text-slate-400">{rule.operator}</span>
                        <span className="bg-slate-800 px-2 py-1 rounded text-emerald-300 text-sm font-medium">{rule.value}</span>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-950 p-2 rounded">
                        <span className="text-yellow-400 font-mono text-sm">THEN</span>
                        <span className={`font-bold px-2 py-1 rounded text-xs ${
                            rule.action === 'BUY' ? 'bg-emerald-900 text-emerald-300' : 'bg-rose-900 text-rose-300'
                        }`}>
                            {rule.action}
                        </span>
                    </div>
                    <button 
                        onClick={() => toggleExposure(rule.id)}
                        className={`p-2 rounded hover:bg-slate-700 ${rule.isExposed ? 'text-indigo-400' : 'text-slate-600'}`}
                        title={rule.isExposed ? "Parameter Exposed in Settings" : "Parameter Hidden"}
                    >
                        {rule.isExposed ? <Eye className="w-4 h-4"/> : <EyeOff className="w-4 h-4"/>}
                    </button>
                </div>
            ))}
            <button className="w-full py-2 border border-dashed border-slate-600 text-slate-400 rounded hover:bg-slate-800 hover:text-white transition-colors text-sm">
                + Add Logic Block
            </button>
        </div>
      </div>

      {/* AI Assistant & Code Preview */}
      <div className="bg-slate-900 border border-slate-700 rounded-lg flex flex-col overflow-hidden">
        <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
            <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <h3 className="font-semibold text-slate-200">AI Code Generator</h3>
            </div>
            <span className="text-xs text-slate-500 bg-slate-900 px-2 py-1 rounded border border-slate-700">Gemini 2.5 Flash</span>
        </div>

        <div className="p-4 flex flex-col gap-4 flex-1">
            <div className="relative">
                <textarea 
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Describe your strategy in plain English (e.g., 'Buy when the 50-day SMA crosses above the 200-day SMA and RSI is oversold')..."
                    className="w-full h-24 bg-slate-950 border border-slate-700 rounded p-3 text-sm text-slate-300 focus:outline-none focus:border-purple-500 resize-none"
                />
                <button 
                    onClick={handleAiGenerate}
                    disabled={isGenerating || !aiPrompt}
                    className="absolute bottom-3 right-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white p-2 rounded shadow-lg transition-colors"
                >
                    {isGenerating ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Sparkles className="w-4 h-4" />}
                </button>
            </div>

            <div className="flex-1 bg-slate-950 border border-slate-700 rounded p-4 font-mono text-xs overflow-auto relative group">
                {generatedCode ? (
                    <pre className="text-green-400 whitespace-pre-wrap">{generatedCode}</pre>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-600 gap-2">
                        <Code className="w-8 h-8 opacity-50" />
                        <p>Generated MQL5 code will appear here</p>
                    </div>
                )}
                {generatedCode && (
                    <button className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 bg-slate-800 text-slate-300 px-2 py-1 rounded text-xs border border-slate-600 hover:bg-slate-700">
                        Copy to Clipboard
                    </button>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default StrategyBuilder;