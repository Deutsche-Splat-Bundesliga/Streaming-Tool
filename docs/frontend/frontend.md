# Frontend – Technical Documentation

## Stack

| Component | Technology                   |
| --------- | ---------------------------- |
| Framework | Angular 22.0.1               |
| Language  | TypeScript 6.0               |
| Runtime   | Node / Express (SSR)         |
| Real-Time | SignalR (@microsoft/signalr) |
| Testing   | Vitest                       |
| Linting   | ESLint                       |

---

## Project Structure

```
Frontend/control-panel/
├── src/
│   ├── app/
│   │   ├── dialogs/                # dialog components
│   │   ├── enums/                  # enums
│   │   ├── features/               # feature components
│   │   ├── layouts/                # layout components
│   │   ├── logging/                # logging components
│   │   ├── overlays/               # overlay preview components
│   │   ├── pages/                  # app pages
│   │   ├── services/               # frontend state, API, and SignalR services
│   │   ├── models/                 # shared frontend state models
│   │   ├── app.routes.ts           # client and overlay routes
│   │   ├── app.ts                  # app root component
│   │   ├── app.config.ts           # browser app providers
│   │   └── app.config.server.ts    # SSR bootstrap config
│   ├── main.ts
│   ├── main.server.ts
│   ├── server.ts                   # Express server for SSR
│   └── public/                     # static assets
├── angular.json
├── package.json
├── tsconfig.json
├── tsconfig.app.json
└── eslint.config.mjs
```

---

## Frontend Architecture

The control panel is a standalone Angular application built with Angular's modern standalone component model.

- `bootstrapApplication(App, appConfig)` starts the browser app.
- `app.routes.ts` defines the main dashboard and overlay preview routes.
- `src/server.ts` serves SSR output and static assets from `dist/control-panel/browser`.
- `@angular/platform-browser` hydration is enabled via `provideClientHydration(withEventReplay())`.

### Routes

| Route                      | Component          |
| -------------------------- | ------------------ |
| `/`                        | `Dashboard`        |
| `/overlay/map-screen`      | `MapScreenDisplay` |
| `/overlay/score-box`       | `ScoreBox`         |
| `/overlay/commentator-box` | `CommentatorBox`   |
| `/overlay/info-box`        | `InfoboxDisplay`   |
| `/overlay/start-screen`    | `StartScreen`      |
| `/overlay/end-screen`      | `EndScreen`        |

---

## Shared Frontend Models

### `BroadcastState`

The frontend shares a broadcast state model used for the control panel and overlay previews.

Key properties:

- `teamAlphaName`, `teamBravoName`
- `alphaIsLeft`
- `startTime`
- `scoreAlpha`, `scoreBravo`
- `streamer`
- `commentator1`, `commentator2`
- `showMapScreen`, `showScoreBox`, `showCommentatorBox`, `showCommentatorBoxManualMode`, `showInfobox`
- `maps` (`MapState[]`)
- `season`, `division`, `week`, `isLeague`, `tournamentName`, `bracketName`
- `currentColorsId`, `colorLockActive`

### `CommentatorBoxTimeData`

- `hideDisplayIntervalInSeconds`
- `showDisplayIntervalInSeconds`
- `displayMode`

### `Division`

- `id`
- `name`
- `color`

### LogEntry

- `timestamp`
- `level`
- `message`
- `source` (source file and line)
- `data`
- `error`
- `scope`

### LogScope (interface)

- `dispose()`

### MapState

- `id`
- `order`
- `mapId`
- `modeId`
- `winner`
- `isVisible`

### Map

- `id`
- `mapName`

### Mode

- `id`
- `name`

### `Socials`

- `xHandle`
- `discordInvite`

### `Notification`

- `id`
- `type`
- `text`
- `duration`
- `timestamp`
- `isDismissed`

---

## Services

The app uses six primary frontend services.

### `Signalr`

- Connects to `http://localhost:7000/overlayHub`.
- Uses `HubConnectionBuilder` with automatic reconnect.
- Exposes reactive signals:
  - `liveState` for broadcast state updates.
  - `liveSocials` for socials updates.
  - `isConnected` for connection status.
- Listens for incoming events:
  - `broadcastStateUpdated`
  - `socialsUpdated`
  - `commentatorBoxTimeDataUpdated`
  - `apiSettingsUpdated`, `apiKeysUpdated`, `apiLogEntryAdded`, `apiLogCleared` (API management,
    consumed by the API settings dialog — see [`../backend/api.md`](../backend/api.md))

### `SignalrEvents`

- Connects to `http://localhost:7000/eventHub`.
- Uses `HubConnectionBuilder` with automatic reconnect.
- Dashboard can invoke and listen to certain events that need to be transmitted across all clients and overlays

### `BroadcastStateService`

- Injects `BroadcastApi` and `Signalr`.
- Starts SignalR and reacts to live state updates.
- Holds the current `state` signal with default fallback values.
- Provides frontend-specific data sets:
  - `availableMaps`
  - `availableModes`
  - `availableDivisions`
- Methods:
  - `loadInitialState()` fetches the state from the backend.
  - `update(partial)` merges changes and posts updates.
  - `addMap()` adds a new map entry to the state.

### `SocialsService`

