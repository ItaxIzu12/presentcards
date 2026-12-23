/**
 * Which payloads the installed service worker understands, or nothing if it
 * does not answer (versions before occasions). The server sends reminders of
 * occasions and ahead of birthdays only to devices that reported a new enough
 * version, because older service workers announce a birthday today.
 */
export async function workerVersion(): Promise<{ sw?: number }> {
  const worker = (await navigator.serviceWorker?.getRegistration())?.active;
  if (!worker) return {};
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve({}), 2000);
    channel.port1.onmessage = (e) => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(Number.isInteger(e.data) ? { sw: e.data } : {});
    };
    worker.postMessage("version", [channel.port2]);
  });
}
