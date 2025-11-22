"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sidebar } from "@/components/sidebar";
import { toast } from "sonner";
import {
  TrendingUp,
  TrendingDown,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  MessageCircle,
  BarChart3
} from "lucide-react";

type Asset = "BTC" | "ETH" | "SPX" | "GOLD";

type DCASignal = "BUY" | "WAIT" | "AVOID";

interface AssetData {
  name: string;
  symbol: Asset;
  price: number;
  change: number;
  whaleActivity: "Buying" | "Neutral" | "Selling";
  signal: DCASignal;
  icon: React.ReactNode;
}

interface DCARecommendation {
  asset: Asset;
  signal: DCASignal;
  action: string;
  whaleStatus: string;
  explanation: string;
  outlook: string;
}

interface WhaleMovement {
  id: number;
  asset: Asset;
  amount: string;
  type: "Buying" | "Selling" | "Moving";
  timestamp: string;
}

interface SentimentSource {
  name: string;
  sentiment: "Bullish" | "Neutral" | "Bearish";
  summary: string;
  verified: boolean;
  lastUpdated: string;
}

export default function Home() {
  const [selectedAsset, setSelectedAsset] = useState<Asset>("BTC");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [sentiments, setSentiments] = useState<SentimentSource[]>([]);
  const [isFetchingSentiment, setIsFetchingSentiment] = useState(false);
  const [assets, setAssets] = useState<AssetData[]>([
    {
      name: "Bitcoin",
      symbol: "BTC",
      price: 97850,
      change: 2.4,
      whaleActivity: "Buying",
      signal: "BUY",
      icon: <span className="text-3xl">₿</span>
    },
    {
      name: "Ethereum",
      symbol: "ETH",
      price: 3420,
      change: -1.2,
      whaleActivity: "Neutral",
      signal: "WAIT",
      icon: <span className="text-3xl">Ξ</span>
    },
    {
      name: "S&P 500",
      symbol: "SPX",
      price: 5950,
      change: 0.8,
      whaleActivity: "Buying",
      signal: "BUY",
      icon: <span className="text-3xl">📈</span>
    },
    {
      name: "Gold",
      symbol: "GOLD",
      price: 2042,
      change: -0.5,
      whaleActivity: "Selling",
      signal: "AVOID",
      icon: <span className="text-3xl">🪙</span>
    }
  ]);

  const [recommendations, setRecommendations] = useState<Record<Asset, DCARecommendation>>({
    BTC: {
      asset: "BTC",
      signal: "BUY",
      action: "Good time to buy this month",
      whaleStatus: "Big investors are buying",
      explanation: "Large holders have been adding Bitcoin to their portfolios this week. Price is stable and institutional money is flowing in.",
      outlook: "Strong long-term outlook. Consider adding to your position."
    },
    ETH: {
      asset: "ETH",
      signal: "WAIT",
      action: "Consider waiting for now",
      whaleStatus: "Big investors holding steady",
      explanation: "Whale activity is neutral. Price is consolidating. Not a bad time to buy, but you might get a better opportunity soon.",
      outlook: "Wait for clearer signals or stick to your regular DCA schedule."
    },
    SPX: {
      asset: "SPX",
      signal: "BUY",
      action: "Good time to buy this month",
      whaleStatus: "Institutions are buying",
      explanation: "Large institutional investors are positioning for continued growth. Strong economic indicators and steady buying pressure.",
      outlook: "Solid long-term hold. Good addition to a balanced portfolio."
    },
    GOLD: {
      asset: "GOLD",
      signal: "AVOID",
      action: "Skip this month",
      whaleStatus: "Big investors are selling",
      explanation: "Large holders are reducing their gold positions as the dollar strengthens. Selling pressure is evident.",
      outlook: "Consider waiting or reducing exposure. Not ideal for new purchases."
    }
  });

  const [whaleMovements, setWhaleMovements] = useState<WhaleMovement[]>([
    { id: 1, asset: "BTC", amount: "$15.2M", type: "Buying", timestamp: "2m ago" },
    { id: 2, asset: "SPX", amount: "$42.8M", type: "Buying", timestamp: "5m ago" },
    { id: 3, asset: "ETH", amount: "$8.4M", type: "Moving", timestamp: "12m ago" },
    { id: 4, asset: "GOLD", amount: "$23.1M", type: "Selling", timestamp: "18m ago" },
    { id: 5, asset: "BTC", amount: "$31.5M", type: "Buying", timestamp: "24m ago" }
  ]);

  // Fetch sentiment when asset changes
  useEffect(() => {
    const fetchSentiment = async () => {
      setIsFetchingSentiment(true);
      try {
        const response = await fetch(`/api/sentiment?asset=${selectedAsset}`);
        const data = await response.json();

        if (data.sentiments) {
          setSentiments(data.sentiments);
        }
      } catch (error) {
        console.error('Error fetching sentiment:', error);
        toast.error("Failed to fetch sentiment data");
      } finally {
        setIsFetchingSentiment(false);
      }
    };

    fetchSentiment();
  }, [selectedAsset]);

  // Refresh data from APIs
  const refreshData = async () => {
    if (isRefreshing) return; // Prevent spam clicks

    setIsRefreshing(true);
    const toastId = toast.loading("Fetching latest whale data...");

    try {
      // Fetch market prices
      const pricesResponse = await fetch('/api/market-prices');
      const pricesData = await pricesResponse.json();

      // Fetch whale activity
      const whaleResponse = await fetch('/api/whale-activity');
      const whaleData = await whaleResponse.json();

      // Update assets with real prices
      setAssets(prev => prev.map(asset => ({
        ...asset,
        price: pricesData[asset.symbol].price,
        change: pricesData[asset.symbol].change,
      })));

      // Update whale movements
      setWhaleMovements(whaleData.movements);

      // Update last updated timestamp
      const now = new Date();
      setLastUpdated(now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }));

      toast.success("Data refreshed successfully!", { id: toastId });
    } catch (error) {
      console.error('Error refreshing data:', error);
      toast.error("Failed to refresh data. Using cached data.", { id: toastId });
    } finally {
      setIsRefreshing(false);
    }
  };

  // Simulate live data updates
  useEffect(() => {
    const interval = setInterval(() => {
      // Update prices slightly
      setAssets(prev => prev.map(asset => ({
        ...asset,
        price: asset.price * (1 + (Math.random() - 0.5) * 0.002),
        change: asset.change + (Math.random() - 0.5) * 0.3
      })));

      // Occasionally add new whale movement
      if (Math.random() > 0.7) {
        const assets: Asset[] = ["BTC", "ETH", "SPX", "GOLD"];
        const types: ("Buying" | "Selling" | "Moving")[] = ["Buying", "Selling", "Moving"];

        setWhaleMovements(prev => [
          {
            id: Date.now(),
            asset: assets[Math.floor(Math.random() * assets.length)],
            amount: `$${(Math.random() * 50 + 5).toFixed(1)}M`,
            type: types[Math.floor(Math.random() * types.length)],
            timestamp: "Just now"
          },
          ...prev.slice(0, 9)
        ]);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const currentRecommendation = recommendations[selectedAsset];
  const currentAsset = assets.find(a => a.symbol === selectedAsset)!;

  const getSignalColor = (signal: DCASignal) => {
    switch (signal) {
      case "BUY": return "text-green-600";
      case "WAIT": return "text-yellow-600";
      case "AVOID": return "text-red-600";
    }
  };

  const getSignalEmoji = (signal: DCASignal) => {
    switch (signal) {
      case "BUY": return "🟢";
      case "WAIT": return "🟡";
      case "AVOID": return "🔴";
    }
  };

  const getWhaleActivityBadge = (activity: "Buying" | "Neutral" | "Selling") => {
    switch (activity) {
      case "Buying": return "default";
      case "Neutral": return "secondary";
      case "Selling": return "outline";
    }
  };

  const getMovementColor = (type: "Buying" | "Selling" | "Moving") => {
    switch (type) {
      case "Buying": return "text-green-500";
      case "Selling": return "text-red-500";
      case "Moving": return "text-yellow-500";
    }
  };

  return (
    <>
      <Sidebar
        onRefresh={refreshData}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated}
      />

      {/* Main Content - with sidebar spacing */}
      <main className="min-h-screen bg-background md:ml-64 pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        {/* Asset Selector */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-4">Your Assets</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {assets.map((asset) => (
              <Card
                key={asset.symbol}
                className={`cursor-pointer transition-all hover:border-primary/50 ${
                  selectedAsset === asset.symbol
                    ? "border-primary bg-primary/5"
                    : "border-border"
                }`}
                onClick={() => setSelectedAsset(asset.symbol)}
              >
                <CardContent className="p-4 md:p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="text-primary">{asset.icon}</div>
                    <span className="text-2xl">{getSignalEmoji(asset.signal)}</span>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{asset.name}</p>
                    <p className="text-xl md:text-2xl font-bold mb-1">
                      ${asset.price.toLocaleString(undefined, {
                        minimumFractionDigits: asset.symbol === "BTC" ? 0 : 2,
                        maximumFractionDigits: asset.symbol === "BTC" ? 0 : 2
                      })}
                    </p>
                    <div className={`flex items-center text-sm ${
                      asset.change >= 0 ? "text-green-500" : "text-red-500"
                    }`}>
                      {asset.change >= 0 ? (
                        <ArrowUpRight className="h-3 w-3 mr-1" />
                      ) : (
                        <ArrowDownRight className="h-3 w-3 mr-1" />
                      )}
                      {Math.abs(asset.change).toFixed(2)}% <span className="text-xs text-muted-foreground ml-1">24h</span>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-border">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Whales</span>
                      <Badge variant={getWhaleActivityBadge(asset.whaleActivity)} className="text-xs">
                        {asset.whaleActivity}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Sentiment for Selected Asset */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-4">
            Market Sentiment for {currentAsset.name}
          </h2>
          {isFetchingSentiment ? (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">Loading sentiment data...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
              {sentiments.map((source) => (
                <Card key={source.name} className="hover:border-primary/50 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="mt-1">
                        {source.name === "Reddit" && <MessageCircle className="h-5 w-5 text-orange-500" />}
                        {source.name === "Crypto Fear & Greed" && <BarChart3 className="h-5 w-5 text-purple-500" />}
                        {source.name === "TradingView" && <BarChart3 className="h-5 w-5 text-cyan-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-sm">{source.name}</h3>
                            {source.verified && (
                              <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-300">
                                ✓ Live
                              </Badge>
                            )}
                          </div>
                          <Badge
                            variant={
                              source.sentiment === "Bullish" ? "default" :
                              source.sentiment === "Bearish" ? "destructive" :
                              "secondary"
                            }
                            className="text-xs"
                          >
                            {source.sentiment}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                          {source.summary}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Updated: {new Date(source.lastUpdated).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* DCA Recommendation with Tabs */}
        <section>
          <Card className="border-primary/20">
            <CardHeader>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <CardTitle className="text-2xl mb-2 flex items-center gap-3">
                    <span className="text-4xl">{getSignalEmoji(currentRecommendation.signal)}</span>
                    <span>{currentAsset.name}</span>
                  </CardTitle>
                  <p className={`text-lg font-semibold ${getSignalColor(currentRecommendation.signal)}`}>
                    {currentRecommendation.action}
                  </p>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <Tabs defaultValue="recommendation" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="recommendation">Recommendation</TabsTrigger>
                  <TabsTrigger value="activity">Big Investor Activity</TabsTrigger>
                </TabsList>

                <TabsContent value="recommendation" className="space-y-6">
              {/* Whale Status */}
              <div className="bg-muted/30 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold">What Big Investors Are Doing</h3>
                </div>
                <p className="text-base font-medium">
                  {currentRecommendation.whaleStatus}
                </p>
              </div>

              {/* Explanation */}
              <div>
                <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Why This Matters</h3>
                <p className="text-base leading-relaxed">
                  {currentRecommendation.explanation}
                </p>
              </div>

              {/* Outlook */}
              <div>
                <h3 className="text-sm font-semibold mb-2 text-muted-foreground">What To Do</h3>
                <p className="text-base leading-relaxed font-medium">
                  {currentRecommendation.outlook}
                </p>
              </div>

                  {/* Action Info */}
                  <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <p className="text-sm text-blue-900 dark:text-blue-100">
                      💡 <strong>DCA Strategy Tip:</strong> {currentRecommendation.signal === "BUY"
                        ? "Consider adding this to your next monthly purchase."
                        : currentRecommendation.signal === "WAIT"
                        ? "If you're on a fixed schedule, it's okay to continue your regular DCA. Otherwise, you might wait for a better entry."
                        : "You might want to skip this month or reduce your allocation to this asset."}
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="activity" className="space-y-3">
                  <p className="text-sm text-muted-foreground mb-4">
                    Recent large transactions for {currentAsset.name}
                  </p>
                  {whaleMovements
                    .filter(movement => movement.asset === selectedAsset)
                    .slice(0, 5)
                    .map((movement) => (
                      <div
                        key={movement.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Badge variant="outline" className="font-mono">
                            {movement.asset}
                          </Badge>
                          <div>
                            <p className="font-semibold text-sm">{movement.amount}</p>
                            <p className={`text-xs font-medium ${getMovementColor(movement.type)}`}>
                              {movement.type === "Buying" ? "Buying" : movement.type === "Selling" ? "Selling" : "Transferring"}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {movement.timestamp}
                        </span>
                      </div>
                    ))}
                  {whaleMovements.filter(m => m.asset === selectedAsset).length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      No recent activity for this asset
                    </p>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </section>

          {/* Disclaimer */}
          <div className="text-center text-xs text-muted-foreground px-4">
            <p>
              ⚠️ This is not financial advice. Always do your own research and consult with a financial advisor.
              Past performance does not guarantee future results.
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
