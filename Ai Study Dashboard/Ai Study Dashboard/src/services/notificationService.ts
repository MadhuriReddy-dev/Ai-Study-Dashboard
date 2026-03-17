export const requestNotificationPermission = async () => {
  if (!("Notification" in window)) {
    console.log("This browser does not support desktop notification");
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  }

  return false;
};

export const sendNotification = (
  title: string,
  options?: NotificationOptions,
) => {
  if (Notification.permission === "granted") {
    new Notification(title, {
      icon: "/favicon.ico",
      ...options,
    });
  }
};

export const scheduleNotification = (
  title: string,
  date: Date,
  options?: NotificationOptions,
) => {
  const now = new Date().getTime();
  const targetTime = date.getTime();
  const delay = targetTime - now;

  if (delay > 0) {
    setTimeout(() => {
      sendNotification(title, options);
    }, delay);
  }
};
