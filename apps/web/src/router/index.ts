import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('../layouts/AppShell.vue'),
    children: [
      { path: '', name: 'dashboard', component: () => import('../pages/DashboardPage.vue') },
      { path: 'sessions', name: 'sessions', component: () => import('../pages/SessionsPage.vue') },
      { path: 'sessions/:id', name: 'session-detail', component: () => import('../pages/SessionDetailPage.vue'), props: true },
      { path: 'sessions/:id/timeline', name: 'timeline', component: () => import('../pages/TimelineFullPage.vue'), props: true },
      { path: 'live', name: 'live', component: () => import('../pages/LiveMonitorPage.vue') },
      { path: 'agent', name: 'agent', component: () => import('../pages/AgentPage.vue') },
      { path: 'costs', name: 'costs', component: () => import('../pages/CostsPage.vue') },
      { path: 'tools', name: 'tools', component: () => import('../pages/ToolsPage.vue') },
      { path: 'insights', name: 'insights', component: () => import('../pages/InsightsPage.vue') },
      { path: 'settings', name: 'settings', component: () => import('../pages/SettingsPage.vue') },
    ],
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});
