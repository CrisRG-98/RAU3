
# RAU3 - API del Multiverso

## Descripción

Este proyecto consiste en una API REST desarrollada con Node.js y Express para administrar personajes, misiones y artefactos del universo Marvel.

La aplicación utiliza autenticación mediante GitHub OAuth, tokens JWT y control de acceso basado en roles. Además, se implementó Docker para contenerizar la aplicación y facilitar su ejecución en diferentes entornos.

## Tecnologías utilizadas

- Node.js
- Express
- JavaScript
- Git y GitHub
- GitHub OAuth
- JSON Web Token (JWT)
- Docker
- Postman



## Instalación y configuración

### 1. Clonar el repositorio

```bash
git clone https://github.com/CrisRG-98/RAU3.git
cd RAU3
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Crear un archivo `.env` tomando como referencia `.env.example`.

Completar las variables necesarias con las credenciales correspondientes de GitHub OAuth y las claves utilizadas para JWT y sesiones.

### 4. Ejecutar localmente

```bash
npm start
```

La aplicación estará disponible en:

http://localhost:3000


## Ejecución con Docker

### 1. Construir la imagen

Desde la carpeta del proyecto, ejecutar:

```bash
docker build -t rau3-api:v1.0 .
```

### 2. Crear y ejecutar el contenedor

```bash
docker run -d --name rau3-container --env-file .env -p 3000:3000 rau3-api:v1.0
```

### 3. Verificar el contenedor

```bash
docker ps
```

### 4. Consultar los registros

```bash
docker logs rau3-container
```

### 5. Acceder a la aplicación

Abrir en el navegador:

http://localhost:3000

### 6. Detener el contenedor

```bash
docker stop rau3-container
```

Para eliminarlo:

```bash
docker rm rau3-container
```

## Pruebas realizadas

Las pruebas se realizaron utilizando Postman y el navegador, verificando el funcionamiento de la aplicación dentro del contenedor Docker.

Se realizaron las siguientes pruebas:

| Prueba | Resultado |
|---|---|
| Consulta de personajes | 200 OK |
| Consulta de misiones | 200 OK |
| Consulta de artefactos | 200 OK |
| Token inválido | 401 Unauthorized |
| Solicitud sin token | 403 Forbidden |
| Registro de personaje como Admin | 201 Created |
| Eliminación como Agente | 403 Forbidden |
| Registro con campos faltantes | 400 Bad Request |
| Consulta de personaje inexistente | 404 Not Found |

### Prueba de regresión

Se realizó un cambio controlado en el título de la interfaz y posteriormente se reconstruyó la imagen Docker.

Después de crear un nuevo contenedor se verificó que:

- El cambio visual apareciera correctamente.
- El endpoint de personajes continuara funcionando.
- El servidor iniciara correctamente.
- Las funciones anteriores se conservaran.

### Prueba de comportamiento

Se enviaron cinco solicitudes GET consecutivas mediante Postman.

Las solicitudes respondieron correctamente con código 200 OK. Se observó un tiempo de respuesta de 4 ms en una de las consultas.


## Seguridad y control de cambios

- El archivo `.env` contiene las credenciales y variables privadas, por lo que no debe publicarse en GitHub.
- El archivo `.env.example` funciona como plantilla para configurar las variables necesarias.
- El archivo `.gitignore` excluye archivos sensibles y dependencias locales.
- El archivo `.dockerignore` evita copiar archivos innecesarios o sensibles a la imagen.
- Se utiliza Git y GitHub para mantener el control de versiones.
- Se utilizan etiquetas para identificar versiones de las imágenes Docker.

## Publicación y herramientas utilizadas

La aplicación se publica mediante una imagen Docker identificada como `rau3-api:v1.0`.

Para administrar y comprobar su funcionamiento se utilizaron:

- Docker Desktop para administrar los contenedores.
- Visual Studio Code para modificar el proyecto.
- Postman para realizar las pruebas de la API.
- Git y GitHub para registrar y publicar los cambios.

## Autor

Proyecto desarrollado como parte de las actividades de la Unidad 3 y adaptado para la actividad de contenerización con Docker.
