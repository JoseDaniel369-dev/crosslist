import { createBrowserRouter } from 'react-router'
import { AppShell } from './App'
import { JoinScreen } from './screens/JoinScreen'
import { ListScreen } from './screens/ListScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { ShopScreen } from './screens/ShopScreen'
import { StoresScreen } from './screens/StoresScreen'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <ListScreen /> },
      { path: 'comprar', element: <ShopScreen /> },
      { path: 'tiendas', element: <StoresScreen /> },
      { path: 'ajustes', element: <SettingsScreen /> },
    ],
  },
  { path: '/unirse/:code', element: <JoinScreen /> },
])
