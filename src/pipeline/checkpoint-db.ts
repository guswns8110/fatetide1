import { checkpointDatabase } from '@/lib/db';

checkpointDatabase();
console.log('[db:checkpoint] SQLite database flushed cleanly to single file (data/droppulse.sqlite).');
