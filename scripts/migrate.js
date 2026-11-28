const { getDb } = require('../backend/db');

function main() {
  const db = getDb();
  const cols = db.prepare('PRAGMA table_info(zalo_recipients)').all().map((c) => c.name);
  console.log('✅ Migration hoàn tất! Các cột hiện có của zalo_recipients:', cols.join(', '));
}

if (require.main === module) {
  main();
}
