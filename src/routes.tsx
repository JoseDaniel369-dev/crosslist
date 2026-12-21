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
    // Capa común: título de la pestaña y foco al cambiar de pantalla.
    element: <RouteEffects />,
    children: [
      {
        // La puerta decide: sin hogar en este dispositivo manda al onboarding.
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
          // El Modo Objetivo va a pantalla completa: sin la barra de navegación, la zona del pulgar es suya.
          { path: '/comprar', element: <ShopScreen />, handle: { title: 'Modo Objetivo' } },
          { path: '/resumen', element: <TripSummary />, handle: { title: 'Compra terminada' } },
        ],
      },
      { path: '/bienvenida', element: <WelcomeScreen />, handle: { title: 'Bienvenida' } },
      // Lista de ejemplo del onboarding: no necesita hogar ni red.
      { path: '/probar', element: <ShopScreen demo />, handle: { title: 'Lista de ejemplo' } },
      { path: '/unirse/:code', element: <JoinScreen />, handle: { title: 'Unirse al hogar' } },
    ],
  },
])
