# Precios y tasa del dólar

## Precios base (COP)

Cada pieza tiene su precio en pesos en el atributo `data-price` de `index.html`.
Ejemplo:

```html
<div class="card-producto" data-price="21900" data-slug="...">
```

El COP es el precio oficial de la tienda: no cambia solo.

## Precio en USD

El botón **COP / USD** convierte el precio base con la tasa real del día.
La tasa se descarga automáticamente, se guarda en el navegador y se revisa
cada 3 horas (o al tocar el botón de actualizar junto a la nota de precios).

- Si el dólar baja, el precio en USD sube para conservar el valor en COP.
- El USD se redondea hacia arriba al dólar entero para no perder margen.
- Si no hay internet, se usa la última tasa guardada. Solo si nunca se ha
  descargado, se usa la tasa de respaldo de `SF_PRICING.usdRate`.

## Dónde se configura

En `script.js`, al inicio:

```js
const SF_PRICING = {
    usdRate: 3500,                    // respaldo si nunca hubo conexión
    usdRateLive: true,                // false = tasa fija manual
    usdRateTtlMs: 3 * 60 * 60 * 1000, // cada cuánto se revisa
    ...
};
```

Para dejar una tasa fija (sin internet), cambia `usdRateLive` a `false` y
ajusta `usdRate`. Para volver a la tasa automática, déjalo en `true`.

Fuentes de la tasa: open.er-api.com, exchangerate-api.com y currency-api
(jsDelivr), con respaldo entre ellas.
