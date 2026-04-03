import { useClockIn, useClockOut, useGetActiveShifts, useGetMe, useGetShifts, getGetActiveShiftsQueryKey, getGetShiftsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, Calendar, LogIn, LogOut } from "lucide-react";
import { format, differenceInHours, differenceInMinutes } from "date-fns";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

export default function StaffShifts() {
  const queryClient = useQueryClient();
  const { data: user } = useGetMe();
  const { data: activeShifts = [], isLoading: isLoadingActive } = useGetActiveShifts();
  const { data: shiftHistory = [], isLoading: isLoadingHistory } = useGetShifts({ staffId: user?.id });
  
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const myActiveShift = activeShifts.find(s => s.staffId === user?.id);

  const clockInMut = useClockIn({
    mutation: {
      onSuccess: () => {
        toast.success("Clocked in successfully");
        queryClient.invalidateQueries({ queryKey: getGetActiveShiftsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetShiftsQueryKey({ staffId: user?.id }) });
      },
      onError: (err) => toast.error(err.message)
    }
  });

  const clockOutMut = useClockOut({
    mutation: {
      onSuccess: () => {
        toast.success("Clocked out successfully");
        queryClient.invalidateQueries({ queryKey: getGetActiveShiftsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetShiftsQueryKey({ staffId: user?.id }) });
      },
      onError: (err) => toast.error(err.message)
    }
  });

  const getShiftDuration = (start: string) => {
    const startDate = new Date(start);
    const hrs = differenceInHours(currentTime, startDate);
    const mins = differenceInMinutes(currentTime, startDate) % 60;
    return `${hrs}h ${mins}m`;
  };

  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl animate-in fade-in">
      <h1 className="text-3xl font-bold font-serif mb-8">Shift Management</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
        <Card className="border-2 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Clock className="h-32 w-32" />
          </div>
          <CardContent className="p-8 flex flex-col items-center justify-center text-center relative z-10 h-full min-h-[300px]">
            <p className="text-muted-foreground mb-2">Current Time</p>
            <h2 className="text-5xl font-mono font-bold mb-8 tracking-tight">{format(currentTime, "h:mm:ss a")}</h2>
            
            {myActiveShift ? (
              <div className="w-full space-y-4">
                <div className="bg-primary/10 text-primary p-3 rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                  </span>
                  On Shift for {getShiftDuration(myActiveShift.clockIn)}
                </div>
                <Button 
                  size="lg" 
                  variant="destructive" 
                  className="w-full h-14 text-lg font-bold"
                  onClick={() => clockOutMut.mutate()}
                  disabled={clockOutMut.isPending}
                >
                  <LogOut className="h-5 w-5 mr-2" /> Clock Out
                </Button>
              </div>
            ) : (
              <Button 
                size="lg" 
                className="w-full h-14 text-lg font-bold"
                onClick={() => clockInMut.mutate()}
                disabled={clockInMut.isPending}
              >
                <LogIn className="h-5 w-5 mr-2" /> Clock In
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b bg-muted/30">
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5" /> Recent Shifts
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y max-h-[300px] overflow-y-auto">
              {isLoadingHistory ? (
                <div className="p-8 text-center text-muted-foreground">Loading history...</div>
              ) : shiftHistory.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">No shift history found.</div>
              ) : (
                shiftHistory.map((shift) => (
                  <div key={shift.id} className="p-4 flex justify-between items-center hover:bg-muted/50">
                    <div>
                      <p className="font-medium">{format(new Date(shift.clockIn), "MMM d, yyyy")}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(shift.clockIn), "h:mm a")} - {shift.clockOut ? format(new Date(shift.clockOut), "h:mm a") : "Present"}
                      </p>
                    </div>
                    {shift.hoursWorked ? (
                      <span className="font-bold text-sm bg-muted px-2 py-1 rounded-md">{shift.hoursWorked.toFixed(1)} hrs</span>
                    ) : (
                      <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-md">Active</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
