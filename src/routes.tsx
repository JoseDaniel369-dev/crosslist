import { createBrowserRouter } from 'react-router'
import { AppShell } from './App'
import { Gate } from './screens/Gate'
import { HistoryScreen } from './screens/HistoryScreen'
import { JoinScreen } from './screens/JoinScreen'
import { ListScreen } from './screens/ListScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { ShareTargetScreen } from './screens/ShareTargetScreen'
import { ShopScreen } from './screens/ShopScreen'
import { StoresScreen } from './screens/StoresScreen'
import { TripDetail } from './screens/TripDetail'
import { TripSummary } from './screens/TripSummary'
import { RouteEffects } from './components/RouteEffects'
import { WelcomeScreen } from './screens/WelcomeScreen'

export const router = createBrowserRouter([
  {
    // Shared layer: tab title and focus when the screen changes.
    element: <RouteEffects />,
    children: [
      {
        // The gate decides: without a household on this device it sends you to onboarding.
        element: <Gate />,
        children: [
          {
            path: '/',
            element: <AppShell />,
            children: [
              { index: true, element: <ListScreen />, handle: { title: 'Lista de la compra' } },
              { path: 'historial', element: <HistoryScreen />, handle: { title: 'Historial' } },
              { path: 'historial/:id', element: <TripDetail />, handle: { title: 'Compra' } },
              { path: 'tiendas', element: <StoresScreen />, handle: { title: 'Tiendas' } },
              {
                path: 'compartir',
                element: <ShareTargetScreen />,
                handle: { title: 'Añadir lo compartido' },
              },
              { path: 'ajustes', element: <SettingsScreen />, handle: { title: 'Ajustes' } },
            ],
          },
          // Target mode is full screen: without the navigation bar, the thumb zone is its own.
          { path: '/comprar', element: <ShopScreen />, handle: { title: 'Modo Objetivo' } },
          { path: '/resumen', element: <TripSummary />, handle: { title: 'Compra terminada' } },
        ],
      },
      { path: '/bienvenida', element: <WelcomeScreen />, handle: { title: 'Bienvenida' } },
      // Onboarding sample list: needs neither a household nor a network.
      { path: '/probar', element: <ShopScreen demo />, handle: { title: 'Lista de ejemplo' } },
      { path: '/unirse/:code', element: <JoinScreen />, handle: { title: 'Unirse al hogar' } },
    ],
  },
])
