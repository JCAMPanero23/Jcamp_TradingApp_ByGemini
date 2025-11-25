import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import StrategyBuilder from './components/StrategyBuilder';
import Backtester from './components/Backtester';
import { LayoutDashboard, Network, Settings, Cpu, BarChart2 } from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'strategy' | 'backtest'>('dashboard');

  return (
    <div className="flex h-screen w-screen bg-slate-950 text-slate-200 overflow-hidden">
      
      {/* Sidebar Navigation */}
      <nav className="w-16 lg:w-20 bg-slate-900 border-r border-slate-800 flex flex-col items-center py-6 gap-6 z-20">
        <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-4">
          <Network className="w-6 h-6 text-white" />
        </div>
        
        <NavItem 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
            icon={<LayoutDashboard className="w-6 h-6" />} 
            label="Dash" 
        />
        <NavItem 
            active={activeTab === 'strategy'} 
            onClick={() => setActiveTab('strategy')} 
            icon={<Cpu className="w-6 h-6" />} 
            label="Brain" 
        />
        <NavItem 
            active={activeTab === 'backtest'} 
            onClick={() => setActiveTab('backtest')} 
            icon={<BarChart2 className="w-6 h-6" />} 
            label="Test" 
        />
        
        <div className="mt-auto">
             <NavItem active={false} onClick={() => {}} icon={<Settings className="w-6 h-6" />} label="Config" />
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 h-full overflow-hidden p-4 relative">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-slate-950 to-slate-950 pointer-events-none" />
        
        <div className="relative z-10 h-full">
            {activeTab === 'dashboard' && <Dashboard />}
            {activeTab === 'strategy' && <StrategyBuilder />}
            {activeTab === 'backtest' && <Backtester />}
        </div>
      </main>
    </div>
  );
};

const NavItem = ({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) => (
    <button 
        onClick={onClick}
        className={`flex flex-col items-center gap-1 w-full p-2 transition-all relative
            ${active ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'}
        `}
    >
        {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-indigo-500 rounded-r-full" />}
        {icon}
        <span className="text-[10px] font-medium">{label}</span>
    </button>
);

export default App;