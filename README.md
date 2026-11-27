# Red Social - Programación IV

## Descripción del proyecto

Desarrollo de una aplicación web de red social como Trabajo Práctico de la materia Programación IV.

La aplicación permite a los usuarios registrarse, iniciar sesión, gestionar su perfil e interactuar con publicaciones de otros usuarios.

El proyecto está desarrollado utilizando una arquitectura frontend y backend, con comunicación mediante una API REST.

## Tecnologías utilizadas

### Frontend
- Angular
- TypeScript
- HTML
- SCSS

### Backend
- NestJS
- Node.js
- TypeScript
- Mongoose

### Base de datos y servicios
- MongoDB Atlas
- Cloudinary (almacenamiento de imágenes)

## Funcionalidades

### Sprint 1
- Registro de usuarios.
- Inicio de sesión.
- Validación de datos.
- Autenticación mediante JWT.
- Gestión de contraseñas con hash.
- Carga de imágenes de perfil.

### Sprint 2
- Listado de publicaciones.
- Creación de publicaciones con título, mensaje e imagen.
- Eliminación de publicaciones propias.
- Confirmación de eliminación y notificación del resultado.
- Visualización y gestión de comentarios asociados a las publicaciones.
- Carga y almacenamiento de imágenes mediante Cloudinary.
- Interfaz de publicaciones y comentarios con diseño uniforme y adaptable.

### Sprint 3
- Gestión de comentarios: consulta paginada y ordenada por fecha de creación.
- Creación de comentarios asociados a publicaciones.
- Edición de comentarios propios, identificando aquellos que fueron modificados.
- Autenticación mediante JWT con vencimiento de 15 minutos.
- Validación de sesiones al iniciar la aplicación.
- Almacenamiento del token de autenticación en el navegador.
- Renovación de tokens para extender la sesión del usuario.
- Aviso de sesión próxima a vencer mediante una ventana modal.
- Cierre de sesión y redirección al inicio de sesión ante tokens inválidos o vencidos.
- Protección de las solicitudes al backend mediante interceptores HTTP.
- Control de permisos para impedir que un usuario edite comentarios de otros.

## Estructura del proyecto

```text
Red-Social/
├── backend/
│   ├── src/
│   └── ...
├── frontend/
│   ├── src/
│   └── ...
└── README.md
```

## Integrantes

- Nombre y apellido: Zunini matias
- Legajo: 115728
- Comisión: 141

## Materia

Programación IV

## Institución

UTN fra

## Docente

Ricardo Gastón Plazas