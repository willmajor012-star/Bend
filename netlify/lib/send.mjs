import webpush from 'web-push';
export const PUBLIC_KEY = 'BAW_YKkQlEYaG8C7or1NyBtTOzXEvkHi_qAKZwpBVnJrb9NnU4CHuY51q1gN-2VtX1YIETZapuKbxIuGTwjsLo0';
// Returns sent, gone (the phone has unsubscribed) or failed.
export async function send(sub, title, body) {
  try {
    await webpush.sendNotification(sub, JSON.stringify({ title, body }), { TTL: 14400, timeout: 8000, vapidDetails: { subject: 'https://unfurl-stretch.netlify.app', publicKey: PUBLIC_KEY, privateKey: Netlify.env.get('VAPID_PRIVATE_KEY') } });
    return 'sent';
  } catch (e) { if (e.statusCode === 404 || e.statusCode === 410) return 'gone'; console.error('Push failed', e.statusCode || e.message); return 'failed'; }
}
