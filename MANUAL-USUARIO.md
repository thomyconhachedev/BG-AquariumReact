# Manual de Usuario — BG Aquarium

## Proyecto: BG Aquarium — Tienda de acuarística

| Campo | Valor |
| --- | --- |
| **Versión del documento** | 1.0 |
| **Fecha** | Diciembre 2026 |
| **Asignatura** | Desarrollo Fullstack II (DSY1104) — Evaluación Final Transversal |
| **Dirigido a** | Usuarios finales, administradores y evaluadores del proyecto |

---

## 1. Introducción

**BG Aquarium** es una tienda online especializada en acuarística: peces de agua dulce y salada, plantas naturales, accesorios y decoración. Este manual describe paso a paso cómo navegar por el sitio, crear una cuenta, comprar productos y, si se tiene el rol correspondiente, administrar los pedidos.

El sistema distingue tres tipos de usuario:

| Tipo | Cómo se obtiene | Qué puede hacer |
| --- | --- | --- |
| **Visitante** | No requiere registro | Explorar el catálogo, buscar productos y agregar al carrito |
| **Cliente** (`USUARIO`) | Registrarse en el sitio | Todo lo anterior + comprar y ver su historial de compras |
| **Administrador** (`ADMIN`) | Primer usuario registrado en el sistema | Todo lo anterior + ver el historial de compras de todos los usuarios |

---

## 2. Requisitos previos

- **Navegador web** actualizado: Google Chrome, Mozilla Firefox o Microsoft Edge.
- **Conexión a internet.**
- No se requiere instalar ningún programa adicional.

---

## 3. Página principal

Al ingresar a la aplicación se muestra la página de inicio, compuesta por un menú superior, una sección principal con la presentación de la tienda y un pie de página con los datos de contacto.

**Figura 1**
Página principal de BG Aquarium

![Página principal con barra de navegación, menú Home, Shop, Nosotros, Contacto, buscador, badge del carrito y sección hero con la bienvenida a la tienda](docs/img/manual/m01-home-hero.png)

Nota: La barra superior incluye el logo de la tienda, el enlace a la sección de administración cuando el usuario tiene ese rol, un buscador y el ícono del carrito con el contador de productos.

**Figura 2**
Sección de categorías de productos

![Sección de variedad de productos de la página principal, con tarjetas de Peces, Plantas, Accesorios y Decoración](docs/img/manual/m02-home-variedad.png)

Nota: Cada categoría es un acceso directo al catálogo filtrado. En la parte inferior se muestran los beneficios de la tienda y las estadísticas del servicio.

**Figura 3**
Sección "Nosotros"

![Sección Nosotros de la página principal, con la descripción de la empresa y los desarrolladores del proyecto](docs/img/manual/m03-home-nosotros.png)

Nota: Esta sección se encuentra a mitad de página y también puede alcanzarse desde el enlace "Nosotros" del menú superior.

**Figura 4**
Pie de página con datos de contacto

![Pie de página con el copyright de BG Aquarium y los correos electrónicos de contacto de los tres integrantes del equipo](docs/img/manual/m17-footer.png)

Nota: El enlace "Contacto" del menú desplaza la vista hasta este pie de página, donde se listan los correos de los responsables del proyecto.

---

## 4. Registro de usuario

Para crear una cuenta, acceda al formulario de registro desde el enlace **"Regístrate aquí"** ubicado debajo del formulario de inicio de sesión.

**Figura 5**
Formulario de registro vacío

![Formulario de registro con los campos Nombre completo, Correo y Contraseña, y el botón Registrarme](docs/img/manual/m05-registro.png)

Nota: El formulario solicita únicamente tres datos: nombre completo, correo electrónico y contraseña.

**Figura 6**
Formulario de registro con los datos completados

![Formulario de registro con los campos Nombre completo, Correo y Contraseña ya ingresados por el usuario](docs/img/manual/m10-registro.png)

