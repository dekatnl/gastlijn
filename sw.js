self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('De gastlijn',{body:'Er is een nieuw bericht voor je.',tag:'noor',icon:'./apple-touch-icon.png'})))
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>list.length?list[0].focus():clients.openWindow('./')))})
