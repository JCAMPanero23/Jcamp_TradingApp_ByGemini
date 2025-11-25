import { LogMessage, MarketSymbol, Candle, BacktestResult, AppConfig, MarketAnalysis, CurrencyStrength, AccountInfo, StrategyPerformance } from '../types';

class MockBridgeService {
  private listeners: ((data: { symbol: MarketSymbol, candle: Candle, analysis: MarketAnalysis }) => void)[] = [];
  private logListeners: ((log: LogMessage) => void)[] = [];
  private csmListeners: ((csm: CurrencyStrength[]) => void)[] = [];
  private accountListeners: ((info: AccountInfo) => void)[] = [];
  private performanceListeners: ((stats: StrategyPerformance[]) => void)[] = [];
  
  private intervalId: number | null = null;
  
  // Default Config
  private config: AppConfig = {
      suffix: '.sml',
      activePairs: ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD'],
      regimeMap: {
          TRENDING: 'Trend-Rider',
          RANGING: 'Range-Rider'
      },
      protection: {
          maxDailyDrawdown: 5.0,
          maxSpread: 3.0,
          trailingStop: true,
          trailingStep: 10,
          breakevenAfter: 1.5
      },
      risk: {
          riskPerTrade: 1.0,
          maxOpenTrades: 5
      }
  };

  private account: AccountInfo = {
      balance: 50000,
      equity: 50000,
      margin: 0,
      freeMargin: 50000,
      profit: 0,
      dailyDrawdown: 0
  };

  private strategyStats: Record<string, StrategyPerformance> = {
      'Trend-Rider': { name: 'Trend-Rider', trades: 0, wins: 0, losses: 0, rMultiples: 0 },
      'Range-Rider': { name: 'Range-Rider', trades: 0, wins: 0, losses: 0, rMultiples: 0 }
  };

  // State for pairs
  private prices: Record<string, number> = {
    'EURUSD': 1.0850,
    'GBPUSD': 1.2650,
    'USDJPY': 149.50,
    'AUDUSD': 0.6550
  };

  // Buffer ticks to form candles
  private currentCandles: Record<string, Partial<Candle>> = {};
  
  // Analysis State
  private marketRegimes: Record<string, { adx: number, rsi: number, maFast: number, maSlow: number }> = {};

  getConfig() { return this.config; }

  updateConfig(newConfig: AppConfig) {
      this.config = newConfig;
      // Initialize prices for new pairs if needed
      newConfig.activePairs.forEach(pair => {
          if (!this.prices[pair]) {
              this.prices[pair] = pair.includes('JPY') ? 145.00 : 1.1000;
          }
          if (!this.currentCandles[pair]) {
              this.currentCandles[pair] = {};
          }
          if (!this.marketRegimes[pair]) {
              this.marketRegimes[pair] = { adx: 20, rsi: 50, maFast: 0, maSlow: 0 };
          }
      });
      this.emitLog({
          id: crypto.randomUUID(),
          timestamp: new Date().toLocaleTimeString(),
          source: 'SYSTEM',
          message: `Config Updated. Protection: DD=${this.config.protection.maxDailyDrawdown}%`,
          type: 'info'
      });
  }

  startSimulation() {
    if (this.intervalId) return;

    // Init candles
    this.config.activePairs.forEach(p => {
        this.currentCandles[p] = {};
        this.marketRegimes[p] = { adx: Math.random() * 50, rsi: 50, maFast: this.prices[p], maSlow: this.prices[p] };
    });

    this.emitLog({
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString(),
      source: 'SYSTEM',
      message: 'Initializing ZeroMQ Context...',
      type: 'info'
    });

    setTimeout(() => {
        this.emitLog({
            id: crypto.randomUUID(),
            timestamp: new Date().toLocaleTimeString(),
            source: 'HAND',
            message: 'MT5 Bridge Connected. Brain Logic Active.',
            type: 'info'
        });
    }, 1000);

    this.intervalId = window.setInterval(() => {
      this.runCycle();
    }, 1000); 
  }

  private runCycle() {
      // 1. Update Market Prices & Regimes
      this.config.activePairs.forEach(symbol => {
          this.simulateMarket(symbol);
      });

      // 2. Calculate CSM
      const csm = this.calculateCSM();
      this.csmListeners.forEach(l => l(csm));

      // 3. Emit Account Info Update
      this.account.equity = this.account.balance + (Math.random() - 0.5) * 100; // Simulated Floating PL
      
      // Simulate Daily Drawdown Check
      const startOfDayEquity = 50000; 
      const currentDD = ((startOfDayEquity - this.account.equity) / startOfDayEquity) * 100;
      this.account.dailyDrawdown = Math.max(0, currentDD);
      
      if (this.account.dailyDrawdown >= this.config.protection.maxDailyDrawdown) {
          this.emitLog({
              id: crypto.randomUUID(),
              timestamp: new Date().toLocaleTimeString(),
              source: 'BRAIN',
              message: `CRITICAL: Max Daily Drawdown (${this.config.protection.maxDailyDrawdown}%) Breached! Halting Trading.`,
              type: 'error'
          });
      }

      this.accountListeners.forEach(l => l(this.account));
      this.performanceListeners.forEach(l => l(Object.values(this.strategyStats)));
  }

