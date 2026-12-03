# Control de Vencimientos por Zonas y Niveles

App web táctil (mobile-first) diseñada para tiendas / minimarkets (con las reglas oficiales de **Tiempo de Vida Útil**).

## Características principales
- **Cero escritura para fechas:** Selector táctil por **Año → Mes → Día**, opción rápida **"Solo trae Mes/Año (último día del mes)"**, botón **"Recibido HOY (+9 días)"** para carne de vacuno, y botón **"Exhibido HOY (Fin del día)"**.
- **Estructura física exacta:** `Zona → Nivel (repisa) → Ítem → Múltiples Lotes/Fechas`.
- **Semáforo automático:**
  - 🔴 **Retirar Hoy / Atrasado**
  - 🟡 **Próximos 1 a 3 días** (configurable)
  - 🟢 **Seguro**
- **Alertas automáticas a WhatsApp 100% gratis** usando CallMeBot + `cron-job.org` (sin Vercel Pro).

## Cómo correrlo en local
```bash
npm install
npm run dev
```
Abre `http://localhost:3000`. En local guarda automáticamente en `data/store-data.json` sin necesidad de configurar nada.

## Cómo subirlo gratis a Vercel (con persistencia en la nube)
1. Sube esta carpeta a GitHub e impórtala en Vercel.
2. En **Environment Variables** de Vercel agrega las credenciales de Firebase Firestore:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_PRIVATE_KEY`
   *(Usa la colección aislada `cv_store_state`, así que puedes usar un proyecto nuevo o el mismo de Firebase).*
3. Opcional:
   - `APP_PIN=1234` (para proteger con teclado numérico)
   - `CALLMEBOT_PHONE=519XXXXXXXX`
   - `CALLMEBOT_APIKEY=tu_apikey`
   - `CRON_SECRET=tu_clave_secreta`
4. Programa gratis en **cron-job.org** una llamada diaria (ej. 07:00 AM Lima) a:
   `https://tu-app.vercel.app/api/whatsapp/notify?secret=tu_clave_secreta`
