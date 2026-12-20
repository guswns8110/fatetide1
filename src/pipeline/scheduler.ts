import { runAutoPublishCycle } from './run-cycle';

const THIRTY_MIN_MS = 30 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

async function startDaemon(): Promise<void> {
  console.log('[DropPulse Daemon] Starting periodic auto-publish scheduler...');
  console.log('  - Steam patch notes & player counts (100 games): every 30 minutes');
  console.log('  - Official RSS newsrooms: every 1 hour');
  console.log('  - CheapShark PC deals & Redeem codes: every 6 hours');
  console.log('  - TVMaze OTT/TV schedule: every 24 hours');

  await runAutoPublishCycle({ limit: 12, only: 'all', triggerSource: 'daemon:startup' });

  setInterval(() => {
    void runAutoPublishCycle({ limit: 6, only: 'steam', triggerSource: 'daemon:steam-30m' });
  }, THIRTY_MIN_MS);

  setInterval(() => {
    void runAutoPublishCycle({ limit: 4, only: 'rss', triggerSource: 'daemon:rss-1h' });
  }, ONE_HOUR_MS);

  setInterval(() => {
    void runAutoPublishCycle({ limit: 1, only: 'deals', triggerSource: 'daemon:deals-6h' });
    void runAutoPublishCycle({ limit: 1, only: 'codes', triggerSource: 'daemon:codes-6h' });
  }, SIX_HOURS_MS);

  setInterval(() => {
    void runAutoPublishCycle({ limit: 1, only: 'shows', triggerSource: 'daemon:shows-24h' });
  }, TWENTY_FOUR_HOURS_MS);
}

startDaemon().catch((err) => {
  console.error('[DropPulse Daemon] Fatal error:', err);
  process.exit(1);
});
