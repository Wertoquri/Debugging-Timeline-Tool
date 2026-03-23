import React, { useState } from "react";
import autoTracker from "../core";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { 
  Plus, 
  Minus, 
  Globe, 
  FileText, 
  Zap, 
  Settings, 
  AlertCircle,
  User,
  Bell,
  Moon,
  Sun
} from "lucide-react";

// Track application state with Proxy
const appState = autoTracker.createStateTracker(
  {
    count: 0,
    user: null as { name: string; id: number; email: string } | null,
    settings: { theme: "dark", notifications: true },
    posts: [] as any[],
  },
  "appState",
);

export const DemoApp: React.FC = () => {
  const [count, setCount] = useState(0);
  const [user, setUser] = useState<{ name: string; id: number; email: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // All these actions are automatically tracked!
  const handleIncrement = () => {
    setCount((c) => c + 1);
    appState.count++; // Auto-tracked via Proxy
    
    toast.success("Count incremented!", `New value: ${appState.count}`);
  };

  const handleDecrement = () => {
    setCount((c) => c - 1);
    appState.count--; // Auto-tracked via Proxy
    
    toast.info("Count decremented", `New value: ${appState.count}`);
  };

  const handleFetchUser = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Fetch is auto-tracked
      const response = await fetch(
        "https://jsonplaceholder.typicode.com/users/1",
      );
      
      if (!response.ok) throw new Error('Failed to fetch');
      
      const data = await response.json();
      setUser(data);
      appState.user = data; // Auto-tracked via Proxy
      
      toast.success("User loaded!", data.name);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      toast.error("Failed to fetch user", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleFetchPosts = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Another auto-tracked fetch
      const response = await fetch(
        "https://jsonplaceholder.typicode.com/posts",
      );
      const data = await response.json();
      appState.posts = data.slice(0, 5); // Auto-tracked
      
      toast.success("Posts loaded!", `${data.length} posts fetched`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      toast.error("Failed to fetch posts", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateError = () => {
    // This error will be caught by global error handler
    const testError = new Error("This is a simulated error for testing the timeline!");
    setError(testError.message);
    toast.error("Simulated Error", testError.message);
    throw testError;
  };

  const handleAsyncOperation = () => {
    toast.info("Async Operation", "Starting setTimeout + Promise...");
    
    // setTimeout is auto-tracked
    setTimeout(() => {
      console.log("Async callback executed");
      appState.count++;
      toast.success("Async Complete", "setTimeout executed");
    }, 1000);

    // Promise is auto-tracked (if enabled)
    new Promise<void>((resolve) => {
      setTimeout(resolve, 500);
    }).then(() => {
      console.log("Promise resolved");
      toast.success("Promise", "Resolved successfully");
    });
  };

  const handleSettingsChange = () => {
    // Nested object mutations are tracked
    appState.settings.theme =
      appState.settings.theme === "dark" ? "light" : "dark";
    appState.settings.notifications = !appState.settings.notifications;
    
    toast.info(
      "Settings Updated",
      `Theme: ${appState.settings.theme}, Notifications: ${appState.settings.notifications ? 'On' : 'Off'}`
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
            🧪 Demo Application
          </h1>
          <p className="text-muted-foreground text-lg">
            Interact with this demo to generate events in the timeline
          </p>
          <div className="flex justify-center gap-2">
            <Badge variant="outline">Auto-Tracked</Badge>
            <Badge variant="secondary">Real-time</Badge>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="p-4 rounded-xl border-2 border-destructive/50 bg-destructive/10 flex items-center gap-3 animate-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 text-destructive" />
            <span className="text-destructive font-medium">{error}</span>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setError(null)}
              className="ml-auto"
            >
              Dismiss
            </Button>
          </div>
        )}

        {/* Cards Grid */}
        <div className="grid gap-6 md:grid-cols-2">
          
          {/* Counter Card */}
          <Card className="border-2 hover:shadow-lg transition-all duration-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="text-2xl">🔢</span>
                Counter
              </CardTitle>
              <CardDescription>Track state changes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-5xl font-bold text-center py-4 bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                {count}
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={handleDecrement} 
                  variant="outline"
                  className="flex-1"
                  leftIcon={<Minus className="w-4 h-4" />}
                >
                  Decrement
                </Button>
                <Button 
                  onClick={handleIncrement} 
                  className="flex-1"
                  leftIcon={<Plus className="w-4 h-4" />}
                >
                  Increment
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* API Card */}
          <Card className="border-2 hover:shadow-lg transition-all duration-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-6 h-6 text-primary" />
                API Requests
              </CardTitle>
              <CardDescription>Fetch external data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Button 
                  onClick={handleFetchUser} 
                  variant="outline"
                  className="flex-1"
                  isLoading={loading}
                  leftIcon={<User className="w-4 h-4" />}
                >
                  Fetch User
                </Button>
                <Button 
                  onClick={handleFetchPosts} 
                  variant="outline"
                  className="flex-1"
                  isLoading={loading}
                  leftIcon={<FileText className="w-4 h-4" />}
                >
                  Fetch Posts
                </Button>
              </div>
              
              {user && (
                <div className="p-3 rounded-lg bg-muted/50 border border-border/50 text-sm space-y-1 animate-in fade-in">
                  <div className="font-semibold">{user.name}</div>
                  <div className="text-muted-foreground">{user.email}</div>
                  <Badge>ID: {user.id}</Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Async Card */}
          <Card className="border-2 hover:shadow-lg transition-all duration-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-6 h-6 text-amber-500" />
                Async Operations
              </CardTitle>
              <CardDescription>Test async tracking</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={handleAsyncOperation} 
                variant="secondary"
                className="w-full"
                leftIcon={<Zap className="w-4 h-4" />}
              >
                Test setTimeout + Promise
              </Button>
            </CardContent>
          </Card>

          {/* Settings Card */}
          <Card className="border-2 hover:shadow-lg transition-all duration-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-6 h-6 text-primary" />
                State Mutations
              </CardTitle>
              <CardDescription>Track nested changes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 p-3 rounded-lg bg-muted/50 border border-border/50">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Theme</span>
                  <div className="flex items-center gap-2">
                    {appState.settings.theme === 'dark' ? (
                      <Moon className="w-4 h-4" />
                    ) : (
                      <Sun className="w-4 h-4" />
                    )}
                    <Badge variant={appState.settings.theme === 'dark' ? 'default' : 'secondary'}>
                      {appState.settings.theme}
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Notifications</span>
                  <Badge variant={appState.settings.notifications ? 'success' : 'destructive'}>
                    {appState.settings.notifications ? 'On' : 'Off'}
                  </Badge>
                </div>
              </div>
              
              <Button 
                onClick={handleSettingsChange} 
                variant="outline"
                className="w-full"
                leftIcon={<Settings className="w-4 h-4" />}
              >
                Toggle Settings
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Error Testing Card */}
        <Card className="border-2 border-destructive/50 hover:shadow-lg hover:shadow-destructive/10 transition-all duration-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="w-6 h-6" />
              Error Testing
            </CardTitle>
            <CardDescription>Test error tracking</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleSimulateError} 
              variant="destructive"
              className="w-full"
              leftIcon={<AlertCircle className="w-4 h-4" />}
            >
              ❌ Simulate Error
            </Button>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground">
          <p>All actions are automatically tracked by the Debugging Timeline Tool</p>
          <p className="mt-1">Open the timeline debugger to see events in real-time</p>
        </div>
      </div>
    </div>
  );
};

// Simple toast helper (you can replace with the actual toast component)
const toast = {
  success: (title: string, description: string) => {
    console.log(`✅ ${title}: ${description}`);
  },
  error: (title: string, description: string) => {
    console.log(`❌ ${title}: ${description}`);
  },
  info: (title: string, description: string) => {
    console.log(`ℹ️ ${title}: ${description}`);
  },
  warning: (title: string, description: string) => {
    console.log(`⚠️ ${title}: ${description}`);
  },
};

export default DemoApp;
