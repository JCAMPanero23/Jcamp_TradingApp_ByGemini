export enum BridgeStatus {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR'
}

// Changed from literal union to string to support dynamic configuration
export type MarketSymbol = string; 

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TickData {
  symbol: MarketSymbol;
  time: number;
  price: number;
  bid: number;
  ask: number;
  volume: number;
}

export interface LogMessage {
  id: string;
  timestamp: string;
  source: 'BRAIN' | 'HAND' | 'SYSTEM';
  message: string;
  type: 'info' | 'trade' | 'error';
}

export interface AccountInfo {
  balance: number;
  equity: number;
  margin: number;
  freeMargin: number;
  profit: number;
  dailyDrawdown: number; // Percent
}

export interface Position {
  id: string;
  symbol: MarketSymbol;
  type: 'BUY' | 'SELL';
  lots: number;
  openPrice: number;
  currentPrice: number;
  profit: number;
  time: string;
  strategyId: string;
  sl?: number;
  tp?: number;
}

export interface BacktestResult {
  symbol: MarketSymbol | 'PORTFOLIO';
  totalTrades: number;
  winRate: number;
  profitFactor: number;
  maxDrawdown: number;
  netProfit: number;
  equityCurve: { time: string; value: number }[];
}

export interface TradeProtection {
    maxDailyDrawdown: number; // %
    maxSpread: number; // pips
    trailingStop: boolean;
    trailingStep: number; // pips
    breakevenAfter: number; // R-multiple
}

export interface RiskConfig {
    riskPerTrade: number; // % of balance
    maxOpenTrades: number;
    fixedLotSize?: number; // If 0, use risk %
}

export interface AppConfig {
    suffix: string; // e.g., ".sml"
    activePairs: string[];
    regimeMap: {
        TRENDING: string; // Name of strategy
        RANGING: string;
    };
    protection: TradeProtection;
    risk: RiskConfig;
}

export interface MarketAnalysis {
    symbol: string;
    price: number;
    regime: 'TRENDING' | 'RANGING';
    adx: number; // Strength of trend
    activeStrategy: string;
    signal: 'BUY' | 'SELL' | 'WAIT';
    reason: string;
}

export interface CurrencyStrength {
    currency: string;
    score: number; // 0 - 100
}

export interface StrategyRule {
    id: string;
    indicator: string;
    operator: string;
    value: string | number;
    action: 'BUY' | 'SELL';
    isExposed: boolean; // If true, value is editable in dashboard
    paramName?: string; // e.g. "RSI_Period"
}

export interface StrategyPerformance {
    name: string;
    trades: number;
    wins: number;
    losses: number;
    rMultiples: number; // Cumulative R
}