'use client';

import { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import type { User } from '@/lib/types';
import { CONFIG } from '@/lib/config';
import { CheckSquare, Film } from 'lucide-react';

type QuickActionsCardProps = {
  user: User;
  btcPrice: number | null;
  addReward: (note: string) => void;
  applyReferral: (code: string) => void;
  withdraw: (amount: number, method: string, id: string) => void;
};

function AdPlayer({ open, onAdComplete }: { open: boolean, onAdComplete: () => void }) {
  const [progress, setProgress] = useState(0);
  const adDuration = 5000; // 5 seconds

  useEffect(() => {
    if (!open) {
      setProgress(0);
      return;
    }

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsedTime = Date.now() - startTime;
      const newProgress = Math.min(100, (elapsedTime / adDuration) * 100);
      setProgress(newProgress);

      if (newProgress >= 100) {
        clearInterval(interval);
        setTimeout(onAdComplete, 500); // Give a moment before closing
      }
    }, 100);

    return () => clearInterval(interval);
  }, [open, onAdComplete]);

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-[425px]" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Playing Ad</DialogTitle>
          <DialogDescription>
            Watch the ad to earn your reward. The reward will be credited after the ad finishes.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="w-full h-48 bg-muted rounded-lg flex items-center justify-center">
            <Film className="w-16 h-16 text-muted-foreground" />
          </div>
          <Progress value={progress} />
          <p className="text-center text-sm text-muted-foreground">
            Please wait {Math.ceil((adDuration - (progress/100 * adDuration))/1000)}s...
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}


export function QuickActionsCard({ user, btcPrice, addReward, applyReferral, withdraw }: QuickActionsCardProps) {
  const [refInput, setRefInput] = useState('');
  const [wdAmount, setWdAmount] = useState('');
  const [wdMethod, setWdMethod] = useState('paytm');
  const [wdId, setWdId] = useState('');
  
  const [showAd, setShowAd] = useState(false);
  const [adTask, setAdTask] = useState<string | null>(null);

  const tasks = [
    'Complete Task for 0.20 INR.',
    'Watch Ad for 0.15 INR.',
  ];

  const handleWithdraw = () => {
    const amount = parseFloat(wdAmount);
    withdraw(amount, wdMethod, wdId);
    setWdAmount('');
    setWdId('');
  };

  const handleTaskClick = (task: string) => {
    setAdTask(task);
    setShowAd(true);
  };
  
  const handleAdComplete = () => {
    if (adTask) {
      addReward(adTask);
    }
    setShowAd(false);
    setAdTask(null);
  }

  return (
    <Card className="card shadow-lg h-full">
      <AdPlayer open={showAd} onAdComplete={handleAdComplete} />
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
      </CardHeader>
      <Separator className="mx-6 w-auto -mt-2 mb-4" />
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {tasks.map((task, index) => (
            <Button key={index} onClick={() => handleTaskClick(task)} className="justify-start text-left h-auto">
              <CheckSquare className="mr-2 h-4 w-4 flex-shrink-0" />
              <span className="flex-1">{task}</span>
            </Button>
          ))}
        </div>
        
        <Separator />
        
        <div className="space-y-3">
            <div className="flex gap-2">
              <Input 
                id="refInput" 
                placeholder="Enter referral code" 
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
              />
              <Button onClick={() => { applyReferral(refInput); setRefInput(''); }}>Apply</Button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
                <Input 
                    id="wdAmount" 
                    type="number" 
                    step="0.01" 
                    placeholder="Withdraw amount" 
                    className="flex-grow"
                    value={wdAmount}
                    onChange={(e) => setWdAmount(e.target.value)}
                />
                <Select value={wdMethod} onValueChange={setWdMethod}>
                    <SelectTrigger className="w-full sm:w-[120px]">
                        <SelectValue placeholder="Method" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="paytm">Paytm</SelectItem>
                        <SelectItem value="phonepe">PhonePe</SelectItem>
                        <SelectItem value="upi">UPI</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <Input 
                id="wdID" 
                placeholder="Enter your Paytm/UPI ID" 
                value={wdId}
                onChange={(e) => setWdId(e.target.value)}
            />
            <Button variant="secondary" className="w-full" onClick={handleWithdraw}>
                Withdraw (10% fee)
            </Button>
            <p className="text-xs text-muted-foreground text-center">Min withdraw: ₹{CONFIG.minWithdraw.toFixed(2)}</p>
        </div>
      </CardContent>
    </Card>
  );
}
