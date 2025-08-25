// Service Worker للإشعارات مع أزرار التفاعل المتقدمة ودعم Realtime
console.log('🚀 Service Worker loaded');

// استقبال الإشعارات من السيرفر
self.addEventListener('push', e => {
  console.log('📩 Push received:', e);

  let data = {};
  if (e.data) {
    try {
      data = e.data.json();
      console.log('📋 Push data:', data);
    } catch (error) {
      console.error('❌ Error parsing push data:', error);
      data = { title: 'إشعار جديد', message: 'لديك إشعار جديد' };
    }
  }

  const title = data.title || 'إشعار جديد';
  
  // تحديد نوع الإشعار والإجراءات المناسبة
  let actions = [];
  let requireInteraction = true;
  
  if (data.type === 'order_received') {
    actions = [
      {
        action: 'accept',
        title: '✅ قبول الطلب',
        icon: '/icons/view.svg'
      },
      {
        action: 'reject',
        title: '❌ رفض الطلب',
        icon: '/icons/close.svg'
      },
      {
        action: 'view',
        title: '👁️ عرض التفاصيل',
        icon: '/icons/view.svg'
      }
    ];
  } else if (data.type === 'order_status') {
    actions = [
      {
        action: 'view',
        title: '📋 عرض الطلب',
        icon: '/icons/view.svg'
      },
      {
        action: 'dismiss',
        title: '✖️ إغلاق',
        icon: '/icons/close.svg'
      }
    ];
  } else {
    // إجراءات افتراضية
    actions = [
      {
        action: 'view',
        title: '��️ عرض',
        icon: '/icons/view.svg'
      },
      {
        action: 'dismiss',
        title: '✖️ إغلاق',
        icon: '/icons/close.svg'
      }
    ];
  }

  const options = {
    body: data.message || 'لديك إشعار جديد',
    icon: '/icons/icon-192x192.svg',
    badge: '/icons/badge-72x72.svg',
    vibrate: [200, 100, 200, 100, 200],
    lang: 'ar',
    dir: 'rtl',
    data: {
      url: data.url || '/',
      orderId: data.order_id,
      type: data.type,
      storeId: data.store_id,
      timestamp: Date.now()
    },
    tag: data.order_id ? `order-${data.order_id}` : `notification-${Date.now()}`,
    renotify: true,
    requireInteraction: requireInteraction,
    actions: actions,
    silent: false,
    timestamp: Date.now()
  };

  console.log('📢 Showing notification with options:', options);

  e.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// استقبال الرسائل من Realtime عبر Frontend
self.addEventListener('message', (event) => {
  console.log('💬 Message received from frontend:', event.data);

  if (event.data && event.data.type === 'NEW_NOTIFICATION') {
    const data = event.data.payload;
    console.log('📩 New Realtime notification:', data);

    const title = data.title || 'إشعار جديد';

    // تحديد نوع الإشعار والإجراءات المناسبة (نفس المنطق من push listener)
    let actions = [];
    let requireInteraction = true;

    if (data.type === 'order_received') {
      actions = [
        {
          action: 'accept',
          title: '✅ قبول الطلب',
          icon: '/icons/view.svg'
        },
        {
          action: 'reject',
          title: '❌ رفض الطلب',
          icon: '/icons/close.svg'
        },
        {
          action: 'view',
          title: '👁️ عرض التفاصيل',
          icon: '/icons/view.svg'
        }
      ];
    } else if (data.type === 'order_status') {
      actions = [
        {
          action: 'view',
          title: '📋 عرض الطلب',
          icon: '/icons/view.svg'
        },
        {
          action: 'dismiss',
          title: '✖️ إغلاق',
          icon: '/icons/close.svg'
        }
      ];
    } else {
      // إجراءات افتراضية
      actions = [
        {
          action: 'view',
          title: '👁️ عرض',
          icon: '/icons/view.svg'
        },
        {
          action: 'dismiss',
          title: '✖️ إغلاق',
          icon: '/icons/close.svg'
        }
      ];
    }

    const options = {
      body: data.message || 'لديك إشعار جديد',
      icon: '/icons/icon-192x192.svg',
      badge: '/icons/badge-72x72.svg',
      vibrate: [200, 100, 200, 100, 200],
      lang: 'ar',
      dir: 'rtl',
      data: {
        url: data.url || '/',
        orderId: data.order_id,
        type: data.type,
        storeId: data.store_id,
        timestamp: Date.now(),
        source: 'realtime' // تمييز المصدر
      },
      tag: data.order_id ? `order-${data.order_id}` : `notification-${Date.now()}`,
      renotify: true,
      requireInteraction: requireInteraction,
      actions: actions,
      silent: false,
      timestamp: Date.now()
    };

    console.log('📢 Showing Realtime notification with options:', options);

    // عرض الإشعار
    self.registration.showNotification(title, options);
  }
});

// عند الضغط على الإشعار أو أزراره
self.addEventListener('notificationclick', e => {
  console.log('🔔 Notification clicked:', e);
  
  const notification = e.notification;
  const action = e.action;
  const data = notification.data;
  
  console.log('📊 Click details:', { action, data });

  notification.close();

  if (action === 'dismiss') {
    console.log('❌ User dismissed notification');
    return;
  }

  // معالجة الإجراءات المختلفة
  let urlToOpen = '/';
  
  if (action === 'accept' && data.orderId) {
    // إرسال إشارة قبول الطلب
    e.waitUntil(
      fetch('/api/orders/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          orderId: data.orderId,
          storeId: data.storeId 
        })
      }).then(response => {
        console.log('✅ Order acceptance sent:', response.status);
      }).catch(error => {
        console.error('❌ Failed to send acceptance:', error);
      })
    );
    urlToOpen = `/orders/${data.orderId}`;
  } else if (action === 'reject' && data.orderId) {
    // إرسال إشارة رفض الطلب
    e.waitUntil(
      fetch('/api/orders/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          orderId: data.orderId,
          storeId: data.storeId 
        })
      }).then(response => {
        console.log('❌ Order rejection sent:', response.status);
      }).catch(error => {
        console.error('❌ Failed to send rejection:', error);
      })
    );
    urlToOpen = `/orders/${data.orderId}`;
  } else if (action === 'view' || !action) {
    // عرض الطلب أو الصفحة المناسبة
    if (data.orderId) {
      urlToOpen = `/orders/${data.orderId}`;
    } else if (data.url) {
      urlToOpen = data.url;
    }
  }

  console.log('🔗 Opening URL:', urlToOpen);

  // فتح الصفحة المناسبة
  e.waitUntil(
    clients.matchAll({ 
      type: 'window', 
      includeUncontrolled: true 
    }).then(windowClients => {
      // البحث عن نافذة مفتوحة بالفعل
      for (const client of windowClients) {
        if (client.url.includes(urlToOpen) && 'focus' in client) {
          console.log('🎯 Focusing existing window');
          return client.focus();
        }
      }
      
      // فتح نافذة جديدة
      if (clients.openWindow) {
        console.log('🆕 Opening new window');
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

// عند إغلاق الإشعار
self.addEventListener('notificationclose', e => {
  console.log('❎ Notification closed:', e);
  
  // تسجيل إحصائيات (اختياري)
  const data = e.notification.data;
  if (data && data.orderId) {
    e.waitUntil(
      fetch('/api/analytics/notification-closed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: data.orderId,
          type: data.type,
          timestamp: Date.now()
        })
      }).catch(error => {
        console.log('📊 Analytics not available:', error);
      })
    );
  }
});

// تنصيب Service Worker
self.addEventListener('install', event => {
  console.log('⚡ Service Worker installing...');
  
  // تحديث فوري
  self.skipWaiting();
  
  // التخزين المؤقت للموارد الأساسية
  event.waitUntil(
    caches.open('notifications-v1').then(cache => {
      return cache.addAll([
        '/',
        '/icons/icon-192x192.svg',
        '/icons/badge-72x72.svg',
        '/icons/view.svg',
        '/icons/close.svg'
      ]).catch(error => {
        console.log('📦 Cache setup not critical:', error);
      });
    })
  );
});

// ��فعيل Service Worker
self.addEventListener('activate', event => {
  console.log('⚡ Service Worker activating...');
  
  // السيطرة على جميع النوافذ فوراً
  event.waitUntil(self.clients.claim());
  
  // تنظيف الكاش القديم
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== 'notifications-v1') {
            console.log('🗑️ Cleaning old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// معالجة الرسائل من الصفحة الرئيسية
self.addEventListener('message', event => {
  console.log('💬 Message received:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// إظهار إشعار تجريبي (للاختبار)
self.addEventListener('sync', event => {
  if (event.tag === 'test-notification') {
    event.waitUntil(
      self.registration.showNotification('إشعار تجريبي', {
        body: 'هذا إشعار تجريبي لاختبار النظام',
        icon: '/icons/icon-192x192.svg',
        badge: '/icons/badge-72x72.svg',
        tag: 'test',
        data: { url: '/dashboard' },
        actions: [
          {
            action: 'view',
            title: 'عرض لوحة التحكم',
            icon: '/icons/view.svg'
          },
          {
            action: 'dismiss',
            title: 'إغلاق',
            icon: '/icons/close.svg'
          }
        ]
      })
    );
  }
});

console.log('✅ Service Worker setup complete');