  private simulateMarket(symbol: MarketSymbol) {
    const volatility = symbol.includes('JPY') ? 0.05 : 0.0002;
    const change = (Math.random() - 0.5) * volatility;
    
    this.prices[symbol] += change;
    const price = this.prices[symbol];
    
    // Update Indicators for Logic
    const regime = this.marketRegimes[symbol];
    regime.adx += (Math.random() - 0.5) * 2; 
    if (regime.adx < 0) regime.adx = 5;
    if (regime.adx > 60) regime.adx = 55;
    
    regime.rsi += (Math.random() - 0.5) * 5;
    if (regime.rsi < 0) regime.rsi = 10;
    if (regime.rsi > 100) regime.rsi = 90;

    // MA Simulation
    regime.maFast = price + (Math.random() - 0.5) * 0.001; 
    regime.maSlow = price + (Math.random() - 0.5) * 0.002;

    const now = Date.now();

    // Update incomplete candle
    const candle = this.currentCandles[symbol];
    if (!candle.open) {
      candle.open = price;
      candle.high = price;
      candle.low = price;
      candle.time = now;
      candle.volume = 0;
    }
    
    candle.close = price;
    candle.high = Math.max(candle.high || price, price);
    candle.low = Math.min(candle.low || price, price);
    candle.volume = (candle.volume || 0) + Math.floor(Math.random() * 10);

    // Emit 'completed' candle freq
    if (Math.random() > 0.7) { 
        const analysis = this.analyzeMarket(symbol, candle as Candle, regime);

        this.listeners.forEach(l => l({ 
            symbol, 
            candle: { ...candle } as Candle,
            analysis
        }));
        
        // Auto-Trade based on Logic
        if (analysis.signal !== 'WAIT') {
             // Protection Check
             if (this.account.dailyDrawdown < this.config.protection.maxDailyDrawdown) {
                 if (Math.random() > 0.8) {
                     this.sendOrder(symbol + this.config.suffix, analysis.signal, 0.1, analysis.reason, analysis.activeStrategy);
                 }
             }
        }

        // Reset
        this.currentCandles[symbol] = {};
    }
  }

  private analyzeMarket(symbol: string, candle: Candle, indicators: any): MarketAnalysis {
      const isTrending = indicators.adx > 25;
      const strategyName = isTrending ? this.config.regimeMap.TRENDING : this.config.regimeMap.RANGING;
      
      let signal: 'BUY' | 'SELL' | 'WAIT' = 'WAIT';
      let reason = '';

      // Mock Logic for strategies
      if (strategyName === 'Trend-Rider') {
          if (indicators.maFast > indicators.maSlow) {
              signal = 'BUY';
              reason = `ADX(${indicators.adx.toFixed(0)}) > 25 & MA Cross Up`;
          } else {
              signal = 'SELL';
              reason = `ADX(${indicators.adx.toFixed(0)}) > 25 & MA Cross Down`;
          }
      } else {
          // Range Logic
          if (indicators.rsi < 30) {
              signal = 'BUY';
              reason = `RSI(${indicators.rsi.toFixed(0)}) Oversold`;
          } else if (indicators.rsi > 70) {
              signal = 'SELL';
              reason = `RSI(${indicators.rsi.toFixed(0)}) Overbought`;
          }
      }

      return {
          symbol,
          price: candle.close,
          regime: isTrending ? 'TRENDING' : 'RANGING',
          adx: indicators.adx,
          activeStrategy: strategyName,
          signal,
          reason
      };
  }

  private calculateCSM(): CurrencyStrength[] {
      const currencies = ['USD', 'EUR', 'GBP', 'JPY', 'AUD'];
      return currencies.map(c => ({
          currency: c,
          score: Math.floor(Math.random() * 100)
      })).sort((a,b) => b.score - a.score);
  }

  stopSimulation() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  // --- Subscriptions ---

  subscribeToMarket(callback: (data: { symbol: MarketSymbol, candle: Candle, analysis: MarketAnalysis }) => void) {
    this.listeners.push(callback);
    return () => { this.listeners = this.listeners.filter(l => l !== callback); };
  }

  subscribeToCSM(callback: (data: CurrencyStrength[]) => void) {
      this.csmListeners.push(callback);
      return () => { this.csmListeners = this.csmListeners.filter(l => l !== callback); }
  }

  subscribeToLogs(callback: (log: LogMessage) => void) {
    this.logListeners.push(callback);
    return () => { this.logListeners = this.logListeners.filter(l => l !== callback); };
  }