Nota: La contraseña debe tener al menos 8 caracteres. El correo debe ser válido; el sistema acepta cualquier dominio habilitado por la validación del backend.

**Reglas de validación del registro:**

| Campo | Regla |
| --- | --- |
| Nombre completo | Obligatorio |
| Correo | Obligatorio y con formato de correo válido |
| Contraseña | Obligatorio, mínimo 8 caracteres |

> **Importante:** al enviar el formulario el sistema **no inicia sesión automáticamente**. Después de registrarse debe iniciar sesión con las credenciales recién creadas.

---

## 5. Inicio de sesión

**Figura 7**
Formulario de inicio de sesión

![Formulario de inicio de sesión con los campos Correo y Contraseña, el botón Iniciar sesión y el enlace para registrarse](docs/img/manual/m04-login.png)

Nota: Complete el correo y la contraseña y presione "Iniciar sesión". Si aún no tiene cuenta, use el enlace "Regístrate aquí".

**Figura 8**
Mensaje de error por credenciales incorrectas

![Formulario de inicio de sesión mostrando el mensaje de error debajo de los campos cuando las credenciales no son válidas](docs/img/manual/m06-login-error.png)

Nota: Si el correo o la contraseña no coinciden con ningún usuario registrado, el sistema muestra un mensaje de error sin indicar cuál de los dos datos es incorrecto, por seguridad.

**Figura 9**
Sesión iniciada y redirección según el rol

![Vista del historial de compras a la que se redirige el usuario una vez iniciada la sesión correctamente](docs/img/manual/m11-sesion-iniciada.png)

Nota: Al iniciar sesión, el cliente es redirigido a su página de cuenta. Si el usuario tiene el rol de administrador, en su lugar se abre el panel de administración. La sesión se mantiene activa aunque se recargue la página.

---

## 6. Explorar el catálogo

### 6.1 Listado de productos

**Figura 10**
Página de productos

![Página de productos con barra lateral de categorías y la grilla de tarjetas de producto con imagen, nombre y precio](docs/img/manual/m07-shop.png)

Nota: La barra lateral izquierda permite recorrer las categorías y resalta la sección visible mientras se desplaza la página. Cada tarjeta muestra la imagen, el nombre y el precio desde el cual parte el producto.

### 6.2 Búsqueda

**Figura 11**
Resultado de una búsqueda

![Resultados de búsqueda de productos mostrando los artículos que coinciden con el término ingresado](docs/img/manual/m08-busqueda.png)

Nota: El término buscado queda registrado en la barra de direcciones (`/shop?q=...`), lo que permite compartir o guardar el enlace de la búsqueda.

### 6.3 Detalle del producto

**Figura 12**
Ventana de detalle del producto

![Modal de detalle del producto con especificaciones, selección de variante, género, cantidad, stock disponible y botón Añadir al carrito](docs/img/manual/m09-modal-producto.png)

Nota: Al hacer clic en cualquier tarjeta de producto se abre esta ventana. Permite elegir la variante (color), el género (Macho, Hembra o Pareja) y la cantidad, sin superar el stock disponible.

---

## 7. Carrito de compras

**Figura 13**
Producto agregado y carrito lateral

![Carrito lateral que muestra el producto recién agregado, su precio, la cantidad y el total, junto con el botón para ir al carrito completo](docs/img/manual/m12-anadir-carrito.png)

Nota: Al agregar un producto se despliega automáticamente el carrito lateral con el resumen de la compra.

**Figura 14**
Página del carrito de compras

![Página del carrito con el listado de productos, botones para aumentar o disminuir la cantidad, eliminar el ítem y el resumen de compra con subtotal y total](docs/img/manual/m13-carrito.png)

Nota: Con los botones "+" y "−" se ajusta la cantidad; al llegar a cero el producto se elimina. El símbolo "×" borra el ítem directamente.