- Injects `SocialsApi` and `Signalr`.
- Starts SignalR and reacts to live socials updates.
- Holds the current `socials` signal.
- Methods:
  - `loadInitialState()` fetches socials from the backend.
  - `update(partial)` merges changes and posts updates.

### `CommentatorBoxTimeDataService`

- Injects `CommentatorBoxTimeDataApi` and `Signalr`.
- Starts SignalR and reacts to live time data updates.
- Holds the current `commentatorBoxTimeData` signal.
- Methods:
  - `loadInitialState()` fetches time data from the backend.
  - `update(partial)` merges changes and posts updates.

### `TeamNameSwitchingService`

- Injects `BroadcastStateService`
- Computes team name and team score data correctly, depending on if `alphaIsLeft` is `true` or `false`
- Methods:
  - `get leftTeamName` gets the team name that should be displayed on the left or top side
  - `get leftScore` gets the team score that should be displayed on the left or top side
  - `get rightTeamName` gets the team name that should be displayed on the right or bottom side
  - `get rightScore` gets the team score that should be displayed on the right or bottom side

### `ApiManagementService`

- Injects `ApiManagementApi` and `Signalr`.
- Starts SignalR (`Api` connection) and reacts to live API settings, key and log updates.
- Holds the `settings`, `keys` and `log$` signals (the log is owned by `Signalr.liveApiLog`).
- Methods:
  - `loadInitialState()` fetches settings, keys and the session log from the backend.
  - `setAllowUnauthenticatedRequests(allow)` toggles API authentication.
  - `createKey(name, accessLevel)` issues a key (plaintext returned once).
  - `deleteKey(id)` revokes a key; `clearLog()` clears the session log.
- Surfaced in the Control Panel via the **API-Einstellungen** dialog (opened from the sidebar).

### `LogService`

- Provides trace, debug, info, warning, error, and critical methods without changing the existing
  logging call signatures.
- Writes a compact console prefix containing the ISO timestamp, severity, and source file/line.
- Prints structured data and exceptions separately; active scopes remain on the entry but are not
  repeated in console output.

### `NotificationManager`

- Handles the creation, dismissing and deletion of toast notifications.
- Notification types are stored in the `NotificationType` enum. Types are `Info`, `Success`, `Warning` and `Error`.
- Methods:
  - `createTempNotification(type, text, duration)` creates a temporary notification that will dismiss itself after `duration` expires, or can be dismissed via clicking the dismiss button.
  - `createPermanentNotification(id, type, text)` creates a permanent notification that will be always shown until it is dismissed by `dismissNotification`.
    - The `id` property MUST be unique, because only one instance of a permanent notification with a specific id can exist at a time.
  - `dismissNotification(id)` dismisses a notification via dismiss button click, expired duration or from an external source by calling the function with the `id` of a notification.
  - `deleteNotification(id)` deletes a notification from the `NotificationManager.notifications` signal. This also destroys the html component.
  - `dispose()` disposes of all notifications in the `NotificationManager.notifications` signal.

---

## Backend Integration

The frontend depends on the backend running separately on `http://localhost:7000`.

### Broadcast API

- `GET http://localhost:7000/api/broadcast/state`
- `POST http://localhost:7000/api/broadcast/state`

The `BroadcastApi` service uses `HttpClient` to load and update the broadcast state.

### Socials API

- `GET http://localhost:7000/api/socials/socials`
- `POST http://localhost:7000/api/socials/socials`

The `SocialsApi` service uses `HttpClient` to load and update socials.

### Commentator Box Time Data API

- `GET http://localhost:7000/api/commentator-box-time-data/commentator-box-time-data`
- `POST http://localhost:7000/api/commentator-box-time-data/commentator-box-time-data`

The `CommentatorBoxTimeDataApi` service uses `HttpClient` to load and time data socials.

### API Management API

- `GET`/`POST http://localhost:7000/api/api-settings`
- `GET`/`POST http://localhost:7000/api/api-keys`, `DELETE .../api/api-keys/{id}`
- `GET`/`DELETE http://localhost:7000/api/api-log`

The `ApiManagementApi` service uses `HttpClient` to manage API authentication settings, API keys and
the session request log. See [`../backend/api.md`](../backend/api.md) for the full API reference.

---

## Overlay Flow

Overlay preview components are rendered using dedicated routes and the same frontend state model.

- `MapScreenDisplay` renders the map screen overlay.
- `ScoreBox` renders the score overlay.
- `CommentatorBox` renders the commentator overlay.
- `InfoboxDisplay` renders the info overlay.
- `StartScreen` and `EndScreen` render the start/end screens.

Overlay components read state from `BroadcastStateService` and update reactively when `Signalr` receives live updates.

---

## Development

### Local development

```bash
cd Frontend/control-panel
npm install
npm start
```

The app runs on `http://localhost:4200` by default.

### Build

```bash
npm run build
```

### Watch

```bash
npm run watch
```

### Unit tests

```bash
npm test
```

### Linting

```bash
npm run code-quality
```

### SSR serve

After build, the SSR server can be started with:

```bash
npm run serve:ssr:control-panel
```

The Express SSR server listens on `PORT` or defaults to `4000`.

---

## Notes

- The frontend is a control panel and overlay preview app, not the backend API implementation.
- SignalR is used for live updates from the backend hub and for syncing both broadcast state and socials.
- The app uses Angular standalone components and the modern `bootstrapApplication` bootstrap flow.
