import * as dbConnectionModule from './dbConnection.js';

// Bridge CommonJS exports to TypeScript-friendly named exports.
const { getDBConnection, sql } = dbConnectionModule as {
    getDBConnection: () => Promise<any>;
    sql: any;
};

export { getDBConnection, sql };
