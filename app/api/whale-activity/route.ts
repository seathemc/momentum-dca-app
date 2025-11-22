import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';

// Get free API key at: https://whale-alert.io/
const WHALE_ALERT_API_KEY = process.env.WHALE_ALERT_API_KEY || '';

interface WhaleTransaction {
  blockchain: string;
  amount: number;
  amount_usd: number;
  timestamp: number;
  symbol: string;
  from: { owner_type: string };
  to: { owner_type: string };
}

interface WhaleMovement {
  id: number;
  asset: "BTC" | "ETH" | "SPX" | "GOLD";
  amount: string;
  type: "Buying" | "Selling" | "Moving";
  timestamp: string;
}

function getTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp * 1000) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function determineMovementType(from: string, to: string): "Buying" | "Selling" | "Moving" {
  // Exchange to wallet = Buying (big investors buying)
  if (from === 'exchange' && to !== 'exchange') return 'Buying';
  // Wallet to exchange = Selling (big investors selling)
  if (from !== 'exchange' && to === 'exchange') return 'Selling';
  // Wallet to wallet = Moving/Transferring
  return 'Moving';
}

async function fetchWhaleAlertData(): Promise<WhaleMovement[]> {
  if (!WHALE_ALERT_API_KEY) {
    throw new Error('No API key');
  }

  const response = await fetch(
    `https://api.whale-alert.io/v1/transactions?api_key=${WHALE_ALERT_API_KEY}&min_value=1000000&limit=10`,
    { next: { revalidate: 60 } }
  );

  if (!response.ok) {
    throw new Error('Whale Alert API failed');
  }

  const data = await response.json();
  const transactions: WhaleTransaction[] = data.transactions || [];

  return transactions
    .filter(tx => ['btc', 'eth'].includes(tx.symbol.toLowerCase()))
    .map((tx, index) => ({
      id: Date.now() + index,
      asset: tx.symbol.toUpperCase() as "BTC" | "ETH",
      amount: `$${(tx.amount_usd / 1000000).toFixed(1)}M`,
      type: determineMovementType(tx.from.owner_type, tx.to.owner_type),
      timestamp: getTimeAgo(tx.timestamp),
    }))
    .slice(0, 10);
}

function generateSimulatedData(): WhaleMovement[] {
  const assets: ("BTC" | "ETH" | "SPX" | "GOLD")[] = ["BTC", "ETH", "SPX", "GOLD"];
  const types: ("Buying" | "Selling" | "Moving")[] = [
    "Buying",
    "Selling",
    "Moving",
  ];

  return Array.from({ length: 10 }, (_, i) => ({
    id: Date.now() + i,
    asset: assets[Math.floor(Math.random() * assets.length)],
    amount: `$${(Math.random() * 50 + 5).toFixed(1)}M`,
    type: types[Math.floor(Math.random() * types.length)],
    timestamp: `${Math.floor(Math.random() * 60)}m ago`,
  }));
}

export async function GET() {
  try {
    // Try to fetch real data from Whale Alert
    const whaleData = await fetchWhaleAlertData();
    return NextResponse.json({
      movements: whaleData,
      source: 'whale-alert',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    // Fallback to simulated data
    console.log('Using simulated whale data. Get free API key at: https://whale-alert.io/');

    return NextResponse.json({
      movements: generateSimulatedData(),
      source: 'simulated',
      timestamp: new Date().toISOString(),
      message: 'Add WHALE_ALERT_API_KEY to .env.local for real data',
    });
  }
}
