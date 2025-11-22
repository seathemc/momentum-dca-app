"use client";

import { Activity, RefreshCw, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import confetti from "canvas-confetti";
import { toast } from "sonner";

interface SidebarProps {
  onRefresh: () => Promise<void>;
  isRefreshing: boolean;
  lastUpdated: string;
}

const fireRefreshConfetti = () => {
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 }
  });
};

export function Sidebar({ onRefresh, isRefreshing, lastUpdated }: SidebarProps) {
  const handleRefresh = async () => {
    await onRefresh();
    fireRefreshConfetti();
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 h-screen w-64 border-r bg-background z-50 flex-col">
        {/* Logo */}
        <div className="p-6 border-b">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Activity className="h-8 w-8 text-primary" />
              <div className="absolute -top-1 -right-1 h-3 w-3 bg-green-500 rounded-full animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Momentum</h1>
              <p className="text-xs text-muted-foreground">Smart DCA Investing</p>
            </div>
          </div>
        </div>

        {/* Refresh Section */}
        <div className="p-4 space-y-3 border-b">
          <Button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="w-full"
            size="lg"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh Data
          </Button>
          {lastUpdated && (
            <p className="text-xs text-muted-foreground text-center">
              Last updated: {lastUpdated}
            </p>
          )}
          <div className="flex items-center justify-center gap-2">
            <Badge variant="secondary" className="text-xs">
              <Circle className="h-2 w-2 mr-1 fill-green-500 text-green-500 animate-pulse" />
              Live Data
            </Badge>
          </div>
        </div>

        {/* Stats/Info */}
        <div className="flex-1 p-4">
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold mb-2">Data Sources</h3>
              <div className="space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center justify-between">
                  <span>Market Prices</span>
                  <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-300">
                    ✓ Live
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Reddit Sentiment</span>
                  <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-300">
                    ✓ Live
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Fear & Greed</span>
                  <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-300">
                    ✓ Live
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t">
          <p className="text-xs text-muted-foreground text-center">
            ⚠️ Not financial advice
          </p>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur border-t z-50">
        <div className="flex justify-around items-center h-16 px-4">
          <div className="flex flex-col items-center gap-1">
            <Activity className="h-5 w-5 text-primary" />
            <span className="text-xs font-medium">Momentum</span>
          </div>
          <Button
            onClick={handleRefresh}
            disabled={isRefreshing}
            size="sm"
            variant="outline"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <div className="flex flex-col items-center gap-1">
            <Badge variant="secondary" className="text-xs">
              <Circle className="h-2 w-2 fill-green-500 text-green-500 animate-pulse" />
            </Badge>
            <span className="text-xs text-muted-foreground">Live</span>
          </div>
        </div>
      </nav>
    </>
  );
}
