// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';
import m0000 from './0000_create_registry.sql';
import m0001 from './0001_add_kanji_details.sql';
import m0002 from './0002_use_integers.sql';
import m0003 from './0003_separate_learner_data.sql';

  export default {
    journal,
    migrations: {
      m0000,
m0001,
m0002,
m0003
    }
  }
  