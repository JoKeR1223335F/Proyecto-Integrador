# VIAJO: despliegue en Railway y desarrollo local

VIAJO es una aplicación Spring Boot con PostgreSQL. Puedes desplegarla en Railway o ejecutarla localmente con Docker Compose.

## Desplegar en Railway

1. Publica los cambios en GitHub. En Railway, crea un proyecto y añade PostgreSQL con el nombre de servicio `Postgres`. En el mismo entorno, añade un servicio desde el repositorio de GitHub. Mantén la raíz del repositorio y el comando de inicio por defecto: Railway detecta el [`Dockerfile`](Dockerfile) y compila con Java 21.
2. En **Variables → RAW Editor** del servicio de la aplicación, configura la conexión JDBC con estas referencias. Si el servicio de base de datos tiene otro nombre, reemplaza `Postgres` en las tres líneas:

   ```dotenv
   SPRING_DATASOURCE_URL=jdbc:postgresql://${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/${{Postgres.PGDATABASE}}
   SPRING_DATASOURCE_USERNAME=${{Postgres.PGUSER}}
   SPRING_DATASOURCE_PASSWORD=${{Postgres.PGPASSWORD}}
   ```

   El perfil `railway` se activa automáticamente. Usa el prefijo `jdbc:postgresql://` en `SPRING_DATASOURCE_URL` y configura las credenciales en sus propias variables. `SPRING_DATASOURCE_URL` tiene prioridad sobre `DATABASE_URL`; puedes retirar esta última del servicio de la aplicación si usas el bloque anterior.
   - Para habilitar la cuenta inicial del panel, añade `VIAJO_ADMIN_PASSWORD` con una contraseña nueva de al menos 16 caracteres y como máximo 72 bytes. La cuenta es `admin@viajo.com`; la variable solo establece su contraseña la primera vez.
   - Si necesitas subir imágenes, añade `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`.
3. En **Settings → Deploy**, configura **Healthcheck Path** como `/actuator/health/readiness` y despliega los cambios. La aplicación usa el `PORT` que asigna Railway y Liquibase prepara el esquema al arrancar. La comprobación de disponibilidad incluye la conexión a PostgreSQL.
4. En **Settings → Networking → Public Networking**, genera el dominio HTTPS de la aplicación. Abre el dominio para ver VIAJO o añade `/admin/login` para acceder al panel.

Puedes verificar el despliegue abriendo `https://<tu-dominio>/actuator/health/readiness`: debe responder `200` con `{"status":"UP"}`.

Si los logs muestran `Connection to localhost:5432 refused`, el driver rechaza `jdbcUrl` o la aplicación indica que no puede interpretar `DATABASE_URL`, aplica las tres variables del paso 2 en **el servicio de la aplicación** y despliega los cambios. La URL JDBC debe apuntar al host privado de PostgreSQL.

## Despliegue automatizado (Linux)

Con Java 21, Docker Compose, `curl`, `openssl`, `flock` y `ss` (iproute2), ejecuta desde la raíz:

```bash
bash deploy/viajo.sh
bash deploy/viajo.sh status
```

El script levanta PostgreSQL, ejecuta las pruebas con Maven, empaqueta el JAR y lo inicia fuera de Docker. Confirma que la aplicación y la conexión a PostgreSQL están listas antes de reportar éxito.

