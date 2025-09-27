'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore';
import type { User, Transaction } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || 'admin';

function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [withdrawals, setWithdrawals] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchWithdrawals = async () => {
    setLoading(true);
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const allWithdrawals: Transaction[] = [];
      for (const userDoc of usersSnapshot.docs) {
        const user = userDoc.data() as User;
        if (user.history) {
            const userWithdrawals = user.history
                .filter(t => t.type === 'withdraw')
                .map(t => ({...t, userId: user.id, userName: user.name})); // Ensure userId is attached
            allWithdrawals.push(...userWithdrawals);
        }
      }
      allWithdrawals.sort((a, b) => new Date(b.t as string).getTime() - new Date(a.t as string).getTime());
      setWithdrawals(allWithdrawals);
    } catch (error) {
      console.error('Error fetching withdrawals:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to fetch withdrawal requests.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionStorage.getItem('admin-auth') === 'true') {
        setAuthenticated(true);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      fetchWithdrawals();
    }
  }, [authenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setAuthenticated(true);
      sessionStorage.setItem('admin-auth', 'true');
    } else {
      toast({
        variant: 'destructive',
        title: 'Authentication Failed',
        description: 'Incorrect password.',
      });
    }
  };

  const markAsCompleted = async (withdrawal: Transaction) => {
    if (!withdrawal.userId || !withdrawal.id) {
        toast({ variant: 'destructive', title: 'Error', description: 'Transaction details are missing.'});
        return;
    }
    
    try {
        const userDocRef = doc(db, 'users', withdrawal.userId);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
            const userData = userDocSnap.data() as User;
            const updatedHistory = userData.history.map(t => 
                t.id === withdrawal.id ? { ...t, status: 'completed' as const } : t
            );

            await updateDoc(userDocRef, { history: updatedHistory });
            
            toast({ title: 'Success', description: 'Transaction marked as completed.'});
            fetchWithdrawals(); // Refresh the list
        } else {
            throw new Error('User not found');
        }
    } catch (error) {
        console.error('Error updating transaction:', error);
        toast({ variant: 'destructive', title: 'Update Error', description: 'Failed to update transaction status.'});
    }
  };

  if (!authenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <Card className="w-[350px] bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Admin Login</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin}>
              <div className="grid w-full items-center gap-4">
                <div className="flex flex-col space-y-1.5">
                  <Input 
                    id="password" 
                    type="password" 
                    placeholder="Enter admin password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-gray-700 border-gray-600 text-white"
                  />
                </div>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">Login</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6 lg:p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Withdrawal Requests</h1>
        <Button onClick={fetchWithdrawals} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</Table-Head>
                <TableHead>Date</Table-Head>
                <TableHead>Amount (INR)</Table-Head>
                <TableHead>Details</Table-Head>
                <TableHead>Status</Table-Head>
                <TableHead className="text-right">Action</Table-Head>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">Loading requests...</TableCell>
                </TableRow>
              ) : withdrawals.length === 0 ? (
                 <TableRow>
                  <TableCell colSpan={6} className="text-center">No withdrawal requests found.</TableCell>
                </TableRow>
              ) : (
                withdrawals.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell>
                      <div>{w.userName || 'N/A'}</div>
                      <div className="text-xs text-muted-foreground font-mono">{w.userId}</div>
                    </TableCell>
                    <TableCell>{format(new Date(w.t as string), 'MMM d, yyyy h:mm a')}</TableCell>
                    <TableCell className="font-semibold">₹{Math.abs(w.amt || 0).toFixed(2)}</TableCell>
                    <TableCell className="text-xs max-w-xs truncate">{w.note}</TableCell>
                    <TableCell>
                      <Badge variant={w.status === 'pending' ? 'secondary' : 'default'} className="capitalize">
                        {w.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {w.status === 'pending' && (
                        <Button size="sm" onClick={() => markAsCompleted(w)}>Mark as Completed</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

export default AdminPage;
