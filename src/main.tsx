import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { StartPage } from '@/pages/StartPage'
import { store } from '@/store'
import './index.css'

const router = createBrowserRouter([
  { path: '/', element: <StartPage /> },
  {
    path: '/editor',
    lazy: async () => ({ Component: (await import('@/pages/EditorPage')).EditorPage }),
    hydrateFallbackElement: <p className="p-6 text-sm text-muted-foreground">Opening the editor…</p>,
  },
  {
    path: '/how-it-works',
    lazy: async () => ({ Component: (await import('@/pages/HowItWorksPage')).HowItWorksPage }),
    hydrateFallbackElement: <p className="p-6 text-sm text-muted-foreground">Opening the guide…</p>,
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  </StrictMode>,
)