- Aplicación: [http://localhost:8080/](http://localhost:8080/).
- Administración: [http://localhost:8080/admin/login](http://localhost:8080/admin/login). Si se necesita configurar la cuenta inicial `admin@viajo.com`, el script genera `VIAJO_ADMIN_PASSWORD` en `.env.local` si ese archivo no existe. La variable inicializa la cuenta una vez; no reemplaza una contraseña ya configurada.
- Salud y métricas: `http://127.0.0.1:8081/actuator/health/readiness` y `http://127.0.0.1:8081/actuator/prometheus`.
- Registros JSON: `.run/viajo.log`. Para detener solo Java: `bash deploy/viajo.sh stop`.

Consulta [la evidencia y los planes de los talleres](docs/entrega-talleres.md) para las pruebas de seguridad, la operación del servidor y Prometheus.

## 1. Requisitos previos

Verifica que tengas instalados:

- Docker Desktop o Docker Engine.
- Java JDK, compatible con la versión de tu proyecto Spring Boot.
- Maven o el Maven Wrapper (`mvnw`) incluido en el proyecto.
- Tu proyecto `Proyecto_Viajo` descargado o abierto en tu IDE, como IntelliJ IDEA, Eclipse o VS Code.

Comprueba Docker desde la terminal:

```
docker --version
docker compose version
```

## 2. Levantar el contenedor de PostgreSQL

Tu archivo `docker-compose.yml` se encuentra dentro de la carpeta `docker` del proyecto.

### Paso 1. Entrar a la carpeta `docker`

Abre una terminal en la carpeta raíz de `Proyecto_Viajo` y ejecuta:

```
cd docker
```

Si estás en Windows y utilizas PowerShell, el comando es el mismo.

Comprueba que el archivo esté allí:

```
dir
```

En Linux o macOS:

```
ls
```

Debes encontrar el archivo `docker-compose.yml` o `compose.yaml`.

### Paso 2. Iniciar el contenedor

Ejecuta:

```
docker compose up -d postgres
```

Este comando descarga la imagen de PostgreSQL 17 si es necesario y crea e inicia el contenedor en segundo plano.

Tu configuración utiliza estos datos:

| Parámetro              | Valor                     |
| ---------------------- | ------------------------- |
| Contenedor             | `proyecto_viajo_postgres` |
| Motor de base de datos | PostgreSQL 17             |
| Base de datos          | `proyecto_viajo`          |
| Usuario                | `viajo_user`              |
| Contraseña             | `viajo_password`          |
| Puerto                 | `5432`                    |

### Paso 3. Comprobar que el contenedor está activo

```
docker compose ps
```

También puedes consultar todos los contenedores:

```
docker ps
```

Deberías ver `proyecto_viajo_postgres` con estado `Up`. Si todavía está iniciando, espera unos segundos y vuelve a comprobarlo.

Para revisar los registros de PostgreSQL:

```
docker compose logs -f postgres
```

Cuando aparezca un mensaje similar a `database system is ready to accept connections`, PostgreSQL estará listo. Para salir de los registros, presiona `Ctrl + C`; esto no detiene el contenedor.

## 3. Revisar la base de datos y sus tablas

Puedes hacerlo desde la terminal con `psql` o mediante una herramienta gráfica.

### Opción A. Entrar a PostgreSQL desde Docker

Desde la carpeta `docker`, ejecuta:

```
docker exec -it proyecto_viajo_postgres psql -U viajo_user -d proyecto_viajo
```

Si la conexión es correcta, aparecerá una consola de PostgreSQL.

Para listar las bases de datos:

```
\l
```

Para conectarte a la base de datos del proyecto:

```
\c proyecto_viajo
```

Para listar las tablas del esquema actual:

```
\dt
```

Para listar las tablas de todos los esquemas:

```
\dt *.*
```

Para revisar la estructura de una tabla, por ejemplo `rol`:

```
\d rol
```

Para consultar los registros de esa tabla:

```
SELECT * FROM rol;
```

Para contar cuántas tablas hay en el esquema `public`:

```
SELECT COUNT(*)
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE';
```

Para salir de la consola:

```
\q
```

Importante: que la base de datos exista no significa que las tablas ya estén creadas. Si `\dt` no muestra tablas, debes ejecutar las migraciones o el script SQL correspondiente, o configurar Hibernate para generarlas, según cómo esté preparado tu proyecto.

### Opción B. Usar pgAdmin o DBeaver

También puedes conectarte con una interfaz gráfica utilizando estos datos:

## Conexión a PostgreSQL

Host

`localhost`

Puerto

`5432`

Base de datos

`proyecto_viajo`

Usuario

`viajo_user`

Contraseña

`viajo_password`

Una vez conectado, abre la base de datos `proyecto_viajo` y navega a Schemas → public → Tables.

## 4. Configurar Spring Boot para conectarse a PostgreSQL

La configuración del proyecto está en `src/main/resources/application.yml`.

Si utilizas Spring Data JPA con el controlador JDBC de PostgreSQL, la configuración puede ser:

```

spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/proyecto_viajo
    username: viajo_user
    password: viajo_password
    driver-class-name: org.postgresql.Driver

  jpa:
    hibernate:
      ddl-auto: validate
    show-sql: false
    properties:
      hibernate:
        format_sql: true
```

Si ya tienes un archivo `application.properties` o `application.yml`, revisa primero su configuración y adapta estos valores en lugar de duplicarlos.

Liquibase aplica las migraciones durante el arranque; Hibernate valida el esquema con `ddl-auto: validate`.

Verifica también que el `pom.xml` incluya las dependencias necesarias para Spring Data JPA y PostgreSQL, si ese es el enfoque utilizado en tu proyecto.

## 5. Levantar el proyecto Spring Boot

Mantén PostgreSQL ejecutándose y abre una segunda terminal en la carpeta raíz del proyecto, donde se encuentra el `pom.xml`.

### Si usas Maven Wrapper

En Windows:

```
.\mvnw.cmd spring-boot:run
```

En Linux o macOS:

```
./mvnw spring-boot:run
```

### Si tienes Maven instalado

```
mvn spring-boot:run
```

Espera a que Spring Boot termine de iniciar. En los registros deberías ver un mensaje similar a:

```
Started ProyectoViajoApplication
```

El nombre exacto depende de la clase principal de tu aplicación.

Si ejecutas desde IntelliJ IDEA, también puedes abrir la clase que contiene `@SpringBootApplication` y pulsar Run.

## 6. Probar los endpoints de la API

El CRUD de roles requiere sesión de administrador. Para las escrituras, conserva la cookie de sesión y consulta `GET /api/csrf` para enviar el token en el encabezado indicado. Un ejemplo de lectura pública es `GET /api/publico/destinos`.

GET

Listar roles

`http://localhost:8080/api/roles`

GET

Buscar un rol

`http://localhost:8080/api/roles/1`

POST

Crear un rol

`http://localhost:8080/api/roles`

Body → raw → JSON:

```
{
  "nombreRol": "GUIA_TURISTICO",
  "descripcion": "Rol para guías turísticos"
}
```

Estos ejemplos suponen que el endpoint existe, que el modelo tiene esos campos y que el identificador enviado coincide con el tipo de dato de la entidad.

El estado de disponibilidad se consulta en `http://127.0.0.1:8081/actuator/health/readiness`.

## 7. Detener el proyecto y el contenedor

Para detener Spring Boot, presiona `Ctrl + C` en la terminal donde lo ejecutaste.

Para detener PostgreSQL, desde la carpeta `docker` ejecuta:

```
docker compose down
```

Esto elimina el contenedor, pero conserva los datos en el volumen `postgres_data`.

Para volver a levantarlo otro día, entra nuevamente en `docker` y ejecuta:

```
docker compose up -d postgres
```

No ejecutes `docker compose down -v` si deseas conservar tus datos, porque la opción `-v` elimina los volúmenes asociados.

## Resumen del procedimiento

1. Entrar a la carpeta del proyecto y luego a `docker`.
2. Ejecutar `docker compose up -d postgres`.
3. Comprobar el contenedor con `docker compose ps`.
4. Revisar la base de datos y las tablas con `docker exec ... psql` y `\dt`.
5. Volver a la raíz de `Proyecto_Viajo`.
6. Verificar `application.yml` y las dependencias.
7. Ejecutar `mvn spring-boot:run` o el Maven Wrapper.
8. Probar los endpoints en Postman.

Nota importante: esta guía está adaptada a tu configuración actual de PostgreSQL. Si tu proyecto todavía conserva la configuración anterior de MySQL, tendrás que cambiar el controlador, las dependencias y la URL de conexión para utilizar PostgreSQL correctamente.



ADMIN:
admin@viajo.com
password:
-wlMg9St36Vi5OWSB1TTOQgH6Kle5J4xssCKAkBrcpE
