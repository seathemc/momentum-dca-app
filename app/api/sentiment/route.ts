import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';

interface RedditPost {
  data: {
    title: string;
    selftext: string;
    score: number;
    num_comments: number;
    created_utc: number;
  };
}

interface SentimentResult {
  name: string;
  sentiment: "Bullish" | "Neutral" | "Bearish";
  summary: string;
  verified: boolean;
  lastUpdated: string;
}

// Bullish and bearish keywords for sentiment analysis
const BULLISH_KEYWORDS = [
  'bullish', 'buy', 'buying', 'moon', 'pump', 'accumulate', 'long', 'calls',
  'rally', 'breakout', 'support', 'uptrend', 'hodl', 'hold', 'bullrun',
  'adoption', 'institutional', 'positive', 'strong', 'growth'
];

const BEARISH_KEYWORDS = [
  'bearish', 'sell', 'selling', 'dump', 'crash', 'short', 'puts', 'drop',
  'decline', 'resistance', 'downtrend', 'fear', 'weak', 'correction',
  'bubble', 'overvalued', 'negative', 'concern', 'risk'
];

function analyzeSentiment(text: string): number {
  const lowerText = text.toLowerCase();
  let score = 0;

  BULLISH_KEYWORDS.forEach(keyword => {
    if (lowerText.includes(keyword)) score += 1;
  });

  BEARISH_KEYWORDS.forEach(keyword => {
    if (lowerText.includes(keyword)) score -= 1;
  });

  return score;
}

function getSentimentLabel(score: number): "Bullish" | "Neutral" | "Bearish" {
  if (score > 2) return "Bullish";
  if (score < -2) return "Bearish";
  return "Neutral";
}

async function fetchRedditSentiment(subreddit: string, assetName: string): Promise<SentimentResult> {
  try {
    const response = await fetch(
      `https://www.reddit.com/r/${subreddit}/hot.json?limit=25`,
      {
        headers: {
          'User-Agent': 'Momentum-DCA-App/1.0'
        },
        next: { revalidate: 300 } // Cache for 5 minutes
      }
    );

    if (!response.ok) {
      throw new Error('Reddit API failed');
    }

    const data = await response.json();
    const posts: RedditPost[] = data.data.children;

    let totalScore = 0;
    let topPosts: string[] = [];

    posts.slice(0, 10).forEach((post: RedditPost) => {
      const text = `${post.data.title} ${post.data.selftext}`;
      const sentiment = analyzeSentiment(text);
      totalScore += sentiment;

      // Collect top post titles for summary
      if (post.data.score > 50 && topPosts.length < 3) {
        topPosts.push(post.data.title.substring(0, 50));
      }
    });

    const sentiment = getSentimentLabel(totalScore);
    const summary = topPosts.length > 0
      ? `r/${subreddit} top discussions: ${topPosts[0]}...`
      : `r/${subreddit} showing ${sentiment.toLowerCase()} sentiment on ${assetName}.`;

    return {
      name: "Reddit",
      sentiment,
      summary,
      verified: true,
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    console.error(`Error fetching Reddit sentiment for r/${subreddit}:`, error);
    throw error;
  }
}

async function fetchCryptoFearGreed(): Promise<{ value: number; classification: string }> {
  try {
    const response = await fetch(
      'https://api.alternative.me/fng/?limit=1',
      { next: { revalidate: 3600 } } // Cache for 1 hour
    );

    if (!response.ok) throw new Error('Fear & Greed API failed');

    const data = await response.json();
    return {
      value: parseInt(data.data[0].value),
      classification: data.data[0].value_classification
    };
  } catch (error) {
    console.error('Error fetching Fear & Greed:', error);
    throw error;
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const asset = searchParams.get('asset') || 'BTC';

    const sentiments: SentimentResult[] = [];

    // Fetch Reddit sentiment based on asset
    const subredditMap: Record<string, string> = {
      'BTC': 'Bitcoin',
      'ETH': 'ethereum',
      'SPX': 'investing',
      'GOLD': 'Gold'
    };

    const subreddit = subredditMap[asset];
    if (subreddit) {
      const redditSentiment = await fetchRedditSentiment(subreddit, asset);
      sentiments.push(redditSentiment);
    }

    // For crypto assets, add Fear & Greed Index
    if (asset === 'BTC' || asset === 'ETH') {
      try {
        const fearGreed = await fetchCryptoFearGreed();
        const sentiment: "Bullish" | "Neutral" | "Bearish" =
          fearGreed.value >= 55 ? "Bullish" :
          fearGreed.value <= 45 ? "Bearish" :
          "Neutral";

        sentiments.push({
          name: "Crypto Fear & Greed",
          sentiment,
          summary: `Market sentiment index at ${fearGreed.value}/100 (${fearGreed.classification}). Aggregated from social media, volatility, and market data.`,
          verified: true,
          lastUpdated: new Date().toISOString()
        });
      } catch (error) {
        console.log('Fear & Greed not available');
      }
    }

    // Add note about TradingView
    sentiments.push({
      name: "TradingView",
      sentiment: "Neutral",
      summary: "TradingView sentiment requires manual analysis. Check technical indicators and community ideas directly on TradingView.com",
      verified: false,
      lastUpdated: new Date().toISOString()
    });

    return NextResponse.json({
      asset,
      sentiments,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error fetching sentiment:', error);

    return NextResponse.json({
      error: 'Failed to fetch sentiment data',
      message: 'Using fallback data or check API limits'
    }, { status: 500 });
  }
}
