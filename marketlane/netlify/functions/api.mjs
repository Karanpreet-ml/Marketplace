import {createAPI} from '../../server/api.mjs';
import {postgresStore} from '../../server/postgres.mjs';
let handler;
export default async request => (handler??=createAPI(postgresStore()))(request);
export const config={path:'/api/*'};
