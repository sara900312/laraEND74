import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { notificationService } from './services/notificationService'
import { realtimeNotificationService } from './services/realtimeNotificationService'
import { initializeOrderNotificationTriggers, startPeriodicReminders, cleanupNotificationSystems } from './utils/orderNotificationTrigger'

// Cleanup notification systems on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    cleanupNotificationSystems();
  });

  // Also cleanup on visibility change (when tab is closed/hidden)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cleanupNotificationSystems();
    }
  });
}

// Enhanced Service Worker registration with VAPID support
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)));
}

// Initialize notifications in the background after the app is rendered
function initializeNotifications() {
  // Use requestIdleCallback for better performance, fallback to setTimeout
  const init = async () => {
    try {
      // Only initialize if we're in a browser environment
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window) {
        console.log('🔧 Initializing enhanced Service Worker...');

        // Register Service Worker with enhanced features
        const registration = await navigator.serviceWorker.register('/service-worker.js', {
          scope: '/'
        });

        console.log('✅ Enhanced Service Worker registered:', registration);

        // Wait for service worker to be ready
        await navigator.serviceWorker.ready;

        // Auto-request notification permission if not set
        if (Notification.permission === 'default') {
          console.log('🔔 Auto-requesting notification permission...');
          const permission = await Notification.requestPermission();
          console.log('🔔 Notification permission:', permission);
        }

        // Test notification capabilities
        if (Notification.permission === 'granted') {
          console.log('✅ Notifications are enabled and ready');

          // Optional: Show welcome notification
          setTimeout(() => {
            new Notification('مرحباً بك! 👋', {
              body: 'نظام الإشعارات جاهز للعمل',
              icon: '/icons/icon-192x192.svg',
              tag: 'welcome',
              requireInteraction: false
            });
          }, 2000);
        }

        console.log('✅ Enhanced notification service initialized');
      }

      // Initialize Realtime notification service
      console.log('🔧 Initializing Realtime notification service...');
      await realtimeNotificationService.initialize();
      console.log('✅ Realtime notification service initialized');

      // Initialize store notification triggers (with duplicate prevention)
      const cleanupTriggers = initializeOrderNotificationTriggers();

      // Start periodic reminder system (with duplicate prevention)
      const cleanupReminders = startPeriodicReminders();

      console.log('✅ Store notification systems initialized');

      // Store cleanup functions for later use
      if (typeof window !== 'undefined') {
        (window as any).__notificationCleanup = () => {
          cleanupTriggers();
          cleanupReminders();
          cleanupNotificationSystems();
          realtimeNotificationService.disconnect();
        };
      }
    } catch (error) {
      console.warn('⚠️ Failed to initialize notifications:', error);
    }
  };

  if ('requestIdleCallback' in window) {
    requestIdleCallback(init, { timeout: 2000 });
  } else {
    setTimeout(init, 1000);
  }
}

// Render the app immediately
createRoot(document.getElementById("root")!).render(<App />);

// Initialize notifications after the initial render
initializeNotifications();
