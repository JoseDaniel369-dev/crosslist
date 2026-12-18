import { createBrowserRouter } from 'react-router'
import { AppShell } from './App'
import { Gate } from './screens/Gate'
import { JoinScreen } from './screens/JoinScreen'
import { ListScreen } from './screens/ListScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { ShopScreen } from './screens/ShopScreen'
import { StoresScreen } from './screens/StoresScreen'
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
              { path: 'tiendas', element: <StoresScreen />, handle: { title: 'Tiendas' } },
              { path: 'ajustes', element: <SettingsScreen />, handle: { title: 'Ajustes' } },
            ],
          },
          // El Modo Objetivo va a pantalla completa: sin la barra de navegación, la zona del pulgar es suya.
          { path: '/comprar', element: <ShopScreen />, handle: { title: 'Modo Objetivo' } },
        ],
      },
      { path: '/bienvenida', element: <WelcomeScreen />, handle: { title: 'Bienvenida' } },
      // Lista de ejemplo del onboarding: no necesita hogar ni red.
      { path: '/probar', element: <ShopScreen demo />, handle: { title: 'Lista de ejemplo' } },
      { path: '/unirse/:code', element: <JoinScreen />, handle: { title: 'Unirse al hogar' } },
    ],
  },
])
