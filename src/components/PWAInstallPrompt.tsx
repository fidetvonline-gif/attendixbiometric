import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Download, X, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handler = (e: any) => {
      // Prevent Chrome 67 and earlier from automatically showing the prompt
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
      // Show our custom install UI
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsVisible(false);
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    
    // Show the install prompt
    deferredPrompt.prompt();
    
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to the install prompt: ${outcome}`);
    
    // We've used the prompt, and can't use it again, throw it away
    setDeferredPrompt(null);
    setIsVisible(false);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-4 left-4 right-4 z-[100] md:left-auto md:right-4 md:w-96"
        >
          <Card className="border-none shadow-2xl bg-primary text-primary-foreground overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-start gap-4">
                <div className="bg-white/20 p-2 rounded-xl">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div className="flex-1 space-y-1">
                  <h3 className="font-bold text-sm">Install Attendix App</h3>
                  <p className="text-xs opacity-90">
                    Add Attendix to your home screen for a faster, more secure experience.
                  </p>
                  <div className="flex items-center gap-2 pt-2">
                    <Button 
                      size="sm" 
                      variant="secondary" 
                      className="h-8 text-xs font-bold rounded-lg"
                      onClick={handleInstall}
                    >
                      <Download className="w-3 h-3 mr-1" />
                      Install Now
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="h-8 text-xs font-bold rounded-lg hover:bg-white/10"
                      onClick={() => setIsVisible(false)}
                    >
                      Maybe Later
                    </Button>
                  </div>
                </div>
                <button 
                  onClick={() => setIsVisible(false)}
                  className="opacity-60 hover:opacity-100 transition-opacity"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
