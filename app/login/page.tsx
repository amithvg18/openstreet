'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, Lock, User, ShieldCheck, Mail, Truck } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function LoginPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  
  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Registration state
  const [email, setEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Simple authentication - you can replace with actual API call
      // Default credentials: admin/admin123 or operator/operator123
      if (
        (username === 'admin' && password === 'admin123') ||
        (username === 'operator' && password === 'operator123')
      ) {
        // Store auth token in localStorage
        const authData = {
          username,
          role: username === 'admin' ? 'admin' : 'operator',
          loginTime: new Date().toISOString(),
        };
        localStorage.setItem('auth', JSON.stringify(authData));
        
        // Redirect to dashboard
        router.push('/');
      } else {
        setError('Invalid username or password');
      }
    } catch (err) {
      setError('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      // Validate inputs
      if (!email || !regPassword || !vehicleId || !vehicleType) {
        setError('All fields are required');
        setLoading(false);
        return;
      }

      // Call registration API
      const response = await fetch('http://localhost:3001/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password: regPassword,
          vehicle_id: vehicleId,
          vehicle_type: vehicleType,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccess('Registration successful! You can now login.');
        // Clear form
        setEmail('');
        setRegPassword('');
        setVehicleId('');
        setVehicleType('');
        // Switch to login after 2 seconds
        setTimeout(() => {
          setIsLogin(true);
          setSuccess('');
        }, 2000);
      } else {
        setError(data.detail || 'Registration failed');
      }
    } catch (err) {
      setError('Registration failed. Please check your backend connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-red-900 p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <ShieldCheck className="h-12 w-12 text-red-500" />
            <h1 className="text-4xl font-bold text-white">🚨 ETCS</h1>
          </div>
          <p className="text-slate-300 text-lg">Emergency Traffic Control System</p>
          <p className="text-slate-400 text-sm mt-2">Green Corridor Management</p>
        </div>

        {/* Login/Register Toggle */}
        <div className="flex gap-2 mb-4">
          <Button
            onClick={() => {
              setIsLogin(true);
              setError('');
              setSuccess('');
            }}
            className={`flex-1 ${isLogin ? 'bg-red-600' : 'bg-slate-700'}`}
          >
            Sign In
          </Button>
          <Button
            onClick={() => {
              setIsLogin(false);
              setError('');
              setSuccess('');
            }}
            className={`flex-1 ${!isLogin ? 'bg-red-600' : 'bg-slate-700'}`}
          >
            Register
          </Button>
        </div>

        {/* Login Card */}
        {isLogin ? (
          <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-2xl text-white">Sign In</CardTitle>
              <CardDescription className="text-slate-400">
                Enter your credentials to access the control center
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                {/* Username Field */}
                <div className="space-y-2">
                  <Label htmlFor="username" className="text-slate-200">Username</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="username"
                      type="text"
                      placeholder="Enter username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="pl-10 bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400"
                      required
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-slate-200">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400"
                      required
                    />
                  </div>
                </div>

                {/* Error Alert */}
                {error && (
                  <Alert variant="destructive" className="bg-red-900/50 border-red-800">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {/* Login Button */}
                <Button
                  type="submit"
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                  disabled={loading}
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>

              {/* Demo Credentials */}
              <div className="mt-6 p-4 bg-slate-700/30 rounded-lg border border-slate-600">
                <p className="text-xs text-slate-400 font-semibold mb-2">Demo Credentials:</p>
                <div className="space-y-1 text-xs text-slate-300">
                  <p>👤 Admin: <code className="bg-slate-900/50 px-2 py-0.5 rounded">admin / admin123</code></p>
                  <p>👤 Operator: <code className="bg-slate-900/50 px-2 py-0.5 rounded">operator / operator123</code></p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-2xl text-white">Register Vehicle</CardTitle>
              <CardDescription className="text-slate-400">
                Register your emergency vehicle for Green Corridor access
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRegister} className="space-y-4">
                {/* Email Field */}
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-200">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400"
                      required
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-2">
                  <Label htmlFor="regPassword" className="text-slate-200">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="regPassword"
                      type="password"
                      placeholder="Enter password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="pl-10 bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400"
                      required
                    />
                  </div>
                </div>

                {/* Vehicle ID Field */}
                <div className="space-y-2">
                  <Label htmlFor="vehicleId" className="text-slate-200">Vehicle ID</Label>
                  <div className="relative">
                    <Truck className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="vehicleId"
                      type="text"
                      placeholder="e.g., KA-01-EM-1234"
                      value={vehicleId}
                      onChange={(e) => setVehicleId(e.target.value)}
                      className="pl-10 bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400"
                      required
                    />
                  </div>
                </div>

                {/* Vehicle Type Dropdown */}
                <div className="space-y-2">
                  <Label htmlFor="vehicleType" className="text-slate-200">Vehicle Type</Label>
                  <Select value={vehicleType} onValueChange={setVehicleType} required>
                    <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                      <SelectValue placeholder="Select vehicle type" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-700 border-slate-600">
                      <SelectItem value="ambulance" className="text-white hover:bg-slate-600">
                        🚑 Ambulance
                      </SelectItem>
                      <SelectItem value="firetruck" className="text-white hover:bg-slate-600">
                        🚒 Fire Truck
                      </SelectItem>
                      <SelectItem value="navigation_details" className="text-white hover:bg-slate-600">
                        🗺️ Navigation Details
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Error Alert */}
                {error && (
                  <Alert variant="destructive" className="bg-red-900/50 border-red-800">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {/* Success Alert */}
                {success && (
                  <Alert className="bg-green-900/50 border-green-800">
                    <AlertDescription className="text-green-200">{success}</AlertDescription>
                  </Alert>
                )}

                {/* Register Button */}
                <Button
                  type="submit"
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                  disabled={loading}
                >
                  {loading ? 'Registering...' : 'Register Vehicle'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <div className="text-center mt-6 text-slate-400 text-sm">
          <p>🔒 Secure Connection • Emergency Services Only</p>
        </div>
      </div>
    </div>
  );
}
