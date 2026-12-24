// Prints a new set of keys for morning notifications. Put them in .env.local and your host's settings.
import { randomBytes } from "node:crypto";
import { generateVAPIDKeys } from "web-push";

const keys = generateVAPIDKeys();
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log(`CRON_SECRET=${randomBytes(32).toString("hex")}`);
