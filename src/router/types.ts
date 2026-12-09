import 'vue-router';

import type { RouteRecordRaw, RouteMeta } from 'vue-router';

export enum Access {
    GuestOnly,
    AdminOnly,
    Everyone,
}

declare module 'vue-router' {
    interface RouteMeta {
        access: Access;
    }
}

export type AppRoute = RouteRecordRaw & {
    name: string;
    meta: RouteMeta;
    children?: AppRoute[];
}
