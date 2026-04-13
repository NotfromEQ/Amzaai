import { createBrowserRouter } from 'react-router';
import { AlertCenter } from './pages/AlertCenter';
import { AlertDetail } from './pages/AlertDetail';
import { ClinicalTimeline } from './pages/ClinicalTimeline';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: AlertCenter,
  },
  {
    path: '/alerts/:id',
    Component: AlertDetail,
  },
  {
    path: '/timeline',
    Component: ClinicalTimeline,
  },
]);