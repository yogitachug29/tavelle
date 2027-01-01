mkdir C:\wamp64\www\tavelle-push-server
cd C:\wamp64\www\tavelle-push-server
npm init -y
npm install express web-push node-cron cors
npx web-push generate-vapid-keys