**Figura 15**
Carrito con los datos de envío completados

![Carrito de compras con el formulario de datos de envío completado con nombre, correo, dirección y teléfono](docs/img/manual/m14-datos-envio.png)

Nota: Complete todos los datos de envío antes de finalizar la compra. El nombre y la dirección son obligatorios; el teléfono es opcional.

---

## 8. Proceso de compra

**Figura 16**
Confirmación de compra exitosa

![Modal de compra exitosa con el número de pedido, el código de seguimiento, la dirección de envío y el total pagado](docs/img/manual/m15-compra-exitosa.png)

Nota: Al confirmar, el sistema reserva el stock, genera el número de pedido (`ORD-2026-00002`) y el código de seguimiento (`BGA-MKEJHA`), y vacía el carrito.

Si el stock no alcanzara, el sistema mostraría un aviso indicando qué producto no tiene disponibilidad y la compra no se realizaría.

---

## 9. Mi cuenta

**Figura 17**
Página de cuenta del cliente

![Página de cuenta con la información general del usuario y el historial de compras con el estado de cada pedido](docs/img/manual/m16-cuenta.png)

Nota: La sección superior muestra los datos de la cuenta y el botón para cerrar la sesión. La inferior lista todas las compras realizadas, con su número de pedido, fecha, total y estado.

---

## 10. Panel de administración

**Figura 18**
Panel de administración

![Panel de administración con la información general de la cuenta y el historial de compras de todos los usuarios del sistema](docs/img/manual/m18-admin-ordenes.png)

Nota: Este panel está disponible únicamente para el usuario con rol de administrador. Muestra el historial de compras de **todos** los usuarios, a diferencia de la página de cuenta del cliente, que solo muestra las propias.

---

## 11. Versión para dispositivos móviles

El sitio está diseñado para adaptarse a distintos tamaños de pantalla. En dispositivos móviles las columnas se apilan verticalmente y el menú se comprime.

**Figura 19**
Página principal en un teléfono móvil

![Página principal mostrada en un teléfono móvil, con las secciones apiladas verticalmente para adaptarse a la pantalla angosta](docs/img/manual/m19-home-movil.png)

Nota: Vista capturada a 390 píxeles de ancho. Las tarjetas de categorías pasan de cuatro columnas en escritorio a una sola columna en móvil.

**Figura 20**
Catálogo de productos en un teléfono móvil

![Catálogo de productos mostrado en un teléfono móvil con las tarjetas de producto apiladas verticalmente](docs/img/manual/m20-shop-movil.png)

Nota: La grilla de productos se reordena automáticamente según el ancho disponible de la pantalla.

---

## 12. Preguntas frecuentes y solución de problemas

| Problema | Causa probable | Solución |
| --- | --- | --- |
| "No se pudo conectar con el servidor" | Los microservicios backend no están disponibles | Verificar que los servicios estén en ejecución y accesibles |
| El botón "Finalizar compra" no responde | Faltan datos de envío obligatorios | Completar nombre, correo y dirección antes de confirmar |
| "No hay stock suficiente" | Otro usuario compró el último ejemplar | Reducir la cantidad o elegir otra variante |
| La sesión se cierra sola | El token de seguridad expiró (duración de 24 horas) | Volver a iniciar sesión |
| No aparece el menú de administración | La cuenta no tiene el rol de administrador | Iniciar sesión con la cuenta administradora |
| No puedo entrar a "Mi cuenta" estando como administrador | El rol administrador accede al panel propio | Use el panel de administración; "Mi cuenta" es para clientes |

---

## 13. Cierre de sesión

Para salir del sistema, presione el botón **"Cerrar sesión"** disponible en la página de cuenta o en el panel de administración. El token se invalida en el servidor, por lo que no podrá reutilizarse aunque alguien lo copie.

---

_Manual de Usuario v1.0 — entregable oficial de la Evaluación Final Transversal (DSY1104)._
