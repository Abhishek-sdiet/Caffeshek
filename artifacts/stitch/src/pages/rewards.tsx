import { useGetMyPoints, useGetRewards, useRedeemReward } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Star, Gift, Check, Clock, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

export default function Rewards() {
  const { data: myPoints, isLoading: isPointsLoading, refetch: refetchPoints } = useGetMyPoints({
    query: {
      enabled: typeof window !== "undefined" && !!localStorage.getItem("stitch_token"),
    }
  });

  const { data: rewards = [], isLoading: isRewardsLoading } = useGetRewards({
    query: {
      enabled: typeof window !== "undefined" && !!localStorage.getItem("stitch_token"),
    }
  });

  const redeemMut = useRedeemReward({
    mutation: {
      onSuccess: () => {
        toast.success("Reward redeemed successfully! Check your email for details.");
        refetchPoints();
      },
      onError: (err) => {
        toast.error("Failed to redeem reward: " + err.message);
      }
    }
  });

  if (!localStorage.getItem("stitch_token")) {
    return (
      <div className="container mx-auto px-4 py-20 text-center max-w-2xl animate-in fade-in">
        <Star className="h-16 w-16 mx-auto text-amber-400 mb-6" />
        <h1 className="text-4xl font-serif font-bold mb-4">Stitch Rewards</h1>
        <p className="text-lg text-muted-foreground mb-8">
          Join our loyalty program to earn points on every order. Redeem points for free drinks, appetizers, and exclusive discounts.
        </p>
        <Button size="lg" className="rounded-full px-8 h-14 text-lg" onClick={() => window.location.href = "/signup"}>
          Join Now for Free
        </Button>
        <p className="mt-4 text-sm text-muted-foreground">
          Already a member? <a href="/login" className="text-primary hover:underline">Log in</a>
        </p>
      </div>
    );
  }

  const currentPoints = myPoints?.currentPoints || 0;
  const nextTierPoints = 1000;
  const progressPercent = Math.min(100, (currentPoints / nextTierPoints) * 100);

  return (
    <div className="container mx-auto px-4 py-10 max-w-6xl animate-in fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Points Status */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="bg-gradient-to-br from-zinc-900 to-zinc-800 text-white border-none overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Star className="h-32 w-32" />
            </div>
            <CardContent className="p-8 relative z-10">
              <h2 className="text-zinc-400 font-medium mb-2 uppercase tracking-wider text-sm">Your Balance</h2>
              <div className="flex items-baseline gap-2 mb-6">
                <span className="text-6xl font-bold font-serif text-amber-400">
                  {isPointsLoading ? "..." : currentPoints}
                </span>
                <span className="text-xl text-zinc-300">pts</span>
              </div>
              
              <div className="space-y-2 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-300">Silver Tier</span>
                  <span className="text-amber-400 font-medium">{nextTierPoints - currentPoints} pts to Gold</span>
                </div>
                <Progress value={progressPercent} className="h-2 bg-zinc-700 [&>div]:bg-amber-400" />
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-6">
                <div>
                  <p className="text-zinc-400 text-xs uppercase mb-1">Total Earned</p>
                  <p className="text-xl font-medium">{myPoints?.totalEarned || 0}</p>
                </div>
                <div>
                  <p className="text-zinc-400 text-xs uppercase mb-1">Redeemed</p>
                  <p className="text-xl font-medium">{myPoints?.totalRedeemed || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="flex items-center gap-2 text-lg">
                <History className="h-5 w-5" /> Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y max-h-[300px] overflow-y-auto">
                {myPoints?.transactions?.length ? (
                  myPoints.transactions.map((tx) => (
                    <div key={tx.id} className="p-4 flex justify-between items-center">
                      <div>
                        <p className="font-medium text-sm">{tx.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {format(new Date(tx.createdAt), "MMM d, yyyy")}
                        </p>
                      </div>
                      <span className={`font-bold ${tx.type === 'earned' ? 'text-green-600' : 'text-primary'}`}>
                        {tx.type === 'earned' ? '+' : '-'}{tx.points}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-muted-foreground text-sm">
                    No recent activity. Place an order to earn points!
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Redeemable Rewards */}
        <div className="lg:col-span-2">
          <h2 className="text-2xl font-serif font-bold mb-6 flex items-center gap-2">
            <Gift className="h-6 w-6 text-primary" /> Available Rewards
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {isRewardsLoading ? (
              [1, 2, 3, 4].map(i => <div key={i} className="h-48 bg-muted animate-pulse rounded-xl" />)
            ) : rewards.filter(r => r.isActive).length === 0 ? (
              <div className="col-span-2 text-center py-16 bg-muted/30 rounded-xl border border-dashed">
                <p className="text-muted-foreground">No rewards available at the moment.</p>
              </div>
            ) : (
              rewards.filter(r => r.isActive).map(reward => {
                const canAfford = currentPoints >= reward.pointsRequired;
                
                return (
                  <Card key={reward.id} className={`overflow-hidden transition-all ${canAfford ? 'border-primary/30 hover:border-primary/60 hover:shadow-md' : 'opacity-80'}`}>
                    <div className="h-2 w-full bg-gradient-to-r from-primary to-amber-400" />
                    <CardContent className="p-6 flex flex-col h-full">
                      <div className="flex justify-between items-start mb-4">
                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                          {reward.type === 'discount' ? `$${reward.value} Off` : reward.type === 'freeItem' ? 'Free Item' : 'Special'}
                        </Badge>
                        <span className="font-bold text-lg flex items-center gap-1 text-amber-500">
                          <Star className="h-4 w-4 fill-current" /> {reward.pointsRequired}
                        </span>
                      </div>
                      
                      <h3 className="text-xl font-bold mb-2">{reward.name}</h3>
                      <p className="text-muted-foreground text-sm mb-6 flex-1">{reward.description}</p>
                      
                      <Button 
                        className="w-full" 
                        disabled={!canAfford || redeemMut.isPending}
                        onClick={() => redeemMut.mutate({ data: { rewardId: reward.id } })}
                        variant={canAfford ? "default" : "secondary"}
                      >
                        {redeemMut.isPending ? "Redeeming..." : canAfford ? "Redeem Reward" : "Not enough points"}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { History } from "lucide-react";