  subscribeToAccount(callback: (info: AccountInfo) => void) {
      this.accountListeners.push(callback);
      return () => { this.accountListeners = this.accountListeners.filter(l => l !== callback); };
  }

  subscribeToPerformance(callback: (stats: StrategyPerformance[]) => void) {
      this.performanceListeners.push(callback);
      return () => { this.performanceListeners = this.performanceListeners.filter(l => l !== callback); };
  }

  emitLog(log: LogMessage) {
      this.logListeners.forEach(l => l(log));
  }

  // --- Trading Logic ---

  sendOrder(symbol: string, type: 'BUY' | 'SELL', lots: number, reason?: string, strategyName?: string) {
      this.emitLog({
          id: crypto.randomUUID(),
          timestamp: new Date().toLocaleTimeString(),
          source: 'BRAIN',
          message: `CMD: ${type} ${symbol} | Strat: ${strategyName || 'Manual'} | ${reason || ''}`,
          type: 'trade'
      });

      // Update Tally (Simulation)
      if (strategyName) {
          if (!this.strategyStats[strategyName]) {
              this.strategyStats[strategyName] = { name: strategyName, trades: 0, wins: 0, losses: 0, rMultiples: 0 };
          }
          const stats = this.strategyStats[strategyName];
          stats.trades++;
          
          // Random Win/Loss simulation for tally
          setTimeout(() => {
              const win = Math.random() > 0.45;
              const r = win ? (1.5 + Math.random()) : -1;
              if (win) stats.wins++; else stats.losses++;
              stats.rMultiples += r;
              
              this.emitLog({
                  id: crypto.randomUUID(),
                  timestamp: new Date().toLocaleTimeString(),
                  source: 'HAND',
                  message: `CLOSE: ${strategyName} on ${symbol} | Result: ${win ? 'WIN' : 'LOSS'} (${r.toFixed(2)}R)`,
                  type: 'info'
              });
              this.performanceListeners.forEach(l => l(Object.values(this.strategyStats)));
          }, 2000);
      }
  }

  // --- Utilities ---

  async runBacktest(symbols: MarketSymbol[], days: number, start?: string, end?: string): Promise<BacktestResult> {
    return new Promise((resolve) => {
        setTimeout(() => {
            const startEquity = 10000;
            const trades = Math.floor(Math.random() * 50 * symbols.length) + 10;
            const wins = Math.floor(trades * (0.55 + Math.random() * 0.1));
            
            let currentEquity = startEquity;
            const equityCurve = Array.from({ length: 30 }, (_, i) => {
                const dailyChange = (Math.random() - 0.45) * 300 * symbols.length; // Portfolio volatility
                currentEquity += dailyChange;
                return {
                    time: `Day ${i+1}`,
                    value: currentEquity
                };
            });

            resolve({
                symbol: symbols.length > 1 ? 'PORTFOLIO' : symbols[0],
                totalTrades: trades,
                winRate: (wins / trades) * 100,
                profitFactor: 1.5 + Math.random(),
                maxDrawdown: Math.random() * 15, // Portfolio usually has lower DD if diversified, but simulated high here
                netProfit: currentEquity - startEquity,
                equityCurve
            });
        }, 1500);
    });
  }

  generateBridgePythonScript(): string {
      const { suffix } = this.config;
      return `
import zmq
import MetaTrader5 as mt5
import json
import time

# Generated Bridge for QuantBridge
# Suffix: ${suffix}
# Regimes: ${JSON.stringify(this.config.regimeMap)}

def connect_mt5():
    if not mt5.initialize():
        print("MT5 Init Failed")
        return False
    return True

def run_bridge():
    context = zmq.Context()
    socket = context.socket(zmq.REP)
    socket.bind("tcp://*:5555")
    
    print("Bridge Listening on port 5555...")
    
    while True:
        try:
            message = socket.recv_json(flags=zmq.NOBLOCK)
            action = message.get('action')
            symbol = message.get('symbol')
            
            if action == "BUY" or action == "SELL":
                # Basic execution logic
                price = mt5.symbol_info_tick(symbol).ask if action == "BUY" else mt5.symbol_info_tick(symbol).bid
                request = {
                    "action": mt5.TRADE_ACTION_DEAL,
                    "symbol": symbol,
                    "volume": message.get('lots', 0.01),
                    "type": mt5.ORDER_TYPE_BUY if action == "BUY" else mt5.ORDER_TYPE_SELL,
                    "price": price,
                    "magic": 123456,
                    "comment": "QuantBridge",
                    "type_time": mt5.ORDER_TIME_GTC,
                    "type_filling": mt5.ORDER_FILLING_IOC,
                }
                result = mt5.order_send(request)
                socket.send_json({"status": "executed", "ticket": result.order if result else 0})
                
        except zmq.Again:
            # No message, perform heartbeat or data sync
            pass
            
        time.sleep(0.01)

if __name__ == "__main__":
    if connect_mt5():
        run_bridge()
      `.trim();
  }
}

export const bridgeService = new MockBridgeService();