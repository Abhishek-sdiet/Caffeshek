import { useGetSeatAvailability, useGetSeats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Map, Users, Info } from "lucide-react";

export default function Seats() {
  const { data: seats, isLoading: isLoadingSeats } = useGetSeats();
  const { data: stats, isLoading: isLoadingStats } = useGetSeatAvailability();
  const seatList = Array.isArray(seats) ? seats : [];

  const renderSeat = (seat: any) => {
    let colorClass = "";
    let borderClass = "";
    
    switch(seat.status) {
      case "available":
        colorClass = "bg-green-500/10 text-green-700 dark:text-green-400";
        borderClass = "border-green-500/30 hover:border-green-500";
        break;
      case "occupied":
        colorClass = "bg-red-500/10 text-red-700 dark:text-red-400";
        borderClass = "border-red-500/30";
        break;
      case "reserved":
        colorClass = "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
        borderClass = "border-yellow-500/30";
        break;
      default:
        colorClass = "bg-muted text-muted-foreground";
        borderClass = "border-border";
    }

    return (
      <Card key={seat.id} className={`transition-all duration-300 ${borderClass} ${seat.status === 'available' ? 'hover:shadow-md cursor-pointer hover:-translate-y-1' : 'opacity-80'}`}>
        <CardContent className="p-4 sm:p-6 flex flex-col items-center text-center">
          <div className={`h-16 w-16 rounded-2xl flex items-center justify-center mb-4 ${colorClass}`}>
            <span className="text-2xl font-bold">{seat.seatNumber}</span>
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
            <Users className="h-4 w-4" /> 
            <span>Capacity: {seat.capacity}</span>
          </div>
          <Badge variant="outline" className={`capitalize ${colorClass} border-none font-medium`}>
            {seat.status}
          </Badge>
          {seat.zone && (
            <span className="text-xs text-muted-foreground mt-3 bg-muted px-2 py-1 rounded-md">{seat.zone}</span>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="container mx-auto px-4 py-10 max-w-7xl animate-in fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
        <div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold mb-3">Live Table Availability</h1>
          <p className="text-muted-foreground text-lg">Check which tables are open before you arrive.</p>
        </div>
        
        {!isLoadingStats && stats && (
          <div className="flex gap-4 bg-card border p-4 rounded-xl shadow-sm">
            <div className="text-center px-4">
              <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider mb-1">Available</p>
              <p className="text-2xl font-bold text-green-600">{stats.available}</p>
            </div>
            <div className="w-px bg-border"></div>
            <div className="text-center px-4">
              <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider mb-1">Total</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-4 mb-8 bg-muted/50 p-4 rounded-xl">
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded-full bg-green-500/20 border border-green-500/50" />
          <span className="text-sm font-medium">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded-full bg-red-500/20 border border-red-500/50" />
          <span className="text-sm font-medium">Occupied</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded-full bg-yellow-500/20 border border-yellow-500/50" />
          <span className="text-sm font-medium">Reserved</span>
        </div>
      </div>

      {isLoadingSeats ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
            <div key={i} className="animate-pulse bg-muted h-48 rounded-xl" />
          ))}
        </div>
      ) : seatList.length === 0 ? (
        <div className="text-center py-20 bg-muted/30 rounded-2xl border border-dashed">
          <Map className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-xl font-bold mb-2">No seating configured</h3>
          <p className="text-muted-foreground">The restaurant layout hasn't been set up yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {seatList.map(renderSeat)}
        </div>
      )}
    </div>
  );
}
