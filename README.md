# MosquitoTrack

Aplicacion movil multiplataforma para monitoreo de trampas pegantes de mosquitos. La app permite revisar el estado de una lamina activa, consultar capturas historicas, visualizar imagenes anotadas por el modelo de deteccion, revisar condiciones ambientales del sensor y generar reportes PDF.

Las fotografias de las laminitas provienen del monitoreo realizado por un ESP32-S3 instalado en la trampa.

El proyecto forma parte de una tesis enfocada en monitoreo entomologico y deteccion automatizada de mosquitos.

## Caracteristicas

- Dashboard principal con estado de la lamina activa.
- Visualizacion de la ultima imagen anotada.
- Indicador de llenado de lamina.
- Historial de capturas por lamina o de todas las laminas.
- Reportes con conteos por genero y especie.
- Generacion y uso compartido de reportes PDF.
- Lectura de datos ambientales del sensor ESP32.
- Alertas informativas para detecciones de Anopheles.
- Flujo para cambio y restauracion de laminas.
- Soporte para Android e iOS usando Expo.

## Capturas de pantalla

### Pantalla principal

![Pantalla principal](src/images/pantalla%20principal.jpg)

### Historial

![Historial](src/images/historial.jpeg)

### Reporte

![Reporte](src/images/reporte.jpeg)

### Notificacion push

![Notificacion push](src/images/notificacion%20push.jpeg)

## Tecnologias

- React Native
- Expo
- TypeScript
- React Navigation
- Expo Notifications
- Expo Print
- Expo Sharing
- AsyncStorage

## Requisitos

- Node.js instalado.
- npm instalado.
- Expo Go en el telefono para pruebas rapidas.
- El telefono y la computadora deben estar en la misma red WiFi para usar `--lan`.

Para publicar builds reales:

- Android: cuenta de Google Play si se desea publicar en Play Store.
- iOS: cuenta Apple Developer si se desea instalar como app nativa firmada, usar TestFlight o publicar en App Store.

## Instalacion

```bash
npm install
```

## Ejecutar en desarrollo

```bash
npx expo start --lan
```

Luego:

- En Android: escanear el QR con Expo Go.
- En iOS: escanear el QR con la camara del iPhone o abrirlo desde Expo Go.

Si la red local bloquea la conexion, se puede usar:

```bash
npx expo start --tunnel
```

## Scripts disponibles

```bash
npm start
npm run android
npm run ios
npm run web
```

## Configuracion de API

La app consume el backend desplegado en AWS API Gateway:

```ts
export const API = 'https://li311qw6zg.execute-api.us-east-2.amazonaws.com/prod';
```

Esta URL se encuentra en:

```text
src/api/client.ts
```

## Estructura principal

```text
mobile/
|-- App.tsx
|-- app.json
|-- package.json
|-- assets/
|   |-- icon.png
|   |-- splash-icon.png
|   `-- google-services.json
`-- src/
    |-- api/
    |   `-- client.ts
    |-- components/
    |-- images/
    |-- navigation/
    |-- screens/
    |   |-- HomeScreen.tsx
    |   |-- HistoryScreen.tsx
    |   `-- ReportScreen.tsx
    `-- utils/
        |-- notifications.ts
        `-- pdf.ts
```

## Android e iOS

El mismo codigo sirve para Android e iOS. La app no depende de camara ni de permisos especiales de captura, ya que funciona como monitor/dashboard del sistema.

Para pruebas rapidas:

- Android: Expo Go o build APK/AAB.
- iOS: Expo Go para validar interfaz y conexion al backend.

Para distribucion real en iOS se requiere una cuenta Apple Developer.
