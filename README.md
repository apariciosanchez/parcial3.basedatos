# RapidExpress SV — API con Express y MongoDB Atlas

API REST (Express + Mongoose) con front-end en HTML y CSS, para la base de datos `RapidExpressSV`.

## 1. Instalación

```bash
npm install
cp .env.example .env      # en Windows: copy .env.example .env
```

Abre `.env` y pega tu cadena de conexión de Atlas (Connect > Drivers):

```
PORT=3000
MONGODB_URI=mongodb+srv://USUARIO:PASSWORD@TU-CLUSTER.mongodb.net/RapidExpressSV?retryWrites=true&w=majority
DB_NAME=RapidExpressSV
```

En Atlas, en **Network Access**, agrega la IP desde donde corre la API (o `0.0.0.0/0` para pruebas).

## 2. Ejecutar

```bash
npm start
```

Abre http://localhost:3000 (el front-end lo sirve la misma API).

## 3. Estructura

```
server.js            -> arranque, middlewares y rutas
config/db.js         -> conexión a MongoDB (usa MONGODB_URI del .env)
models/              -> Cliente, Repartidor, Envio, Pago
routes/crud.js       -> fábrica de CRUD reutilizable
routes/clientes.js   -> CRUD 1 (colección clientes)
routes/repartidores.js -> CRUD 2 (colección repartidores)
routes/envios.js     -> CRUD 3 (colección envios)
routes/busquedas.js  -> las 5 búsquedas con filtros
public/              -> front-end (index.html, css/styles.css, js/app.js)
```

## 4. Endpoints

### CRUD (clientes, repartidores, envios)

| Método | Ruta | Acción |
|---|---|---|
| POST | `/api/{coleccion}` | Crear |
| GET | `/api/{coleccion}?q=texto` | Listar / buscar por texto |
| GET | `/api/{coleccion}/:id` | Obtener uno |
| PUT | `/api/{coleccion}/:id` | Actualizar |
| DELETE | `/api/{coleccion}/:id` | Eliminar |

### Búsquedas con filtros

| # | Ruta | Filtros (query params) |
|---|---|---|
| 1 | `GET /api/busquedas/envios` | `estado` (pendiente / en_ruta), `departamento`, `costo_min`, `costo_max` |
| 2 | `GET /api/busquedas/repartidores-disponibles` | `disponible` (true/false), `departamento`, `municipio` |
| 3 | `GET /api/busquedas/pagos-revision` | `estado` (pendiente / fallido / aprobado), `metodo`, `monto_min`, `monto_max` |
| 4 | `GET /api/busquedas/clientes-top` | `min_envios`, `costo_min`, `limite` |
| 5 | `GET /api/busquedas/repartidores-top` | `min_entregados`, `limite` |

Ejemplos:

```
/api/busquedas/envios?estado=en_ruta&departamento=San Miguel&costo_min=10
/api/busquedas/repartidores-disponibles?disponible=true&departamento=San Miguel
/api/busquedas/pagos-revision?estado=pendiente&metodo=contra_entrega&monto_max=50
/api/busquedas/clientes-top?min_envios=2
/api/busquedas/repartidores-top?min_entregados=2
```

## 5. Notas

- "Disponible" de un repartidor se toma del campo `activo`.
- Pagos que "requieren revisión": por defecto `pendiente` y `fallido`.
- Al editar un cliente o repartidor se actualiza `auditoria.fecha_modificacion` automáticamente.
- Para desplegar en la MV: instala Node.js, copia el proyecto, crea el `.env` con la URI de Atlas y ejecuta `npm install && npm start`.
