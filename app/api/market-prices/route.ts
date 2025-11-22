import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';

interface CoinGeckoPrice {
  bitcoin?: { usd: number; usd_24h_change: number };
  ethereum?: { usd: number; usd_24h_change: number };
}

interface YahooQuote {
  chart: {
    result: Array<{
      meta: {
        regularMarketPrice: number;
        chartPreviousClose: number;
      };
    }>;
  };
}

export async function GET() {
  try {
    // Fetch crypto prices from CoinGecko (free, no API key)
    const cryptoResponse = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd&include_24hr_change=true',
      { next: { revalidate: 30 } }
    );

    if (!cryptoResponse.ok) {
      throw new Error('Failed to fetch crypto prices');
    }

    const cryptoData: CoinGeckoPrice = await cryptoResponse.json();

    // Fetch S&P 500 price from Yahoo Finance
    const spxResponse = await fetch(
      'https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?interval=1d&range=1d',
      { next: { revalidate: 30 } }
    );

    // Fetch Gold price from Yahoo Finance
    const goldResponse = await fetch(
      'https://query1.finance.yahoo.com/v8/finance/chart/GC%3DF?interval=1d&range=1d',
      { next: { revalidate: 30 } }
    );

    const spxData: YahooQuote = spxResponse.ok ? await spxResponse.json() : null;
    const goldData: YahooQuote = goldResponse.ok ? await goldResponse.json() : null;

    // Calculate percentage changes
    const spxPrice = spxData?.chart?.result?.[0]?.meta?.regularMarketPrice || 5950;
    const spxPrevClose = spxData?.chart?.result?.[0]?.meta?.chartPreviousClose || 5950;
    const spxChange = ((spxPrice - spxPrevClose) / spxPrevClose) * 100;

    const goldPrice = goldData?.chart?.result?.[0]?.meta?.regularMarketPrice || 2042;
    const goldPrevClose = goldData?.chart?.result?.[0]?.meta?.chartPreviousClose || 2042;
    const goldChange = ((goldPrice - goldPrevClose) / goldPrevClose) * 100;

    const prices = {
      BTC: {
        price: cryptoData.bitcoin?.usd || 97850,
        change: cryptoData.bitcoin?.usd_24h_change || 2.4,
      },
      ETH: {
        price: cryptoData.ethereum?.usd || 3420,
        change: cryptoData.ethereum?.usd_24h_change || -1.2,
      },
      SPX: {
        price: spxPrice,
        change: spxChange,
      },
      GOLD: {
        price: goldPrice,
        change: goldChange,
      },
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(prices);
  } catch (error) {
    console.error('Error fetching market prices:', error);

    // Return fallback data if API fails
    return NextResponse.json({
      BTC: { price: 97850, change: 2.4 },
      ETH: { price: 3420, change: -1.2 },
      SPX: { price: 5950, change: 0.8 },
      GOLD: { price: 2042, change: -0.5 },
      timestamp: new Date().toISOString(),
      error: 'Using fallback data',
    });
  }
}
