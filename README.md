# Plazuela del Country — Landing page

Sitio estático (HTML, CSS y JS, sin compilación) para comercializar el lote de la Carrera 19 B # 82-36 (Antiguo Country, Bogotá) con norma del Decreto 190 de 2004 y el proyecto de 7 pisos como valor agregado.

## Secciones

1. **Hero**: lote con norma 190 y cifras clave.
2. **Oportunidad**: los cuatro argumentos (norma escasa, ahorro en cargas, proyecto incluido, tiempo ganado).
3. **El lote**: esquema con dimensiones, ficha normativa y fotos.
4. **Ubicación**: mapa ilustrado con capas (vías, TransMilenio, servicios, radios a pie) y Google Maps.
5. **Norma 190 frente a 555**: comparación y línea de tiempo de la licencia.
6. **Proyecto**: modelo 3D interactivo del edificio sobre el lote (lote hoy / proyecto / por pisos), entregables, renders y planos.
7. **Indicadores**: TIR, ingresos, NOI, valor del activo y proyección del NOI a 10 años.
8. **Sala privada**: presupuesto completo, licencia y modelo financiero, cifrados con clave.
9. **Contacto**.

## Ver localmente

Los módulos JS y la sala privada no funcionan si se abre el archivo con doble clic. Use un servidor local:

```bash
python3 -m http.server 8000
```

Luego abra http://localhost:8000.

## Publicar

Se puede publicar tal cual en GitHub Pages, Netlify, Vercel o cualquier hosting estático. La sala privada requiere **HTTPS** (todos esos servicios lo incluyen).

## Sala privada (clave)

- La información confidencial vive en `private/dataroom-data.json`. Esta carpeta está en `.gitignore` y **nunca se publica**.
- Lo que se publica es `assets/data/dataroom.enc.json`, cifrado con AES-256-GCM y una clave derivada con PBKDF2 (600.000 iteraciones). Sin la clave, el archivo es ilegible.
- Para cambiar la clave o actualizar cifras, edite `private/dataroom-data.json` y ejecute:

```bash
node tools/encrypt-dataroom.mjs "NuevaClaveSegura"
```

Después publique el `assets/data/dataroom.enc.json` resultante.

## Pendientes antes de publicar

- **Contacto**: completar `CONFIG.email` y/o `CONFIG.whatsapp` en `assets/js/main.js`.
- **Distancias del mapa**: son aproximadas y conviene verificarlas.
- **Cifras de cargas (190 frente a 555)**: confirmarlas con el concepto de norma de la curaduría.
