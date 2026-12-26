# Armería Gunsmith 1993

Configurador interactivo de armas, en español, para el mod **Gunsmith 1993** de *Project Zomboid*.

Eliges un arma, le cambias las piezas, el cargador y la munición, y ves cómo quedan el acierto, el daño, el ruido y el retroceso según las habilidades del personaje. También compara las 52 armas del mod y te dice dónde encontrar cada pieza.

## Secciones

- **Configurar** — monta un arma pieza a pieza y mira sus estadísticas en vivo.
- **Recomiéndame** — sugiere un arma según cómo juegues.
- **Comparar** — pone las 52 armas una al lado de otra.
- **Simulador** — simula disparos a distintas distancias.
- **Mi arsenal** — guarda tus configuraciones.
- **Munición** y **Fabricar munición** — tipos de bala y recarga.
- **Dónde encontrar** — ubicaciones de armas y piezas.
- **Servidor** — ajustes del servidor que afectan a los cálculos.
- **Cálculos** — las fórmulas que usa la página.

## Cómo abrirla

Es una web estática, sin dependencias ni compilación. Para verla en local basta con levantar un servidor en la carpeta del proyecto:

```bash
python -m http.server 8000
```

Y abrir `http://localhost:8000`.

Abrir `index.html` directamente con doble clic también suele funcionar, pero algunos navegadores bloquean la carga de archivos locales.

## Estructura

| Archivo | Qué contiene |
| --- | --- |
| `index.html` | La página y todas sus secciones. |
| `estilo.css` | Los estilos. |
| `app.js` | La interfaz: pestañas, paneles y controles. |
| `datos.js` | Los datos de las 52 armas, piezas y munición. |
| `motor.js` | Los cálculos de estadísticas. |
| `municion.js` | Munición y fabricación. |
| `tiro3d.js` | El simulador de disparos. |
| `zombi.js` | Datos y lógica de los zombis. |
| `img/` | Imágenes: `capas/` para las piezas de las armas, `iconos/` para los iconos. |

## Aviso

Proyecto hecho por aficionados. No está asociado con The Indie Stone ni con los autores del mod Gunsmith 1993. Los nombres y las imágenes pertenecen a sus respectivos dueños.
