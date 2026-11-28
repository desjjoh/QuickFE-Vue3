import type { RouteRecordRaw } from 'vue-router'

const route: RouteRecordRaw = {
  path: '',
  name: 'home',
  component: () => import('@/views/home/HomeView.vue'),
  meta: { contentKey: 'home', pageTitle: 'app.routes.home' },
}

export default route
