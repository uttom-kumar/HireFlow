self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

function getSafeTargetUrl(rawLink) {
  if (
    typeof rawLink === "string" &&
    rawLink.startsWith("/") &&
    !rawLink.startsWith("//")
  ) {
    return rawLink;
  }
  return "/notifications";
}

self.addEventListener("push", (event) => {
  let payload = {
    title: "HireFlow",
    body: "You have a new notification.",
    link: "/notifications",
    tag: "hireflow-notification",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        payload = {
          title:
            typeof parsed.title === "string" && parsed.title.trim()
              ? parsed.title
              : payload.title,
          body:
            typeof parsed.body === "string" && parsed.body.trim()
              ? parsed.body
              : payload.body,
          link: getSafeTargetUrl(parsed.link),
          tag:
            typeof parsed.tag === "string" && parsed.tag.trim()
              ? parsed.tag
              : payload.tag,
        };
      }
    } catch {
      const text = event.data.text();
      if (text && text.trim()) {
        payload.body = text;
      }
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: payload.tag,
      data: { url: getSafeTargetUrl(payload.link) },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetPath = getSafeTargetUrl(event.notification?.data?.url);
  const absoluteTargetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (client.url.startsWith(self.location.origin) && "focus" in client) {
            if ("navigate" in client && client.url !== absoluteTargetUrl) {
              return client.navigate(absoluteTargetUrl).then(() => client.focus());
            }
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(absoluteTargetUrl);
        }
        return undefined;
      })
  );
});
